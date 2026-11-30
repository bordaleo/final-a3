"""Motor de regras: transforma indicadores em riscos priorizados.

Cada regra olha UM indicador e decide se existe um risco, com que probabilidade e
qual ação recomendar. A probabilidade vem dos dados; o impacto é definido pela
regra (reflete a gravidade do tema para o negócio). Score = probabilidade x impacto.

Probabilidade (1 a 3), conforme a situação do indicador:
  3  rede em estado crítico, OU metade ou mais das unidades em estado crítico
  2  rede em atenção, OU ao menos uma unidade em estado crítico
  1  demais casos (situação sob controle: mantém monitoramento)

Para indicadores externos (exposição regulatória e reputacional) só há o valor da
rede, então a probabilidade vem apenas do status da rede.

Todo risco traz as "evidências" (os números que o originaram), para que a decisão
seja explicável, e a regra que o gerou.
"""
from .indicadores import ROTULOS_STATUS, dados_por_loja, nivel_de_risco


def _fmt(valor, casas=1):
    return f"{valor:.{casas}f}".replace(".", ",")


def _probabilidade(status_rede, status_unidades):
    criticas = sum(1 for s in status_unidades if s == "critico")
    if status_rede == "critico" or (status_unidades and criticas >= len(status_unidades) / 2):
        return 3
    if status_rede == "atencao" or criticas >= 1:
        return 2
    return 1


def _unidades_fora_da_meta(lojas, chave, casas=1, sufixo="%"):
    """'Zona Leste (55,0%), Atacarejo Norte (70,0%)': unidades não-OK, da pior para a melhor."""
    fora = [l for l in lojas if l["status"][chave] != "ok"]
    ordem_status = {"critico": 0, "atencao": 1}
    fora.sort(key=lambda l: (ordem_status.get(l["status"][chave], 2), l[chave]))
    return ", ".join(f'{l["nome"]} ({_fmt(l[chave], casas)}{sufixo})' for l in fora) or "nenhuma"


# Cada regra: indicador observado, tipo de risco, impacto, e textos.
REGRAS = [
    {
        "id": "conformidade",
        "indicador": "conformidade",
        "tipo": "regulatório",
        "impacto": 3,
        "titulo": "Descumprimento das obrigações do Decreto nº 12.688/2025",
        "acao": (
            "Montar plano de adequação por unidade, com prazos e responsáveis, e consolidar os dados de "
            "pontos de entrega voluntária e destinação para o relatório anual (prazo: 30 de julho)."
        ),
        "responsavel": "Gestão de Sustentabilidade e Jurídico",
        "casas": 1, "sufixo": "%",
    },
    {
        "id": "desvio_aterro",
        "indicador": "desvio_aterro",
        "tipo": "operacional",
        "impacto": 2,
        "titulo": "Baixo desvio de aterro do plástico operacional",
        "acao": (
            "Segregar filmes, caixas e sacolas na origem, instalar pontos de entrega voluntária sinalizados "
            "e firmar parceria com cooperativas de catadores nas unidades mais críticas."
        ),
        "responsavel": "Gerência de Operações e de Lojas",
        "casas": 1, "sufixo": "%",
    },
    {
        "id": "reciclabilidade",
        "indicador": "reciclabilidade",
        "tipo": "reputacional",
        "impacto": 3,
        "titulo": "Portfólio com embalagens de baixa reciclabilidade",
        "acao": (
            "Mapear categorias e fornecedores com embalagens multicamadas, iniciar testes com embalagem "
            "monomaterial na marca própria e preparar comunicação ao consumidor sobre a mudança."
        ),
        "responsavel": "Compras e Marketing",
        "casas": 1, "sufixo": "%",
    },
    {
        "id": "intensidade_plastica",
        "indicador": "intensidade_plastica",
        "tipo": "financeiro",
        "impacto": 2,
        "titulo": "Alta intensidade plástica e repasse de custos de embalagem",
        "acao": (
            "Definir metas de redução por unidade e categoria e renegociar contratos com antecedência, "
            "simulando o impacto das metas de conteúdo reciclado no custo das principais categorias."
        ),
        "responsavel": "Compras e Financeiro",
        "casas": 2, "sufixo": " kg/R$ mil",
    },
    {
        "id": "exposicao_regulatoria",
        "indicador": "exposicao_regulatoria",
        "tipo": "regulatório",
        "impacto": 3,
        "titulo": "Novas normas em discussão que afetam embalagens e resíduos",
        "acao": (
            "Acompanhar os projetos mais relevantes, avaliar o impacto sobre o portfólio e definir um plano "
            "de adequação antecipada, com prazos, antes de a obrigação entrar em vigor."
        ),
        "responsavel": "Jurídico e Gestão de Sustentabilidade",
        "externo": True,
    },
    {
        "id": "risco_reputacional",
        "indicador": "risco_reputacional",
        "tipo": "reputacional",
        "impacto": 3,
        "titulo": "Cobertura negativa da imprensa sobre plástico e varejo",
        "acao": (
            "Ajustar o posicionamento e a comunicação socioambiental, responder aos temas mais citados "
            "e divulgar as ações da rede em reciclagem e logística reversa."
        ),
        "responsavel": "Marketing e Comunicação",
        "externo": True,
    },
]


