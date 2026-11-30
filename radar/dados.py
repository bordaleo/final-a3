"""Dados internos SIMULADOS do EcoRadar.

Estes números são fictícios e servem apenas para demonstrar o painel. Em um
cenário real, viriam do ERP, do cadastro de produtos, dos MTRs e dos registros
de logística reversa (ver Quadro 2 do documento da Entrega 1).

Unidades: massas em kg/mês; faturamento em R$ mil/mês.
"""

LOJAS = [
    {
        "id": "centro",
        "nome": "Centro",
        "plastico_gerado_kg": 18400,
        "plastico_reciclado_kg": 9900,
        "plastico_mercado_kg": 46200,
        "massa_reciclavel_kg": 33500,
        "faturamento_mil": 9800,
        "obrigacoes_atendidas": 17,
        "obrigacoes_total": 20,
        "mencoes_negativas": 38,
        "mencoes_total": 410,
    },
    {
        "id": "zona-leste",
        "nome": "Zona Leste",
        "plastico_gerado_kg": 14200,
        "plastico_reciclado_kg": 4300,
        "plastico_mercado_kg": 37000,
        "massa_reciclavel_kg": 22100,
        "faturamento_mil": 6900,
        "obrigacoes_atendidas": 11,
        "obrigacoes_total": 20,
        "mencoes_negativas": 71,
        "mencoes_total": 380,
    },
    {
        "id": "zona-sul",
        "nome": "Zona Sul",
        "plastico_gerado_kg": 12600,
        "plastico_reciclado_kg": 7800,
        "plastico_mercado_kg": 33900,
        "massa_reciclavel_kg": 24400,
        "faturamento_mil": 7300,
        "obrigacoes_atendidas": 18,
        "obrigacoes_total": 20,
        "mencoes_negativas": 22,
        "mencoes_total": 290,
    },
    {
        "id": "atacarejo-norte",
        "nome": "Atacarejo Norte",
        "plastico_gerado_kg": 26800,
        "plastico_reciclado_kg": 11000,
        "plastico_mercado_kg": 80000,
        "massa_reciclavel_kg": 51300,
        "faturamento_mil": 12100,
        "obrigacoes_atendidas": 13,
        "obrigacoes_total": 20,
        "mencoes_negativas": 64,
        "mencoes_total": 520,
    },
]

# Evolução da REDE nos meses anteriores (também simulada). O mês atual não está aqui:
# é calculado em tempo real a partir de LOJAS, para o gráfico terminar sempre no valor do painel.
HISTORICO_REDE = [
    {"mes": "2026-06", "intensidade_plastica": 6.90, "reciclabilidade": 55.0, "desvio_aterro": 33.0, "conformidade": 58.0},
    {"mes": "2026-07", "intensidade_plastica": 6.70, "reciclabilidade": 57.5, "desvio_aterro": 35.5, "conformidade": 62.0},
    {"mes": "2026-08", "intensidade_plastica": 6.40, "reciclabilidade": 60.0, "desvio_aterro": 38.0, "conformidade": 66.0},
    {"mes": "2026-09", "intensidade_plastica": 6.00, "reciclabilidade": 62.5, "desvio_aterro": 41.0, "conformidade": 69.5},
    {"mes": "2026-10", "intensidade_plastica": 5.70, "reciclabilidade": 64.5, "desvio_aterro": 43.5, "conformidade": 72.0},
]
MES_ATUAL = "2026-11"