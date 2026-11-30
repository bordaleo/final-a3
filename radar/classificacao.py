"""Classificação automática de textos (PLN simples, baseado em dicionários).

Usado em duas frentes:

* notícias da GDELT (títulos): tema principal (regulatório, operacional,
  reputacional, financeiro) e sentimento (negativo, neutro, positivo);
* projetos de lei da Câmara (ementas): relevância para o plástico/embalagens
  (0 a 100), tema e nível (alta, média, baixa).

Escolha deliberada: dicionários de termos com pesos, e não um modelo de
aprendizado de máquina. Assim cada resultado é explicável ("classificado como
regulatório por: decreto, norma"), não exige treino nem dados rotulados e
funciona sem internet. O documento da Entrega 1 (seção 5.5) prevê regras na
primeira versão e IA na seguinte.
"""
import re
import unicodedata

from django.utils import timezone

# ----------------------------------------------------------------- utilidades


def normalizar(texto):
    """Minúsculas, sem acentos e com espaços simples."""
    texto = unicodedata.normalize("NFKD", texto or "")
    texto = "".join(c for c in texto if not unicodedata.combining(c)).lower()
    return " " + re.sub(r"[^a-z0-9]+", " ", texto).strip() + " "


def _acertos(texto_normalizado, termos):
    """Termos encontrados (como começo de palavra) no texto já normalizado."""
    return [t for t in termos if (" " + t) in texto_normalizado]


# ------------------------------------------------------------------- notícias

TEMAS = {
    "regulatório": [
        "decreto", "lei ", "leis ", "norma", "regulament", "legisla", "projeto de lei", "proib",
        "obrigator", "obrigac", "fiscaliz", "multa", "licenc", "pnrs", "politica nacional",
        "governo", "camara", "senado", "portaria", "resolucao", "meta de",
    ],
    "operacional": [
        "reciclag", "recicl", "coleta", "residuo", "descart", "cooperativ", "catador", "aterro",
        "lixo", "segreg", "logistica reversa", "ponto de entrega", "embalag", "sacola", "loja",
        "supermercad", "varejo", "operac",
    ],
    "reputacional": [
        "consumidor", "denunc", "polemic", "boicote", "critic", "campanha", "marca", "imagem",
        "greenwashing", "protesto", "rede social", "reclamac", "ativista", "ong", "greenpeace",
        "pesquisa mostra", "pesquisa aponta",
    ],
    "financeiro": [
        "custo", "preco", "imposto", "tribut", "incentiv", "credito", "investiment", "lucro",
        "taxa", "mercado", "receita", "economia", "prejuizo", "encarec", "barat",
    ],
}

NEGATIVOS = [
    "poluic", "poluid", "contamin", "lixo", "crise", "denunc", "multa", "proib", "risco", "dano",
    "ameac", "queda", "perda", "problema", "critic", "polemic", "falha", "irregular", "escandalo",
    "protesto", "sufoc", "morre", "tragedia", "grave", "preocup", "alerta", "acusa", "infrac",
    "descumpr", "prejuizo", "toxic", "desperdic", "devasta", "invad",
]
POSITIVOS = [
    "sustentav", "reduz", "reducao de", "inova", "avanc", "parceria", "compromiss", "melhor",
    "economia circular", "biodegrad", "compostav", "retornav", "premi", "lanca", "amplia",
    "cresce", "sucesso", "meta atingida", "reciclav", "reutiliz", "iniciativa", "adota", "apoia",
    "elogi", "referencia", "exemplo de",
]


def classificar_noticia(titulo):
    """Tema principal e sentimento de um título de notícia."""
    texto = normalizar(titulo)
    pontos = {tema: _acertos(texto, termos) for tema, termos in TEMAS.items()}
    tema, termos_tema = max(pontos.items(), key=lambda kv: len(kv[1]))
    if not termos_tema:
        tema = "outros"

    neg = _acertos(texto, NEGATIVOS)
    pos = _acertos(texto, POSITIVOS)
    saldo = len(pos) - len(neg)
    sentimento = "negativo" if saldo < 0 else "positivo" if saldo > 0 else "neutro"

    return {
        "tema": tema,
        "sentimento": sentimento,
        "termos": termos_tema[:4] + (neg if sentimento == "negativo" else pos)[:3],
    }


