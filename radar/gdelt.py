"""Reputação: API pública GDELT DOC 2.0 (notícias, tom e volume).

https://api.gdeltproject.org/api/v2/doc/doc (sem chave)

A GDELT limita a cerca de 1 requisição a cada 5 segundos e costuma responder
devagar (e com 429 quando está sobrecarregada). Por isso:

* as 3 chamadas (lista, tom e volume) são feitas em sequência, sempre com pelo
  menos 5 segundos entre duas requisições (``time.sleep``);
* cada chamada que dá certo fica guardada em memória por 10 minutos; se a
  coleta falhar no meio, a próxima tentativa continua de onde parou, em vez de
  recomeçar e gastar mais requisições;
* erros de rede, timeout e 429 são repetidos algumas vezes, com espera maior,
  respeitando um tempo máximo total da coleta.
"""
import logging
import time
from datetime import datetime

import requests

from . import noticias_rss
from .exemplo import reputacao_exemplo
from .fontes import FonteDeDados

logger = logging.getLogger("radar")

URL = "https://api.gdeltproject.org/api/v2/doc/doc"
# A GDELT responde em 10 a 20 s com frequência, então o timeout dela é maior
# que o da Câmara (10 s).
TIMEOUT = 30  # segundos por requisição
INTERVALO = 5  # segundos mínimos entre requisições
ESPERA_APOS_ERRO = 12  # segundos antes de repetir uma chamada que falhou
TENTATIVAS_POR_CHAMADA = 3
TEMPO_MAXIMO_COLETA = 100  # segundos, somando todas as chamadas
VALIDADE_PARCIAL = 10 * 60  # segundos

CONSULTA = "plástico supermercado sourcelang:portuguese"
PERIODO = "1month"
# A GDELT não informa o tom de cada notícia na lista. Como "% de menções negativas"
# usamos a parcela dos pontos da série de tom que ficam em ou abaixo deste limiar.
# (O tom médio de notícias costuma ser levemente negativo; por isso 0 não discrimina.)
LIMIAR_TOM_NEGATIVO = -2.0

_ultimo_pedido = 0.0  # instante (monotonic) da última requisição
_parciais = {}  # modo -> (instante, resposta já validada)


class RespostaInvalida(Exception):
    pass


def _aguardar_intervalo():
    global _ultimo_pedido
    espera = INTERVALO - (time.monotonic() - _ultimo_pedido)
    if espera > 0:
        time.sleep(espera)
    _ultimo_pedido = time.monotonic()


def _chamar(**parametros):
    _aguardar_intervalo()
    resposta = requests.get(
        URL,
        params={"query": CONSULTA, "format": "json", "timespan": PERIODO, **parametros},
        timeout=TIMEOUT,
    )
    resposta.raise_for_status()
    resposta.encoding = "utf-8"
    try:
        corpo = resposta.json()
    except ValueError as exc:  # a GDELT às vezes responde HTML/texto (ex.: limite de uso)
        raise RespostaInvalida("A GDELT não retornou JSON válido.") from exc
    if not isinstance(corpo, dict):
        raise RespostaInvalida("Resposta da GDELT fora do formato esperado.")
    return corpo


def _obter_parte(modo, prazo, tentativas=TENTATIVAS_POR_CHAMADA, **extra):
    """Uma das 3 chamadas, com repetição e reaproveitamento do que já deu certo."""
    guardado = _parciais.get(modo)
    if guardado and time.monotonic() - guardado[0] < VALIDADE_PARCIAL:
        return guardado[1]

    ultimo_erro = None
    for tentativa in range(1, tentativas + 1):
        try:
            corpo = _chamar(mode=modo, **extra)
            _parciais[modo] = (time.monotonic(), corpo)
            return corpo
        except (requests.RequestException, RespostaInvalida) as exc:
            ultimo_erro = exc
            logger.warning("GDELT %s: tentativa %d falhou (%s)", modo, tentativa, exc)
            if tentativa == tentativas or time.monotonic() + ESPERA_APOS_ERRO > prazo:
                break
            time.sleep(ESPERA_APOS_ERRO)
    raise ultimo_erro


def _data_iso(texto):
    """'20261001T120000Z' -> '2026-10-01T12:00:00' (sem fuso, apenas rótulo)."""
    for formato in ("%Y%m%dT%H%M%SZ", "%Y%m%d%H%M%S"):
        try:
            return datetime.strptime(texto, formato).isoformat()
        except (ValueError, TypeError):
            continue
    return None


