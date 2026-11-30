"""Dados de EXEMPLO da reputação (modo demonstração).

Só são usados se ECORADAR_MODO_DEMO=1 e se a GDELT estiver indisponível sem coleta
salva. Não vêm da GDELT: são fictícios, com a mesma estrutura, para que o painel
possa ser demonstrado mesmo sem acesso à API. Sempre aparecem como "dados de exemplo".
"""
import math
from datetime import datetime, timedelta

# Títulos fictícios, escritos para exercitar o classificador (temas e sentimentos variados).
TITULOS = [
    "Exemplo: decreto obriga supermercados a manter pontos de entrega de embalagens plásticas",
    "Exemplo: rede de supermercados amplia coleta seletiva e parceria com cooperativas de catadores",
    "Exemplo: consumidores criticam excesso de embalagens plásticas em produtos de marca própria",
    "Exemplo: multa por descumprimento da logística reversa preocupa varejistas",
    "Exemplo: custo de embalagens com conteúdo reciclado deve encarecer produtos no mercado",
    "Exemplo: varejo anuncia meta de reduzir sacolas plásticas e adota embalagem reciclável",
    "Exemplo: denúncia aponta descarte irregular de plástico em loja de atacarejo",
    "Exemplo: governo regulamenta metas de reciclagem para embalagens no varejo",
    "Exemplo: pesquisa mostra que consumidores preferem marcas com embalagem sustentável",
    "Exemplo: lixo plástico cresce e poluição preocupa moradores da zona leste",
    "Exemplo: projeto de lei propõe incentivo tributário para embalagens retornáveis",
    "Exemplo: supermercado inova com reposição a granel e reduz resíduo de plástico",
]


def reputacao_exemplo():
    hoje = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    serie = []
    for i in range(30):
        dia = hoje - timedelta(days=29 - i)
        serie.append(
            {
                "data": dia.isoformat(),
                "tom": round(-2.2 + 1.1 * math.sin(i / 4.0), 3),
                "volume": round(0.022 + 0.008 * math.cos(i / 5.0) + i * 0.0004, 4),
            }
        )
    noticias = [
        {
            "titulo": titulo,
            "dominio": "exemplo.com.br",
            "url": "",  # sem link: o conteúdo é fictício
            "data": (hoje - timedelta(days=i)).isoformat(),
        }
        for i, titulo in enumerate(TITULOS)
    ]
    tons = [p["tom"] for p in serie]
    vols = [p["volume"] for p in serie]
    meio = len(vols) // 2
    antes, depois = sum(vols[:meio]) / meio, sum(vols[meio:]) / (len(vols) - meio)
    return {
        "consulta": "DADOS DE EXEMPLO (não vêm da GDELT)",
        "periodo": "1month",
        "tom_medio": round(sum(tons) / len(tons), 2),
        "variacao_volume": round((depois - antes) / antes * 100, 1),
        "pct_negativo": round(sum(1 for t in tons if t <= -2.0) / len(tons) * 100, 1),
        "limiar_tom_negativo": -2.0,
        "serie": serie,
        "noticias": noticias,
    }
