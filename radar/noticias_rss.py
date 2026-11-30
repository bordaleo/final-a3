"""Plano B da reputação: manchetes reais do Google Notícias (RSS, sem chave).

Só é usado quando a GDELT está indisponível ou limitando as consultas. Diferenças em
relação à GDELT, que a interface informa ao usuário:

* não há "tom" das notícias (a classificação de sentimento vem dos títulos);
* o volume é a contagem semanal de manchetes encontradas, e não a % da cobertura.

Como a busca do Google traz resultados fora do assunto (ex.: "artista plástico"), cada
manchete passa por um filtro: precisa citar plástico/embalagem/resíduos E um contexto de
varejo ou consumo.
"""
import logging
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse

import requests

from .classificacao import normalizar

logger = logging.getLogger("radar")

URL = "https://news.google.com/rss/search"
TIMEOUT = 15
PERIODO_DIAS = 60
CONSULTAS = [
    "embalagens plásticas supermercado",
    "sacolas plásticas supermercados",
    "logística reversa embalagens varejo",
    "resíduos plásticos varejo",
    "plástico supermercados",
    "reciclagem embalagens supermercado",
    "embalagens plásticas lei",
]
# Cada manchete precisa ter ao menos um termo de cada grupo.
TERMOS_ASSUNTO = ["plastic", "embalag", "sacola", "reciclag", "residuo", "logistica reversa"]
TERMOS_CONTEXTO = ["supermerc", "varej", "mercado", "loja", "atacad", "embalag", "sacola", "consumid"]
MAXIMO_NOTICIAS = 50
PAUSA_ENTRE_CONSULTAS = 1.5  # segundos


class RespostaInvalida(Exception):
    pass


def _relevante(titulo):
    texto = normalizar(titulo)
    return any(t in texto for t in TERMOS_ASSUNTO) and any(t in texto for t in TERMOS_CONTEXTO)


def _buscar(consulta):
    resposta = requests.get(
        URL,
        params={"q": f"{consulta} when:{PERIODO_DIAS}d", "hl": "pt-BR", "gl": "BR", "ceid": "BR:pt-419"},
        timeout=TIMEOUT,
        headers={"User-Agent": "Mozilla/5.0 (EcoRadar, trabalho academico)"},
    )
    resposta.raise_for_status()
    try:
        return ET.fromstring(resposta.content).findall("./channel/item")
    except ET.ParseError as exc:
        raise RespostaInvalida("O Google Notícias não retornou um RSS válido.") from exc


def _converter(item):
    titulo = (item.findtext("title") or "").strip()
    fonte = item.find("source")
    nome_fonte = (fonte.text or "").strip() if fonte is not None else ""
    # O título vem como "Manchete - Veículo": remove o sufixo do veículo.
    if nome_fonte and titulo.endswith(f" - {nome_fonte}"):
        titulo = titulo[: -len(nome_fonte) - 3].strip()
    dominio = urlparse(fonte.get("url", "")).netloc.removeprefix("www.") if fonte is not None else ""
    try:
        data = parsedate_to_datetime(item.findtext("pubDate")).replace(tzinfo=None)
    except (TypeError, ValueError):
        data = None
    return {
        "titulo": titulo,
        "dominio": dominio or nome_fonte,
        "url": (item.findtext("link") or "").strip(),
        "data": data.isoformat(timespec="seconds") if data else None,
        "_data": data,
    }


def _serie_semanal(datas, agora):
    """Contagem de manchetes por semana, da mais antiga à mais recente (inclui semanas sem notícias)."""
    semanas = PERIODO_DIAS // 7
    contagem = [0] * semanas
    for d in datas:
        idade = (agora - d).days
        if 0 <= idade < semanas * 7:
            contagem[semanas - 1 - idade // 7] += 1
    inicio = agora - timedelta(days=semanas * 7 - 1)
    return [
        {"data": (inicio + timedelta(days=7 * i)).strftime("%Y-%m-%dT00:00:00"), "volume": n}
        for i, n in enumerate(contagem)
    ]


def coletar():
    """Mesmo formato do coletor da GDELT (campos sem equivalente ficam nulos)."""
    vistos = {}
    erros = 0
    for i, consulta in enumerate(CONSULTAS):
        if i:
            time.sleep(PAUSA_ENTRE_CONSULTAS)  # evita o limite de uso do Google
        try:
            itens = _buscar(consulta)
        except (requests.RequestException, RespostaInvalida) as exc:
            erros += 1
            logger.warning("Google Notícias '%s': %s", consulta, exc)
            continue
        for item in itens:
            noticia = _converter(item)
            if noticia["titulo"] and noticia["titulo"] not in vistos and _relevante(noticia["titulo"]):
                vistos[noticia["titulo"]] = noticia
    if erros == len(CONSULTAS):
        raise RespostaInvalida("O Google Notícias não respondeu.")
    if not vistos:
        raise RespostaInvalida("O Google Notícias não retornou manchetes relevantes.")

    ordenadas = sorted(vistos.values(), key=lambda n: n["_data"] or datetime.min, reverse=True)[:MAXIMO_NOTICIAS]
    agora = datetime.utcnow()
    return {
        "provedor": "Google Notícias (RSS)",
        "consulta": "; ".join(CONSULTAS[:3]) + "; ... (Google Notícias)",
        "periodo": f"{PERIODO_DIAS}days",
        "tom_medio": None,
        "variacao_volume": None,
        "pct_negativo": None,  # calculado pelos títulos em classificacao.enriquecer_reputacao
        "limiar_tom_negativo": None,
        "unidade_volume": "manchetes por semana",
        "serie": _serie_semanal([n["_data"] for n in ordenadas if n["_data"]], agora),
        "noticias": [{k: v for k, v in n.items() if k != "_data"} for n in ordenadas],
    }
