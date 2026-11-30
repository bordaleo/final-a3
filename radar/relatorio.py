"""Resumo executivo e dados do relatório (gerados automaticamente a partir dos indicadores)."""
from datetime import date

from .indicadores import ROTULOS_STATUS


def prazo_relatorio(hoje=None):
    """Próximo prazo do relatório anual do Decreto nº 12.688/2025 (30 de julho)."""
    hoje = hoje or date.today()
    prazo = date(hoje.year, 7, 30)
    if hoje > prazo:
        prazo = date(hoje.year + 1, 7, 30)
    return {"data": prazo.isoformat(), "dias": (prazo - hoje).days}


def _plural(n, singular, plural):
    return f"{n} {singular if n == 1 else plural}"


def resumo_executivo(indicadores, riscos, lojas, normas=None, reputacao=None):
    """Lista de parágrafos curtos em português, com base nos números atuais."""
    disponiveis = [i for i in indicadores if i["status"] != "indisponivel"]
    criticos = [i for i in disponiveis if i["status"] == "critico"]
    atencao = [i for i in disponiveis if i["status"] == "atencao"]
    ok = [i for i in disponiveis if i["status"] == "ok"]

    paragrafos = [
        f"A rede, com {_plural(len(lojas), 'unidade monitorada', 'unidades monitoradas')}, "
        f"tem {_plural(len(criticos), 'indicador crítico', 'indicadores críticos')}, "
        f"{_plural(len(atencao), 'em atenção', 'em atenção')} e "
        f"{_plural(len(ok), 'dentro da meta', 'dentro da meta')}, entre {len(disponiveis)} com dados disponíveis."
    ]

    if criticos:
        nomes = ", ".join(i["nome"].lower() for i in criticos)
        paragrafos.append(f"Os pontos mais urgentes são: {nomes}.")

    if riscos:
        r = riscos[0]
        paragrafos.append(
            f'O risco de maior prioridade é "{r["titulo"]}" (risco {r["tipo"]}, score {r["score"]}), '
            f'gerado a partir do indicador {r["indicador"]["nome"].lower()}. '
            f'Ação recomendada: {r["acao"][0].lower() + r["acao"][1:]}'
        )

    # Unidade com mais indicadores críticos.
    por_unidade = sorted(
        ((sum(1 for s in l["status"].values() if s == "critico"), l["nome"]) for l in lojas),
        reverse=True,
    )
    if por_unidade and por_unidade[0][0] > 0:
        qtd, nome = por_unidade[0]
        paragrafos.append(
            f"A unidade que mais precisa de atenção é {nome}, com "
            f"{_plural(qtd, 'indicador crítico', 'indicadores críticos')}."
        )

    if normas:
        paragrafos.append(
            f'Na Câmara dos Deputados foram encontrados {normas["total"]} projetos de lei sobre o tema; '
            f'{normas["projetos_relevantes"]} têm relevância alta ou média para embalagens e resíduos.'
        )
    if reputacao and reputacao.get("pct_negativo") is not None:
        paragrafos.append(
            f'Na imprensa, {str(reputacao["pct_negativo"]).replace(".", ",")}% das notícias analisadas '
            f"sobre plástico e varejo têm tom negativo."
            + (" (Dados de exemplo, não vêm da GDELT.)" if reputacao.get("fonte") == "dados de exemplo" else "")
        )
    return paragrafos


def legenda_status():
    return ROTULOS_STATUS
