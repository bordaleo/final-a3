"""Cálculo dos indicadores e da matriz de risco (feito em Python).

Fórmulas conforme o Quadro 3 do documento da Entrega 1.
"""
from .dados import HISTORICO_REDE, LOJAS, MES_ATUAL

ROTULOS_STATUS = {
    "ok": "OK",
    "atencao": "Atenção",
    "critico": "Crítico",
    "indisponivel": "Sem dados",
}

# Limites de status. "maior_melhor": valores maiores são melhores.
# Para maior_melhor=True:  valor >= ok -> ok; valor >= atencao -> atenção; senão crítico.
# Para maior_melhor=False: valor <= ok -> ok; valor <= atencao -> atenção; senão crítico.
LIMITES = {
    "intensidade_plastica": {"ok": 5.5, "atencao": 7.0, "maior_melhor": False},
    "reciclabilidade": {"ok": 65.0, "atencao": 55.0, "maior_melhor": True},
    "desvio_aterro": {"ok": 55.0, "atencao": 40.0, "maior_melhor": True},
    "conformidade": {"ok": 90.0, "atencao": 75.0, "maior_melhor": True},
    "exposicao_regulatoria": {"ok": 10, "atencao": 20, "maior_melhor": False},
    "risco_reputacional": {"ok": 30.0, "atencao": 50.0, "maior_melhor": False},
}


def status_de(chave, valor):
    if valor is None:
        return "indisponivel"
    lim = LIMITES[chave]
    if lim["maior_melhor"]:
        if valor >= lim["ok"]:
            return "ok"
        return "atencao" if valor >= lim["atencao"] else "critico"
    if valor <= lim["ok"]:
        return "ok"
    return "atencao" if valor <= lim["atencao"] else "critico"


def _razao(numerador, denominador, fator=1.0):
    return round(numerador / denominador * fator, 2) if denominador else None


def somar_lojas(lojas):
    """Soma os campos numéricos das unidades (visão da rede)."""
    campos = [k for k, v in lojas[0].items() if isinstance(v, (int, float))]
    return {k: sum(loja[k] for loja in lojas) for k in campos}


def indicadores_internos(base):
    """Indicadores calculados só com dados internos (simulados)."""
    return {
        "intensidade_plastica": _razao(base["plastico_mercado_kg"], base["faturamento_mil"]),
        "reciclabilidade": _razao(base["massa_reciclavel_kg"], base["plastico_mercado_kg"], 100),
        "desvio_aterro": _razao(base["plastico_reciclado_kg"], base["plastico_gerado_kg"], 100),
        "conformidade": _razao(base["obrigacoes_atendidas"], base["obrigacoes_total"], 100),
    }


def dados_por_loja():
    """Conteúdo de /api/lojas: dados brutos e indicadores internos por unidade."""
    resultado = []
    for loja in LOJAS:
        calculados = indicadores_internos(loja)
        pct_mencoes = _razao(loja["mencoes_negativas"], loja["mencoes_total"], 100)
        resultado.append(
            {
                **loja,
                "intensidade_plastica": calculados["intensidade_plastica"],
                "reciclabilidade": calculados["reciclabilidade"],
                "desvio_aterro": calculados["desvio_aterro"],
                "conformidade": calculados["conformidade"],
                "mencoes_negativas_pct": pct_mencoes,
                "status": {
                    chave: status_de(chave, valor) for chave, valor in calculados.items()
                },
            }
        )
    return resultado


def encontrar_loja(loja_id):
    return next((l for l in LOJAS if l["id"] == loja_id), None)


