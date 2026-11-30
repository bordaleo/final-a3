"""Normas e projetos de lei: API pública de Dados Abertos da Câmara dos Deputados.

https://dadosabertos.camara.leg.br/api/v2/proposicoes (sem chave)
"""
from collections import Counter

import requests

from .fontes import FonteDeDados

URL = "https://dadosabertos.camara.leg.br/api/v2/proposicoes"
URL_FICHA = "https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao={id}"
TIMEOUT = 10  # segundos

# O parâmetro "keywords" da Câmara busca no índice de palavras-chave das
# proposições, por isso frases muito específicas podem retornar poucos itens.
# Palavras mais amplas ajudam a cobrir o tema.
PALAVRAS_CHAVE = [
    "embalagens plásticas",
    "resíduos sólidos",
    "logística reversa",
    "plástico",
    "embalagem",
    "resíduos",
]


def _buscar(palavra_chave):
    resposta = requests.get(
        URL,
        params={
            "keywords": palavra_chave,
            "ordem": "DESC",
            "ordenarPor": "id",
            "itens": 100,
        },
        headers={"Accept": "application/json"},
        timeout=TIMEOUT,
    )
    resposta.raise_for_status()
    resposta.encoding = "utf-8"
    corpo = resposta.json()
    dados = corpo.get("dados") if isinstance(corpo, dict) else None
    if not isinstance(dados, list):
        raise ValueError("Resposta da Câmara fora do formato esperado.")
    return dados


def coletar():
    """Busca por palavra-chave, une sem duplicar por id e calcula os totais."""
    por_id = {}
    for palavra in PALAVRAS_CHAVE:
        for item in _buscar(palavra):
            if item.get("id") is not None:
                por_id[item["id"]] = item

    if not por_id:
        raise ValueError("A Câmara não retornou nenhuma proposição.")

    projetos = list(por_id.values())
    por_ano = Counter(p["ano"] for p in projetos if p.get("ano"))
    mais_recentes = sorted(projetos, key=lambda p: p["id"], reverse=True)[:10]

    def resumir(p):
        return {
            "id": p["id"],
            "identificacao": f'{p.get("siglaTipo", "")} {p.get("numero", "")}/{p.get("ano", "")}'.strip(),
            "ementa": (p.get("ementa") or "").strip(),
            "ano": p.get("ano"),
            "link": URL_FICHA.format(id=p["id"]),
        }

    return {
        "palavras_chave": PALAVRAS_CHAVE,
        "total": len(projetos),
        "por_ano": [{"ano": ano, "total": por_ano[ano]} for ano in sorted(por_ano)],
        "recentes": [resumir(p) for p in mais_recentes],
        # Lista completa (usada na classificação de relevância e na exposição ponderada).
        "projetos": [resumir(p) for p in sorted(projetos, key=lambda p: p["id"], reverse=True)],
    }


fonte_normas = FonteDeDados("normas", coletar, "normas.json")