LIMIAR_SIMILARIDADE = 0.5


def _palavras(titulo):
    """Palavras com 4+ letras do título (sem acentos), para comparar manchetes."""
    return {p for p in normalizar(titulo).split() if len(p) >= 4}


def agrupar_similares(noticias):
    """Junta manchetes quase iguais (mesma história publicada por vários veículos).

    Compara os conjuntos de palavras pelo índice de Jaccard (interseção ÷ união); a partir de
    ``LIMIAR_SIMILARIDADE`` conta como a mesma notícia. Fica a primeira da lista (a mais recente) e
    recebe ``similares`` (quantas foram agrupadas nela) e ``outros_veiculos``. Assim uma história
    muito repetida não distorce o percentual de notícias negativas.
    """
    grupos = []  # [(palavras, noticia_resultante)]
    for n in noticias:
        palavras = _palavras(n.get("titulo"))
        for palavras_g, destino in grupos:
            uniao = palavras | palavras_g
            if uniao and len(palavras & palavras_g) / len(uniao) >= LIMIAR_SIMILARIDADE:
                destino["similares"] += 1
                if n.get("dominio") and n["dominio"] != destino["dominio"] and n["dominio"] not in destino["outros_veiculos"]:
                    destino["outros_veiculos"].append(n["dominio"])
                break
        else:
            nova = {**n, "similares": 0, "outros_veiculos": []}
            grupos.append((palavras, nova))
    return [destino for _, destino in grupos]


def enriquecer_reputacao(dados):
    """Acrescenta tema e sentimento às notícias e resume (sem alterar o original)."""
    if not dados:
        return dados
    resultado = dict(dados)
    originais = dados.get("noticias") or []
    unicas = agrupar_similares(originais)
    resultado["total_coletadas"] = len(originais)
    noticias = []
    for n in unicas:
        c = classificar_noticia(n.get("titulo"))
        noticias.append({**n, "tema": c["tema"], "sentimento": c["sentimento"], "termos": c["termos"]})
    resultado["noticias"] = noticias

    por_tema = {}
    por_sentimento = {"negativo": 0, "neutro": 0, "positivo": 0}
    for n in noticias:
        por_tema[n["tema"]] = por_tema.get(n["tema"], 0) + 1
        por_sentimento[n["sentimento"]] += 1
    resultado["por_tema"] = por_tema
    resultado["por_sentimento"] = por_sentimento

    # "% de menções negativas": parcela dos títulos classificados como negativos.
    # Com poucas notícias, usa o proxy baseado no tom médio da série (se existir).
    resultado["pct_tom_negativo"] = dados.get("pct_negativo")
    if len(noticias) >= 5:
        resultado["pct_negativo"] = round(por_sentimento["negativo"] / len(noticias) * 100, 1)
        resultado["criterio_negativo"] = "titulos"
    else:
        resultado["criterio_negativo"] = "tom" if dados.get("pct_negativo") is not None else None
    return resultado


# ------------------------------------------------------------- projetos de lei

# (termo, peso). Soma limitada a PESO_MAXIMO; relevância = soma / PESO_MAXIMO.
TERMOS_RELEVANTES = [
    ("embalag", 3.0), ("plastic", 3.0), ("sacola", 3.0), ("logistica reversa", 3.0),
    ("residuos solidos", 2.5), ("politica nacional de residuos", 2.0), ("pnrs", 2.0),
    ("reciclag", 2.0), ("reciclav", 2.0), ("coleta seletiva", 2.0), ("economia circular", 2.0),
    ("residuo", 1.5), ("aterro", 1.5), ("catador", 1.5), ("descart", 1.0), ("lixo", 1.0),
    ("rotulagem", 0.5), ("consumidor", 0.5), ("varejo", 1.0), ("supermercad", 1.0),
]
# Termos que indicam, na prática, outro assunto (ex.: "curso de reciclagem" de vigilantes).
TERMOS_PENALIZADOS = [
    ("vigilan", 2.0), ("condutor", 2.0), ("portaria", 2.0), ("profissional", 1.0),
    ("tabac", 3.0), ("fumigen", 3.0),  # advertências em maços de cigarro: "embalagem", mas outro assunto
    # Projetos sobre aterros, áreas contaminadas ou fauna citam a PNRS, mas não tratam de embalagens no varejo.
    ("brownfield", 3.0), ("areas orfas", 3.0), ("fauna", 3.0), ("preservacao permanente", 3.0),
    ("aterros sanitarios", 1.5),
]
PESO_MAXIMO = 6.0