def montar_indicadores(loja, normas, reputacao, reputacao_atualizando):
    """Monta a lista de indicadores.

    loja: dict de uma unidade, ou None para a rede inteira.
    normas / reputacao: respostas das fontes externas (ou None se indisponíveis).
    """
    base = loja if loja else somar_lojas(LOJAS)
    valores = indicadores_internos(base)

    interno = {"tipo": "interno", "rotulo": "Interno (simulado)"}

    def item(chave, nome, valor, unidade, formula, origem, complemento=None):
        status = status_de(chave, valor)
        lim = LIMITES[chave]
        return {
            "id": chave,
            "nome": nome,
            "valor": valor,
            "unidade": unidade,
            "formula": formula,
            "complemento": complemento,
            "status": status,
            "status_rotulo": ROTULOS_STATUS[status],
            "origem": origem,
            # Faixas usadas pelo medidor da interface.
            "faixas": {
                "ok": lim["ok"],
                "atencao": lim["atencao"],
                "maior_melhor": lim["maior_melhor"],
                "maximo": 100 if "%" in unidade else round(lim["atencao"] * 1.6, 2),
            },
        }

    lista = [
        item(
            "intensidade_plastica", "Intensidade plástica", valores["intensidade_plastica"],
            "kg por R$ mil",
            "Plástico colocado no mercado ÷ faturamento (R$ mil)", interno,
        ),
        item(
            "reciclabilidade", "Reciclabilidade do portfólio", valores["reciclabilidade"], "%",
            "Massa reciclável ÷ plástico colocado no mercado", interno,
        ),
        item(
            "desvio_aterro", "Desvio de aterro", valores["desvio_aterro"], "%",
            "Plástico reciclado ÷ plástico gerado na operação", interno,
        ),
        item(
            "conformidade", "Conformidade", valores["conformidade"], "%",
            "Obrigações de logística reversa atendidas ÷ total", interno,
        ),
    ]

    # Exposição regulatória: projetos da Câmara PONDERADOS por relevância e atualidade
    # (Quadro 3). Igual para todas as unidades.
    if normas:
        origem_normas = {
            "tipo": "api", "rotulo": "API Câmara dos Deputados",
            "fonte": normas["fonte"], "coletado_em": normas.get("coletado_em"),
        }
        ponderada = normas["exposicao_ponderada"]
        complemento = (
            f'{normas["total"]} projetos encontrados, '
            f'{normas["projetos_relevantes"]} de relevância alta ou média'
        )
    else:
        origem_normas = {"tipo": "api", "rotulo": "API Câmara dos Deputados", "fonte": None}
        ponderada, complemento = None, None
    lista.append(
        item(
            "exposicao_regulatoria", "Exposição regulatória", ponderada, "projetos ponderados",
            "Soma de (relevância × atualidade) dos projetos de lei da Câmara (indicador da rede)",
            origem_normas, complemento,
        )
    )

    # Risco reputacional: % de menções negativas (GDELT), igual para todas as unidades.
    if reputacao and reputacao.get("pct_negativo") is not None:
        origem_rep = {
            "tipo": "api", "rotulo": reputacao.get("provedor") or "API GDELT",
            "fonte": reputacao["fonte"], "coletado_em": reputacao.get("coletado_em"),
        }
        pct = reputacao["pct_negativo"]
        n = len(reputacao.get("noticias") or [])
        if reputacao.get("criterio_negativo") == "titulos":
            formula = "% dos títulos de notícias classificados como negativos (indicador da rede)"
            complemento_rep = f"{n} notícias analisadas"
        else:
            formula = "Parcela do último mês com tom das notícias em ou abaixo de -2 (indicador da rede)"
            complemento_rep = None
        if reputacao.get("tom_medio") is not None:
            tom = f'tom médio {str(reputacao["tom_medio"]).replace(".", ",")}'
            complemento_rep = f"{complemento_rep} · {tom}" if complemento_rep else tom
    else:
        origem_rep = {"tipo": "api", "rotulo": "API GDELT", "fonte": None}
        pct, complemento_rep = None, None
        formula = "% dos títulos de notícias classificados como negativos (indicador da rede)"
    lista.append(
        item("risco_reputacional", "Risco reputacional", pct, "% negativo", formula, origem_rep, complemento_rep)
    )
    lista[-1]["pendente"] = bool(reputacao_atualizando)
    return lista


def nivel_de_risco(score):
    if score >= 6:
        return "alto"
    if score >= 3:
        return "medio"
    return "baixo"

INDICADORES_HISTORICO = ("intensidade_plastica", "reciclabilidade", "desvio_aterro", "conformidade")


def historico_rede():
    """Evolução mensal dos indicadores internos da rede (meses anteriores simulados + mês atual calculado)."""
    atual = {"mes": MES_ATUAL, **indicadores_internos(somar_lojas(LOJAS))}
    return [
        {**mes, "status": {chave: status_de(chave, mes[chave]) for chave in INDICADORES_HISTORICO}}
        for mes in (*HISTORICO_REDE, atual)
    ]