def _serie(corpo):
    """Extrai [(data_iso, valor)] de uma resposta TimelineTone/TimelineVol."""
    linhas = corpo.get("timeline") or []
    pontos = (linhas[0].get("data") or []) if linhas else []
    resultado = []
    for ponto in pontos:
        data = _data_iso(ponto.get("date"))
        valor = ponto.get("value")
        if data and isinstance(valor, (int, float)):
            resultado.append((data, valor))
    return resultado


def _media(valores):
    return sum(valores) / len(valores) if valores else None


def _serie_opcional(modo, prazo):
    """Tom e volume enriquecem a tela, mas não são essenciais: sem eles ainda há notícias."""
    try:
        return _serie(_obter_parte(modo, prazo))
    except (requests.RequestException, RespostaInvalida) as exc:
        logger.warning("GDELT %s indisponível, seguindo sem a série: %s", modo, exc)
        return []


def _coletar_gdelt():
    prazo = time.monotonic() + TEMPO_MAXIMO_COLETA
    # A lista de notícias é essencial: se falhar (ex.: 429), só uma tentativa, para
    # passar logo ao plano B em vez de esperar.
    artigos = _obter_parte("ArtList", prazo, tentativas=1, maxrecords=50, sort="DateDesc").get("articles") or []
    tom = _serie_opcional("TimelineTone", prazo)
    volume = _serie_opcional("TimelineVol", prazo)

    if not artigos and not tom and not volume:
        _parciais.clear()  # resposta vazia não deve ser reaproveitada
        raise RespostaInvalida("A GDELT não retornou dados para a consulta.")

    _parciais.clear()  # coleta completa: a próxima começa do zero

    # Junta tom e volume pela data para o gráfico.
    por_data = {}
    for data, valor in tom:
        por_data.setdefault(data, {})["tom"] = round(valor, 3)
    for data, valor in volume:
        por_data.setdefault(data, {})["volume"] = round(valor, 4)
    serie = [{"data": d, **por_data[d]} for d in sorted(por_data)]

    valores_tom = [v for _, v in tom]
    valores_volume = [v for _, v in volume]

    tom_medio = _media(valores_tom)

    # Variação do volume: média da segunda metade do período contra a primeira.
    variacao_volume = None
    if len(valores_volume) >= 2:
        meio = len(valores_volume) // 2
        antes, depois = _media(valores_volume[:meio]), _media(valores_volume[meio:])
        if antes:
            variacao_volume = round((depois - antes) / antes * 100, 1)

    # Proxy de "menções negativas": parcela da série com tom em ou abaixo do limiar.
    pct_negativo = None
    if valores_tom:
        negativos = sum(1 for v in valores_tom if v <= LIMIAR_TOM_NEGATIVO)
        pct_negativo = round(negativos / len(valores_tom) * 100, 1)

    return {
        "provedor": "GDELT",
        "unidade_volume": "% da cobertura",
        "consulta": CONSULTA,
        "periodo": PERIODO,
        "tom_medio": round(tom_medio, 2) if tom_medio is not None else None,
        "variacao_volume": variacao_volume,
        "pct_negativo": pct_negativo,
        "limiar_tom_negativo": LIMIAR_TOM_NEGATIVO,
        "serie": serie,
        "noticias": [
            {
                "titulo": (a.get("title") or "").strip(),
                "dominio": a.get("domain") or "",
                "url": a.get("url") or "",
                "data": _data_iso(a.get("seendate")),
            }
            for a in artigos
            if a.get("url")
        ],
    }


PAUSA_APOS_BLOQUEIO = 10 * 60  # segundos sem tentar a GDELT depois que ela falhou
_gdelt_pausada_ate = 0.0


def coletar():
    """GDELT primeiro; se ela falhar, manchetes do Google Notícias (identificadas como tal).

    Depois de uma falha, a GDELT fica 10 minutos de molho: as coletas seguintes vão direto ao
    plano B, sem esperar nem insistir em quem está limitando as consultas.
    """
    global _gdelt_pausada_ate
    if time.monotonic() >= _gdelt_pausada_ate:
        try:
            return _coletar_gdelt()
        except Exception as exc:  # noqa: BLE001 - qualquer falha aciona o plano B
            _gdelt_pausada_ate = time.monotonic() + PAUSA_APOS_BLOQUEIO
            logger.warning("GDELT indisponível (%s); usando o Google Notícias.", exc)
    return noticias_rss.coletar()


fonte_reputacao = FonteDeDados("reputacao", coletar, "reputacao.json", exemplo=reputacao_exemplo)