def _detalhe(regra, ind, lojas, normas, reputacao):
    """Texto com os números reais que justificam o risco."""
    meta = ind["faixas"]
    comparador = "≥" if meta["maior_melhor"] else "≤"
    cid = regra["id"]

    if cid == "exposicao_regulatoria":
        return (
            f'{normas["total"]} projetos de lei sobre o tema na Câmara, dos quais '
            f'{normas["projetos_relevantes"]} de relevância alta ou média. A exposição ponderada por '
            f'relevância e atualidade é de {_fmt(ind["valor"])} (meta {comparador} {_fmt(meta["ok"], 0)}).'
        )
    if cid == "risco_reputacional":
        n = len(reputacao.get("noticias") or [])
        temas = reputacao.get("por_tema") or {}
        tema_principal = max(temas.items(), key=lambda kv: kv[1])[0] if temas else None
        base = f'{_fmt(ind["valor"])}% das notícias analisadas são negativas (meta {comparador} {_fmt(meta["ok"], 0)}%)'
        if n:
            base = f'{_fmt(ind["valor"])}% das {n} notícias analisadas são negativas (meta {comparador} {_fmt(meta["ok"], 0)}%)'
        base += f"; tema mais frequente: {tema_principal}." if tema_principal else "."
        if reputacao.get("fonte") == "dados de exemplo":
            base += " ATENÇÃO: baseado em dados de exemplo, não na GDELT."
        return base

    casas, sufixo = regra["casas"], regra["sufixo"]
    return (
        f'Valor da rede: {_fmt(ind["valor"], casas)}{sufixo} (meta {comparador} {_fmt(meta["ok"], casas)}{sufixo}). '
        f'Unidades fora da meta: {_unidades_fora_da_meta(lojas, regra["indicador"], casas, sufixo)}.'
    )


def gerar_riscos(indicadores_rede, normas=None, reputacao=None):
    """Aplica as regras e devolve os riscos ordenados por score (maior primeiro).

    indicadores_rede: lista de indicadores da rede (saída de montar_indicadores).
    """
    lojas = dados_por_loja()
    por_id = {i["id"]: i for i in indicadores_rede}
    riscos = []

    for posicao, regra in enumerate(REGRAS, start=1):
        ind = por_id.get(regra["indicador"])
        if ind is None or ind["valor"] is None:
            continue  # sem dado, sem risco calculável

        if regra.get("externo"):
            unidades = []
            justificativa = f'Rede em estado "{ROTULOS_STATUS[ind["status"]].lower()}" (indicador externo)'
        else:
            unidades = [l["status"][regra["indicador"]] for l in lojas]
            criticas = unidades.count("critico")
            justificativa = (
                f'Rede em estado "{ROTULOS_STATUS[ind["status"]].lower()}"; '
                f"{criticas} de {len(unidades)} unidades em estado crítico"
            )

        probabilidade = _probabilidade(ind["status"], unidades)
        score = probabilidade * regra["impacto"]
        riscos.append(
            {
                "id": posicao,
                "regra": regra["id"],
                "tipo": regra["tipo"],
                "titulo": regra["titulo"],
                "detalhe": _detalhe(regra, ind, lojas, normas, reputacao),
                "acao": regra["acao"],
                "responsavel": regra["responsavel"],
                "probabilidade": probabilidade,
                "impacto": regra["impacto"],
                "score": score,
                "nivel": nivel_de_risco(score),
                "justificativa": justificativa,
                "indicador": {
                    "id": ind["id"],
                    "nome": ind["nome"],
                    "valor": ind["valor"],
                    "unidade": ind["unidade"],
                    "status": ind["status"],
                    "status_rotulo": ind["status_rotulo"],
                },
                "gerado_por": "regra",
            }
        )

    # Maior score primeiro; desempate pela ordem de cadastro das regras.
    return sorted(riscos, key=lambda r: (-r["score"], r["id"]))
