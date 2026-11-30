"""Cache de 10 minutos e plano B (arquivo de segurança) para fontes externas.

Fluxo de ``FonteDeDados.obter()``:
  1. Se há resposta no cache do Django (LocMemCache), devolve.
  2. Senão, coleta ao vivo (o coletor tem timeout e pode lançar exceção).
     - Sucesso: devolve com "fonte": "ao vivo", guarda no cache por 10 minutos
       e grava/atualiza o arquivo em radar/fallback/.
     - Falha: devolve o último arquivo salvo com "fonte": "cache de segurança".
       Se não existir arquivo, lança ``FonteIndisponivel``.

Modo demonstração (opcional, desligado por padrão): se a variável de ambiente
ECORADAR_MODO_DEMO=1 estiver ligada e a fonte tiver um gerador de exemplo, então,
na falta de API e de arquivo salvo, o painel mostra dados de exemplo, sempre
identificados como "dados de exemplo". Nunca é usado em silêncio.
"""
import json
import logging
import os
import tempfile
import threading
import time
from pathlib import Path

from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

logger = logging.getLogger("radar")

PASTA_FALLBACK = Path(__file__).resolve().parent / "fallback"

TTL_SUCESSO = 10 * 60  # 10 minutos
# Quando a API falha e usamos o arquivo de segurança, guardamos o resultado por
# pouco tempo para não insistir em uma API fora do ar a cada requisição.
TTL_FALHA = 2 * 60
# Espera, em segundos, antes de nova coleta automática após 1, 2 e 3+ falhas seguidas.
ESPERAS_APOS_FALHA = (2 * 60, 5 * 60, 15 * 60)

FONTE_AO_VIVO = "ao vivo"
FONTE_SEGURANCA = "cache de segurança"
FONTE_EXEMPLO = "dados de exemplo"


class FonteIndisponivel(Exception):
    """A API falhou e não existe arquivo de segurança para usar no lugar."""


