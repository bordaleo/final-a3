"""Views simples (sem Django REST Framework): apenas JsonResponse."""
from django.conf import settings
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET

from . import analise, regras
from . import indicadores as calc
from . import relatorio as rel
from .camara import fonte_normas
from .classificacao import enriquecer_normas, enriquecer_reputacao
from .dados import LOJAS
from .fontes import FonteIndisponivel
from .gdelt import fonte_reputacao

AVISO_SIMULADO = "Dados internos simulados, apenas para demonstração."


def _json(dados, status=200):
    return JsonResponse(dados, status=status, json_dumps_params={"ensure_ascii": False})


def _erro(mensagem, status):
    return _json({"erro": mensagem}, status=status)


@require_GET
def indicadores(request):
    loja = None
    loja_id = request.GET.get("loja")
    if loja_id:
        loja = calc.encontrar_loja(loja_id)
        if loja is None:
            return _erro(f"Unidade '{loja_id}' não encontrada.", 404)

    ctx = analise.contexto()
    lista = analise.indicadores(ctx, loja)
    return _json(
        {
            "loja": {"id": loja["id"], "nome": loja["nome"]} if loja else {"id": "", "nome": "Todas as unidades"},
            "lojas": [{"id": l["id"], "nome": l["nome"]} for l in LOJAS],
            "indicadores": lista,
            "pendente": any(i.get("pendente") for i in lista),
            "simulado": True,
            "aviso": AVISO_SIMULADO,
        }
    )


@require_GET
def lojas(request):
    return _json({"lojas": calc.dados_por_loja(), "simulado": True, "aviso": AVISO_SIMULADO})


@require_GET
def riscos(request):
    ctx = analise.contexto()
    return _json(
        {
            "riscos": analise.riscos(ctx),
            "simulado": True,
            "aviso": "Riscos gerados automaticamente por regras a partir dos indicadores (dados internos simulados).",
        }
    )


@require_GET
def normas(request):
    try:
        return _json(enriquecer_normas(fonte_normas.obter()))
    except FonteIndisponivel:
        return _erro("Não foi possível obter os dados da Câmara dos Deputados.", 503)


@require_GET
def reputacao(request):
    """Devolve rápido o que já existe (cache ou arquivo de segurança) e atualiza em segundo plano.

    Só espera a coleta quando não há nenhum dado salvo.
    """
    dados, atualizando = fonte_reputacao.obter_sem_bloquear()
    if dados is None:
        try:
            dados, atualizando = fonte_reputacao.obter(), False
        except FonteIndisponivel:
            return _erro("Não foi possível obter os dados de reputação.", 503)
    return _json({**enriquecer_reputacao(dados), "atualizando": atualizando})


@require_GET
def historico(request):
    return _json(
        {
            "meses": calc.historico_rede(),
            "metas": {k: calc.LIMITES[k] for k in calc.INDICADORES_HISTORICO},
            "simulado": True,
            "aviso": AVISO_SIMULADO,
        }
    )


@require_GET
def relatorio(request):
    """Tudo o que o relatório precisa em uma única resposta (não espera a GDELT)."""
    ctx = analise.contexto()
    ind = analise.indicadores(ctx, None)
    riscos_gerados = analise.riscos(ctx)
    lojas_dados = calc.dados_por_loja()
    normas_ = ctx["normas"]
    rep = ctx["reputacao"]
    return _json(
        {
            "gerado_em": timezone.now().isoformat(timespec="seconds"),
            "simulado": True,
            "aviso": AVISO_SIMULADO,
            "resumo_executivo": rel.resumo_executivo(ind, riscos_gerados, lojas_dados, normas_, rep),
            "prazo_relatorio": rel.prazo_relatorio(),
            "indicadores": ind,
            "lojas": lojas_dados,
            "riscos": riscos_gerados,
            "normas": (
                {
                    "fonte": normas_["fonte"],
                    "coletado_em": normas_.get("coletado_em"),
                    "total": normas_["total"],
                    "projetos_relevantes": normas_["projetos_relevantes"],
                    "exposicao_ponderada": normas_["exposicao_ponderada"],
                    "mais_relevantes": normas_["mais_relevantes"][:5],
                }
                if normas_
                else None
            ),
            "reputacao": (
                {
                    "fonte": rep["fonte"],
                    "coletado_em": rep.get("coletado_em"),
                    "tom_medio": rep.get("tom_medio"),
                    "variacao_volume": rep.get("variacao_volume"),
                    "pct_negativo": rep.get("pct_negativo"),
                    "por_sentimento": rep.get("por_sentimento"),
                    "por_tema": rep.get("por_tema"),
                    "noticias": (rep.get("noticias") or [])[:5],
                }
                if rep
                else None
            ),
        }
    )


@require_GET
def status(request):
    """Saúde das fontes de dados e regras em vigor. Não faz nenhuma requisição externa."""
    return _json(
        {
            "regras": [
                {
                    "id": r["id"],
                    "indicador": r["indicador"],
                    "tipo": r["tipo"],
                    "impacto": r["impacto"],
                    "titulo": r["titulo"],
                    "externo": bool(r.get("externo")),
                }
                for r in regras.REGRAS
            ],
            "limites": calc.LIMITES,
            "fontes": [
                {**fonte_normas.status(), "rotulo": "API de Dados Abertos da Câmara dos Deputados"},
                {**fonte_reputacao.status(), "rotulo": "GDELT Project (DOC 2.0)"},
            ],
            "modo_demo": bool(getattr(settings, "MODO_DEMO", False)),
            "agora": timezone.now().isoformat(timespec="seconds"),
        }
    )
