"""Junta fontes externas, classificação, indicadores e regras (usado pelas views)."""
from . import indicadores as calc
from .camara import fonte_normas
from .classificacao import enriquecer_normas, enriquecer_reputacao
from .fontes import FonteIndisponivel
from .gdelt import fonte_reputacao
from .regras import gerar_riscos


def contexto():
    """Dados externos já classificados.

    Câmara: rápida, pode esperar. GDELT: nunca bloqueia (cache -> arquivo de
    segurança -> coleta em segundo plano).
    """
    try:
        normas = fonte_normas.obter()
    except FonteIndisponivel:
        normas = None
    reputacao, atualizando = fonte_reputacao.obter_sem_bloquear()
    return {
        "normas": enriquecer_normas(normas),
        "reputacao": enriquecer_reputacao(reputacao),
        "atualizando": atualizando,
    }


def indicadores(ctx, loja=None):
    return calc.montar_indicadores(loja, ctx["normas"], ctx["reputacao"], ctx["atualizando"])


def riscos(ctx):
    """Riscos gerados pelo motor de regras a partir dos indicadores da REDE."""
    rede = indicadores(ctx, None)
    return gerar_riscos(rede, ctx["normas"], ctx["reputacao"])