def classificar_projeto(ementa):
    """Relevância (0 a 100), nível e tema de uma ementa."""
    texto = normalizar(ementa)
    pontos, achados = 0.0, []
    for termo, peso in TERMOS_RELEVANTES:
        if (" " + termo) in texto:
            pontos += peso
            achados.append(termo)
    for termo, peso in TERMOS_PENALIZADOS:
        if (" " + termo) in texto:
            pontos -= peso
    relevancia = max(0.0, min(1.0, pontos / PESO_MAXIMO))
    nivel = "alta" if relevancia >= 0.6 else "media" if relevancia >= 0.3 else "baixa"

    tema = "regulatório"
    if any(t in texto for t in (" imposto", " tribut", " incentiv", " credito", " aliquota")):
        tema = "financeiro"
    elif any(t in texto for t in (" coleta", " residuo", " lixo", " aterro", " reciclag")):
        tema = "operacional"
    return {"relevancia": round(relevancia * 100), "nivel": nivel, "tema": tema, "termos": achados[:4]}


def peso_de_prazo(ano, ano_atual):
    """Peso pela atualidade (aproxima o 'prazo' do Quadro 3): quanto mais novo, mais provável estar ativo."""
    if ano is None:
        return 0.4
    idade = ano_atual - ano
    return 1.0 if idade <= 1 else 0.7 if idade == 2 else 0.4


def enriquecer_normas(dados):
    """Acrescenta relevância/tema aos projetos e calcula a exposição regulatória ponderada.

    exposição ponderada = soma(relevância x peso de atualidade). A relevância faz o
    papel de "parcela do portfólio afetada" do Quadro 3; a atualidade, do "prazo".
    """
    if not dados:
        return dados
    resultado = dict(dados)
    ano_atual = timezone.now().year

    projetos = dados.get("projetos")
    parcial = projetos is None
    if parcial:  # arquivo de segurança antigo, sem a lista completa
        projetos = [
            {"id": p["id"], "identificacao": p["identificacao"], "ementa": p["ementa"],
             "ano": _ano_de(p["identificacao"]), "link": p["link"]}
            for p in dados.get("recentes") or []
        ]

    enriquecidos = []
    for p in projetos:
        c = classificar_projeto(p.get("ementa"))
        enriquecidos.append({**p, **c, "peso_prazo": peso_de_prazo(p.get("ano"), ano_atual)})

    ponderada = sum(p["relevancia"] / 100 * p["peso_prazo"] for p in enriquecidos)
    por_nivel = {"alta": 0, "media": 0, "baixa": 0}
    por_tema = {}
    for p in enriquecidos:
        por_nivel[p["nivel"]] += 1
        por_tema[p["tema"]] = por_tema.get(p["tema"], 0) + 1

    por_id = {p["id"]: p for p in enriquecidos}
    resultado["projetos"] = enriquecidos
    resultado["recentes"] = [por_id.get(r["id"], r) for r in dados.get("recentes") or []]
    resultado["mais_relevantes"] = sorted(
        enriquecidos, key=lambda p: (p["relevancia"], p["id"]), reverse=True
    )[:10]
    resultado["por_nivel"] = por_nivel
    resultado["por_tema"] = por_tema
    resultado["exposicao_ponderada"] = round(ponderada, 1)
    resultado["projetos_relevantes"] = por_nivel["alta"] + por_nivel["media"]
    resultado["parcial"] = parcial
    return resultado


def _ano_de(identificacao):
    m = re.search(r"/(\d{4})\s*$", identificacao or "")
    return int(m.group(1)) if m else None