class FonteDeDados:
    def __init__(self, nome, coletor, arquivo, exemplo=None):
        self.nome = nome
        self.coletor = coletor
        self.exemplo = exemplo  # função opcional que gera dados de exemplo (modo demonstração)
        self.arquivo = PASTA_FALLBACK / arquivo
        self.chave_cache = f"radar:{nome}"
        self._lock = threading.Lock()
        self._atualizando = threading.Event()
        self._nao_antes_de = 0.0  # instante (monotonic) antes do qual não se tenta de novo em segundo plano
        self._falhas_seguidas = 0

    # ------------------------------------------------------------------ arquivo
    def _ler_arquivo(self):
        try:
            with open(self.arquivo, encoding="utf-8") as f:
                dados = json.load(f)
            return dados if isinstance(dados, dict) else None
        except (OSError, ValueError):
            return None

    def _gravar_arquivo(self, dados):
        try:
            PASTA_FALLBACK.mkdir(parents=True, exist_ok=True)
            fd, caminho_tmp = tempfile.mkstemp(dir=PASTA_FALLBACK, suffix=".tmp")
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                json.dump(dados, f, ensure_ascii=False, indent=2)
            os.replace(caminho_tmp, self.arquivo)
        except OSError:
            logger.exception("Não foi possível gravar %s", self.arquivo)

    def _dados_de_exemplo(self):
        """Dados de exemplo, só se o modo demonstração estiver ligado."""
        if self.exemplo is None or not getattr(settings, "MODO_DEMO", False):
            return None
        return {
            **self.exemplo(),
            "fonte": FONTE_EXEMPLO,
            "coletado_em": timezone.now().isoformat(timespec="seconds"),
        }

    # -------------------------------------------------------------------- obter
    def obter(self):
        """Devolve os dados (cache -> ao vivo -> arquivo de segurança)."""
        resultado = cache.get(self.chave_cache)
        if resultado is not None:
            return resultado

        with self._lock:  # evita duas coletas simultâneas na mesma fonte
            resultado = cache.get(self.chave_cache)
            if resultado is not None:
                return resultado

            try:
                dados = self.coletor()
            except Exception as exc:  # noqa: BLE001 - qualquer falha aciona o plano B
                logger.warning("Falha ao coletar '%s': %s", self.nome, exc)
                self._registrar_falha()
                seguranca = self._ler_arquivo()
                if seguranca is not None:
                    resultado = {**seguranca, "fonte": FONTE_SEGURANCA}
                else:
                    resultado = self._dados_de_exemplo()
                if resultado is None:
                    raise FonteIndisponivel(
                        f"A fonte '{self.nome}' falhou e não há dados salvos."
                    ) from exc
                cache.set(self.chave_cache, resultado, TTL_FALHA)
                return resultado

            resultado = {
                "fonte": FONTE_AO_VIVO,
                "coletado_em": timezone.now().isoformat(timespec="seconds"),
                **dados,
            }
            self._falhas_seguidas = 0
            self._nao_antes_de = 0.0
            self._gravar_arquivo(resultado)
            cache.set(self.chave_cache, resultado, TTL_SUCESSO)
            return resultado

    def _registrar_falha(self):
        """Espera crescente (2, 5 e 15 min) antes de novas coletas AUTOMÁTICAS.

        Evita insistir em uma API que está limitando ou fora do ar. Quem pede
        a tela da fonte (ex.: /api/reputacao) sempre pode tentar de novo.
        """
        self._falhas_seguidas += 1
        espera = ESPERAS_APOS_FALHA[min(self._falhas_seguidas, len(ESPERAS_APOS_FALHA)) - 1]
        self._nao_antes_de = time.monotonic() + espera

    def obter_sem_bloquear(self):
        """Nunca espera a API. Devolve ``(dados_ou_None, atualizando)``.

        Usa o cache ou, na falta dele, o arquivo de segurança, e dispara uma
        coleta em segundo plano (se não estiver em tempo de espera após falha)
        para que a próxima consulta já tenha dados novos. Útil para a GDELT,
        que leva mais de 10 segundos por causa do limite de requisições.
        """
        resultado = cache.get(self.chave_cache)
        if resultado is not None:
            return resultado, self._atualizando.is_set()

        if not self._atualizando.is_set() and time.monotonic() >= self._nao_antes_de:
            self._atualizando.set()
            threading.Thread(target=self._atualizar, daemon=True).start()

        seguranca = self._ler_arquivo()
        if seguranca is not None:
            seguranca = {**seguranca, "fonte": FONTE_SEGURANCA}
        else:
            seguranca = self._dados_de_exemplo()
        return seguranca, self._atualizando.is_set()

    def _atualizar(self):
        try:
            self.obter()
        except FonteIndisponivel:
            pass  # a falha já foi registrada em obter()
        except Exception:  # noqa: BLE001
            logger.exception("Erro na atualização em segundo plano de '%s'", self.nome)
        finally:
            self._atualizando.clear()

    # ------------------------------------------------------------------- status
    def status(self):
        """Situação atual da fonte, sem fazer nenhuma requisição externa."""
        em_cache = cache.get(self.chave_cache)
        arquivo = self._ler_arquivo()
        dados = em_cache or arquivo
        espera = max(0, int(self._nao_antes_de - time.monotonic()))
        if em_cache is not None:
            estado = em_cache["fonte"]
        elif arquivo is not None:
            estado = FONTE_SEGURANCA
        else:
            estado = "sem dados"
        return {
            "nome": self.nome,
            "estado": estado,
            "coletado_em": dados.get("coletado_em") if dados else None,
            "em_cache": em_cache is not None,
            "arquivo_de_seguranca": arquivo is not None,
            "atualizando": self._atualizando.is_set(),
            "falhas_seguidas": self._falhas_seguidas,
            "proxima_coleta_automatica_em_s": espera,
        }
