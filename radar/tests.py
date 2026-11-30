"""Testes automatizados do EcoRadar. Rodam sem internet e sem banco de dados.

    python manage.py test
"""
import json
import tempfile
from datetime import date
from pathlib import Path
from unittest import mock

from django.core.cache import cache
from django.test import SimpleTestCase, override_settings
from django.utils import timezone

from . import fontes, regras
from . import indicadores as calc
from . import relatorio as rel
from .classificacao import (
    classificar_noticia,
    classificar_projeto,
    enriquecer_normas,
    enriquecer_reputacao,
    normalizar,
    peso_de_prazo,
)
from .dados import LOJAS
from .fontes import FonteDeDados, FonteIndisponivel


def _normas_falsas(ano_recente=None):
    """Resposta mínima da Câmara, com dois projetos (um atual e um antigo)."""
    ano = ano_recente or timezone.now().year
    return {
        "fonte": "ao vivo",
        "coletado_em": "2026-01-01T10:00:00-03:00",
        "total": 3,
        "projetos": [
            {"id": 1, "identificacao": f"PL 1/{ano}", "ano": ano, "link": "",
             "ementa": "Dispõe sobre embalagens plásticas e logística reversa."},
            {"id": 2, "identificacao": f"PL 2/{ano - 5}", "ano": ano - 5, "link": "",
             "ementa": "Dispõe sobre embalagens plásticas e logística reversa."},
            {"id": 3, "identificacao": f"PL 3/{ano}", "ano": ano, "link": "",
             "ementa": "Institui o Dia Nacional do Cacau."},
        ],
        "recentes": [],
    }


TITULOS_NEG = [
    "Multa por poluição com plástico no rio Tietê",
    "Denúncia aponta descarte irregular de lixo em atacarejo",
    "Protesto contra crise do lixo plástico nas praias",
]
TITULOS_POS = [
    "Rede amplia reciclagem sustentável de sacolas",
    "Parceria com cooperativas reduz resíduos nas lojas",
    "Mercado lança embalagem biodegradável inovadora",
]


def _reputacao_falsa(titulos):
    return {
        "fonte": "ao vivo",
        "coletado_em": "2026-01-01T10:00:00-03:00",
        "tom_medio": -1.2,
        "variacao_volume": 5.0,
        "pct_negativo": 20.0,
        "noticias": [{"titulo": t, "url": "", "dominio": "x", "data": ""} for t in titulos],
        "serie": [],
    }


# ---------------------------------------------------------------- classificação
class ClassificacaoTests(SimpleTestCase):
    def test_normalizar_remove_acentos_e_simbolos(self):
        self.assertEqual(normalizar("Resíduos, Sólidos!").strip(), "residuos solidos")

    def test_noticia_negativa_regulatoria(self):
        c = classificar_noticia("Governo aplica multa a supermercado por descumprir decreto sobre plástico")
        self.assertEqual(c["sentimento"], "negativo")
        self.assertEqual(c["tema"], "regulatório")

    def test_noticia_positiva_operacional(self):
        c = classificar_noticia("Rede de supermercados amplia coleta e reciclagem de sacolas em parceria com cooperativas")
        self.assertEqual(c["sentimento"], "positivo")
        self.assertEqual(c["tema"], "operacional")

    def test_noticia_sem_termos_e_neutra_e_outros(self):
        c = classificar_noticia("Time vence o campeonato")
        self.assertEqual((c["tema"], c["sentimento"]), ("outros", "neutro"))

    def test_projeto_relevante_x_irrelevante(self):
        alto = classificar_projeto("Dispõe sobre embalagens plásticas e logística reversa.")
        baixo = classificar_projeto("Institui o Dia Nacional do Cacau.")
        self.assertEqual(alto["nivel"], "alta")
        self.assertEqual(alto["relevancia"], 100)
        self.assertEqual(baixo["nivel"], "baixa")
        self.assertEqual(baixo["relevancia"], 0)

    def test_projeto_penaliza_assunto_diferente(self):
        # "reciclagem" de vigilantes não é o tema do varejo de plástico.
        c = classificar_projeto("Dispõe sobre o curso de reciclagem de vigilantes.")
        self.assertEqual(c["nivel"], "baixa")

    def test_advertencia_em_embalagem_de_cigarro_nao_e_alta(self):
        c = classificar_projeto("Torna obrigatória, nas embalagens de produtos fumígenos derivados do tabaco, advertência sanitária.")
        self.assertNotEqual(c["nivel"], "alta")

    def test_peso_de_prazo(self):
        self.assertEqual(peso_de_prazo(2026, 2026), 1.0)
        self.assertEqual(peso_de_prazo(2025, 2026), 1.0)
        self.assertEqual(peso_de_prazo(2024, 2026), 0.7)
        self.assertEqual(peso_de_prazo(2015, 2026), 0.4)
        self.assertEqual(peso_de_prazo(None, 2026), 0.4)

    def test_exposicao_ponderada_soma_relevancia_vezes_atualidade(self):
        e = enriquecer_normas(_normas_falsas())
        # projeto atual: 1,0 x 1,0 | projeto antigo: 1,0 x 0,4 | irrelevante: 0
        self.assertEqual(e["exposicao_ponderada"], 1.4)
        self.assertEqual(e["projetos_relevantes"], 2)
        self.assertEqual(e["por_nivel"], {"alta": 2, "media": 0, "baixa": 1})
        self.assertEqual(e["mais_relevantes"][0]["relevancia"], 100)

    def test_enriquecer_normas_com_arquivo_antigo_nao_quebra(self):
        antigo = {"fonte": "cache de segurança", "total": 1,
                  "recentes": [{"id": 9, "identificacao": "PL 9/2025", "ementa": "Embalagens plásticas.", "link": ""}]}
        e = enriquecer_normas(antigo)
        self.assertTrue(e["parcial"])
        self.assertIn("exposicao_ponderada", e)

    def test_enriquecer_nao_altera_original(self):
        original = _normas_falsas()
        enriquecer_normas(original)
        self.assertNotIn("relevancia", original["projetos"][0])

    def test_pct_negativo_vem_dos_titulos_quando_ha_noticias_suficientes(self):
        titulos = TITULOS_NEG[:2] + TITULOS_POS
        r = enriquecer_reputacao(_reputacao_falsa(titulos))
        self.assertEqual(r["criterio_negativo"], "titulos")
        self.assertEqual(r["pct_negativo"], 40.0)
        self.assertEqual(r["por_sentimento"]["negativo"], 2)
        self.assertEqual(r["pct_tom_negativo"], 20.0)

    def test_pct_negativo_usa_tom_com_poucas_noticias(self):
        r = enriquecer_reputacao(_reputacao_falsa(["Multa por poluição"]))
        self.assertEqual(r["criterio_negativo"], "tom")
        self.assertEqual(r["pct_negativo"], 20.0)

    def test_none_passa_direto(self):
        self.assertIsNone(enriquecer_normas(None))
        self.assertIsNone(enriquecer_reputacao(None))


# ------------------------------------------------------------------ indicadores
class IndicadoresTests(SimpleTestCase):
    def test_status_maior_e_melhor(self):
        self.assertEqual(calc.status_de("conformidade", 95), "ok")
        self.assertEqual(calc.status_de("conformidade", 90), "ok")
        self.assertEqual(calc.status_de("conformidade", 80), "atencao")
        self.assertEqual(calc.status_de("conformidade", 60), "critico")

    def test_status_menor_e_melhor(self):
        self.assertEqual(calc.status_de("intensidade_plastica", 5.0), "ok")
        self.assertEqual(calc.status_de("intensidade_plastica", 6.5), "atencao")
        self.assertEqual(calc.status_de("intensidade_plastica", 8.0), "critico")

    def test_status_sem_valor(self):
        self.assertEqual(calc.status_de("conformidade", None), "indisponivel")

    def test_nivel_de_risco(self):
        self.assertEqual([calc.nivel_de_risco(s) for s in (1, 2, 3, 5, 6, 9)],
                         ["baixo", "baixo", "medio", "medio", "alto", "alto"])

    def test_formulas_internas(self):
        loja = LOJAS[0]
        v = calc.indicadores_internos(loja)
        esperado = round(loja["obrigacoes_atendidas"] / loja["obrigacoes_total"] * 100, 2)
        self.assertEqual(v["conformidade"], esperado)

    def test_rede_e_a_soma_das_unidades(self):
        total = calc.somar_lojas(LOJAS)
        self.assertEqual(total["faturamento_mil"], sum(l["faturamento_mil"] for l in LOJAS))

    def test_montar_indicadores_traz_os_seis_indicadores(self):
        lista = calc.montar_indicadores(None, enriquecer_normas(_normas_falsas()), None, False)
        self.assertEqual(
            [i["id"] for i in lista],
            ["intensidade_plastica", "reciclabilidade", "desvio_aterro", "conformidade",
             "exposicao_regulatoria", "risco_reputacional"],
        )
        reputacional = lista[-1]
        self.assertEqual(reputacional["status"], "indisponivel")  # sem GDELT, não inventa valor


# ------------------------------------------------------------------- regras
class RegrasTests(SimpleTestCase):
    def setUp(self):
        self.normas = enriquecer_normas(_normas_falsas())
        titulos = TITULOS_NEG + TITULOS_POS[:2]
        self.rep = enriquecer_reputacao(_reputacao_falsa(titulos))
        self.ind = calc.montar_indicadores(None, self.normas, self.rep, False)
        self.riscos = regras.gerar_riscos(self.ind, self.normas, self.rep)

    def test_gera_um_risco_por_indicador_disponivel(self):
        self.assertEqual(len(self.riscos), len(regras.REGRAS))

    def test_score_e_probabilidade_vezes_impacto(self):
        for r in self.riscos:
            self.assertEqual(r["score"], r["probabilidade"] * r["impacto"])
            self.assertEqual(r["nivel"], calc.nivel_de_risco(r["score"]))
            self.assertIn(r["probabilidade"], (1, 2, 3))

    def test_ordenado_por_score_decrescente(self):
        scores = [r["score"] for r in self.riscos]
        self.assertEqual(scores, sorted(scores, reverse=True))

    def test_todo_risco_tem_evidencia_acao_e_origem(self):
        for r in self.riscos:
            self.assertTrue(r["detalhe"])
            self.assertTrue(r["acao"])
            self.assertTrue(r["justificativa"])
            self.assertEqual(r["gerado_por"], "regra")
            self.assertIn("valor", r["indicador"])

    def test_sem_dado_nao_gera_risco(self):
        ind = calc.montar_indicadores(None, self.normas, None, False)  # sem reputação
        riscos = regras.gerar_riscos(ind, self.normas, None)
        self.assertNotIn("risco_reputacional", [r["regra"] for r in riscos])

    def test_risco_com_dados_de_exemplo_avisa_na_evidencia(self):
        rep = {**self.rep, "fonte": "dados de exemplo"}
        riscos = regras.gerar_riscos(calc.montar_indicadores(None, self.normas, rep, False), self.normas, rep)
        reputacional = next(r for r in riscos if r["regra"] == "risco_reputacional")
        self.assertIn("dados de exemplo", reputacional["detalhe"])

    def test_probabilidade(self):
        self.assertEqual(regras._probabilidade("critico", ["ok", "ok"]), 3)
        self.assertEqual(regras._probabilidade("atencao", ["critico", "critico", "ok", "ok"]), 3)
        self.assertEqual(regras._probabilidade("atencao", ["critico", "ok", "ok", "ok"]), 2)
        self.assertEqual(regras._probabilidade("atencao", ["ok", "ok"]), 2)
        self.assertEqual(regras._probabilidade("ok", ["atencao", "ok"]), 1)
        self.assertEqual(regras._probabilidade("ok", []), 1)


# -------------------------------------------------------------------- relatório
class RelatorioTests(SimpleTestCase):
    def test_prazo_do_relatorio_antes_e_depois_de_30_de_julho(self):
        a = rel.prazo_relatorio(date(2026, 7, 1))
        self.assertEqual((a["data"], a["dias"]), ("2026-07-30", 29))
        b = rel.prazo_relatorio(date(2026, 8, 1))
        self.assertEqual(b["data"], "2027-07-30")

    def test_resumo_executivo_menciona_risco_prioritario(self):
        normas = enriquecer_normas(_normas_falsas())
        ind = calc.montar_indicadores(None, normas, None, False)
        riscos = regras.gerar_riscos(ind, normas, None)
        paragrafos = rel.resumo_executivo(ind, riscos, calc.dados_por_loja(), normas, None)
        self.assertGreaterEqual(len(paragrafos), 3)
        self.assertIn(riscos[0]["titulo"], " ".join(paragrafos))


# ----------------------------------------------------------- fonte de dados
class FonteDeDadosTests(SimpleTestCase):
    def setUp(self):
        cache.clear()
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        patcher = mock.patch.object(fontes, "PASTA_FALLBACK", Path(self._tmp.name))
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(cache.clear)

    def _fonte(self, coletor, exemplo=None):
        return FonteDeDados("teste", coletor, "teste.json", exemplo=exemplo)

    def test_sucesso_ao_vivo_grava_arquivo_e_usa_cache(self):
        coletor = mock.Mock(return_value={"valor": 1})
        fonte = self._fonte(coletor)
        self.assertEqual(fonte.obter()["fonte"], "ao vivo")
        fonte.obter()
        self.assertEqual(coletor.call_count, 1)  # segunda chamada veio do cache
        self.assertTrue((Path(self._tmp.name) / "teste.json").exists())

    def test_falha_usa_arquivo_de_seguranca(self):
        (Path(self._tmp.name) / "teste.json").write_text(
            json.dumps({"valor": 7, "coletado_em": "2026-01-01"}), encoding="utf-8")
        fonte = self._fonte(mock.Mock(side_effect=TimeoutError("lento")))
        dados = fonte.obter()
        self.assertEqual(dados["fonte"], "cache de segurança")
        self.assertEqual(dados["valor"], 7)

    def test_falha_sem_arquivo_levanta_excecao(self):
        fonte = self._fonte(mock.Mock(side_effect=TimeoutError("lento")))
        with self.assertRaises(FonteIndisponivel):
            fonte.obter()

    @override_settings(MODO_DEMO=False)
    def test_exemplo_nunca_aparece_com_modo_demo_desligado(self):
        fonte = self._fonte(mock.Mock(side_effect=TimeoutError()), exemplo=lambda: {"x": 1})
        with self.assertRaises(FonteIndisponivel):
            fonte.obter()

    @override_settings(MODO_DEMO=True)
    def test_modo_demo_rotula_como_dados_de_exemplo(self):
        fonte = self._fonte(mock.Mock(side_effect=TimeoutError()), exemplo=lambda: {"x": 1})
        self.assertEqual(fonte.obter()["fonte"], "dados de exemplo")

    def test_falha_registra_espera_crescente(self):
        fonte = self._fonte(mock.Mock(side_effect=TimeoutError()))
        for _ in range(2):
            cache.clear()
            with self.assertRaises(FonteIndisponivel):
                fonte.obter()
        self.assertEqual(fonte.status()["falhas_seguidas"], 2)
        self.assertGreater(fonte.status()["proxima_coleta_automatica_em_s"], 120)

    def test_status_sem_dados(self):
        st = self._fonte(mock.Mock()).status()
        self.assertEqual(st["estado"], "sem dados")
        self.assertFalse(st["arquivo_de_seguranca"])


# ---------------------------------------------------------------------- API
class ApiTests(SimpleTestCase):
    """Chama os endpoints reais, com as fontes externas substituídas por dados fixos."""

    def setUp(self):
        cache.clear()
        titulos = TITULOS_NEG[:2] + TITULOS_POS
        p1 = mock.patch("radar.analise.fonte_normas.obter", return_value=_normas_falsas())
        p2 = mock.patch("radar.analise.fonte_reputacao.obter_sem_bloquear",
                        return_value=(_reputacao_falsa(titulos), False))
        p3 = mock.patch("radar.views.fonte_normas.obter", return_value=_normas_falsas())
        p4 = mock.patch("radar.views.fonte_reputacao.obter_sem_bloquear", return_value=(_reputacao_falsa(titulos), False))
        for p in (p1, p2, p3, p4):
            p.start()
            self.addCleanup(p.stop)

    def get(self, url):
        resposta = self.client.get(url)
        self.assertEqual(resposta.status_code, 200, url)
        return resposta.json()

    def test_indicadores_rede_e_por_unidade(self):
        rede = self.get("/api/indicadores")
        self.assertEqual(len(rede["indicadores"]), 6)
        self.assertTrue(rede["simulado"])
        unidade = self.get(f"/api/indicadores?loja={LOJAS[0]['id']}")
        self.assertEqual(unidade["loja"]["id"], LOJAS[0]["id"])

    def test_unidade_inexistente_da_404(self):
        self.assertEqual(self.client.get("/api/indicadores?loja=nao-existe").status_code, 404)

    def test_barra_final_opcional(self):
        self.assertEqual(self.client.get("/api/lojas/").status_code, 200)

    def test_metodo_post_nao_permitido(self):
        self.assertEqual(self.client.post("/api/riscos").status_code, 405)

    def test_riscos_sao_gerados_por_regras(self):
        riscos = self.get("/api/riscos")["riscos"]
        self.assertGreaterEqual(len(riscos), 5)
        self.assertTrue(all(r["gerado_por"] == "regra" for r in riscos))

    def test_normas_traz_classificacao(self):
        dados = self.get("/api/normas")
        self.assertIn("exposicao_ponderada", dados)
        self.assertIn("relevancia", dados["projetos"][0])

    def test_reputacao_traz_classificacao(self):
        dados = self.get("/api/reputacao")
        self.assertIn("por_sentimento", dados)
        self.assertIn("sentimento", dados["noticias"][0])

    def test_relatorio_completo(self):
        dados = self.get("/api/relatorio")
        for chave in ("resumo_executivo", "prazo_relatorio", "indicadores", "lojas", "riscos", "normas", "reputacao"):
            self.assertIn(chave, dados)
        self.assertTrue(dados["resumo_executivo"])

    def test_status_das_fontes_nao_faz_requisicao_externa(self):
        dados = self.get("/api/status")
        self.assertEqual([f["nome"] for f in dados["fontes"]], ["normas", "reputacao"])

    def test_fonte_indisponivel_vira_erro_amigavel(self):
        with mock.patch("radar.views.fonte_normas.obter", side_effect=FonteIndisponivel()):
            resposta = self.client.get("/api/normas")
        self.assertEqual(resposta.status_code, 503)
        self.assertIn("erro", resposta.json())

    def test_relatorio_funciona_sem_nenhuma_fonte_externa(self):
        with mock.patch("radar.analise.fonte_normas.obter", side_effect=FonteIndisponivel()), \
             mock.patch("radar.analise.fonte_reputacao.obter_sem_bloquear", return_value=(None, False)):
            dados = self.get("/api/relatorio")
        self.assertIsNone(dados["normas"])
        self.assertIsNone(dados["reputacao"])
        self.assertTrue(dados["riscos"])  # as regras internas continuam funcionando


# ------------------------------------------------- plano B da reputação (Google Notícias)
from datetime import datetime  # noqa: E402

import requests  # noqa: E402

from . import gdelt, noticias_rss  # noqa: E402

RSS_XML = """<rss><channel>
<item><title>Rede amplia reciclagem de sacolas em supermercados - Jornal X</title>
<link>https://news.google.com/a</link><pubDate>Mon, 23 Nov 2026 10:00:00 GMT</pubDate>
<source url="https://www.jornalx.com.br">Jornal X</source></item>
<item><title>Artista plástico expõe obras - Jornal Y</title>
<link>https://news.google.com/b</link><pubDate>Mon, 23 Nov 2026 11:00:00 GMT</pubDate>
<source url="https://jornaly.com.br">Jornal Y</source></item>
</channel></rss>"""


class NoticiasRssTests(SimpleTestCase):
    def test_filtro_de_relevancia(self):
        self.assertTrue(noticias_rss._relevante("Supermercado proíbe sacolas plásticas"))
        self.assertFalse(noticias_rss._relevante("Artista plástico expõe obras"))

    def test_converte_item_removendo_veiculo_do_titulo(self):
        import xml.etree.ElementTree as ET
        item = ET.fromstring(RSS_XML).findall("./channel/item")[0]
        n = noticias_rss._converter(item)
        self.assertEqual(n["titulo"], "Rede amplia reciclagem de sacolas em supermercados")
        self.assertEqual(n["dominio"], "jornalx.com.br")
        self.assertTrue(n["data"].startswith("2026-11-23"))

    def test_serie_semanal_inclui_semanas_vazias(self):
        agora = datetime(2026, 11, 30)
        serie = noticias_rss._serie_semanal([datetime(2026, 11, 29)], agora)
        self.assertEqual(len(serie), noticias_rss.PERIODO_DIAS // 7)
        self.assertEqual(serie[-1]["volume"], 1)
        self.assertEqual(sum(p["volume"] for p in serie), 1)

    @mock.patch("radar.noticias_rss.time.sleep")
    def test_coletar_filtra_e_remove_duplicadas(self, _):
        import xml.etree.ElementTree as ET
        itens = ET.fromstring(RSS_XML).findall("./channel/item")
        with mock.patch.object(noticias_rss, "_buscar", return_value=itens):
            dados = noticias_rss.coletar()
        self.assertEqual(len(dados["noticias"]), 1)  # a do "artista plástico" foi filtrada
        self.assertEqual(dados["provedor"], "Google Notícias (RSS)")
        self.assertIsNone(dados["tom_medio"])

    @mock.patch("radar.noticias_rss.time.sleep")
    def test_coletar_falha_se_nada_responde(self, _):
        with mock.patch.object(noticias_rss, "_buscar", side_effect=requests.ConnectionError()):
            with self.assertRaises(noticias_rss.RespostaInvalida):
                noticias_rss.coletar()

    def test_gdelt_falhando_usa_google_noticias(self):
        gdelt._gdelt_pausada_ate = 0.0
        self.addCleanup(setattr, gdelt, "_gdelt_pausada_ate", 0.0)
        with mock.patch.object(gdelt, "_coletar_gdelt", side_effect=requests.HTTPError("429")), \
             mock.patch.object(noticias_rss, "coletar", return_value={"provedor": "Google Notícias (RSS)"}):
            self.assertEqual(gdelt.coletar()["provedor"], "Google Notícias (RSS)")
            # Segunda coleta: a GDELT está de molho e nem é tentada.
            with mock.patch.object(gdelt, "_coletar_gdelt") as tentativa:
                gdelt.coletar()
                tentativa.assert_not_called()

    def test_gdelt_ok_nao_chama_o_plano_b(self):
        gdelt._gdelt_pausada_ate = 0.0
        with mock.patch.object(gdelt, "_coletar_gdelt", return_value={"provedor": "GDELT"}), \
             mock.patch.object(noticias_rss, "coletar") as rss:
            self.assertEqual(gdelt.coletar()["provedor"], "GDELT")
            rss.assert_not_called()


# --------------------------------------------- agrupamento, histórico e variedade de riscos
from .classificacao import agrupar_similares  # noqa: E402


class AgrupamentoTests(SimpleTestCase):
    def test_junta_manchetes_da_mesma_historia(self):
        noticias = [
            {"titulo": "Projeto quer proibir cobrança por sacolas plásticas em Salvador", "dominio": "a.com"},
            {"titulo": "Salvador: projeto quer proibir a cobrança de sacolas plásticas", "dominio": "b.com"},
            {"titulo": "Rede amplia reciclagem de embalagens em Lages", "dominio": "c.com"},
        ]
        grupos = agrupar_similares(noticias)
        self.assertEqual(len(grupos), 2)
        self.assertEqual(grupos[0]["similares"], 1)
        self.assertEqual(grupos[0]["outros_veiculos"], ["b.com"])

    def test_nao_altera_a_lista_original(self):
        original = [{"titulo": "Multa por poluição", "dominio": "a.com"}]
        agrupar_similares(original)
        self.assertNotIn("similares", original[0])

    def test_repeticao_nao_distorce_o_percentual_negativo(self):
        negativa = "Projeto quer proibir cobrança por sacolas plásticas em Salvador"
        titulos = [negativa, negativa + " hoje", negativa + " agora"] + TITULOS_POS
        r = enriquecer_reputacao(_reputacao_falsa(titulos))
        self.assertEqual(r["total_coletadas"], 6)
        self.assertEqual(len(r["noticias"]), 4)  # as 3 repetidas viram 1


class HistoricoERiscosTests(SimpleTestCase):
    def test_historico_termina_no_valor_atual(self):
        meses = calc.historico_rede()
        atual = calc.indicadores_internos(calc.somar_lojas(LOJAS))
        self.assertEqual(len(meses), 6)
        for chave in calc.INDICADORES_HISTORICO:
            self.assertEqual(meses[-1][chave], atual[chave])

    def test_meses_em_ordem(self):
        meses = [m["mes"] for m in calc.historico_rede()]
        self.assertEqual(meses, sorted(meses))

    def test_historico_nao_acumula_estado_entre_chamadas(self):
        from .dados import HISTORICO_REDE
        calc.historico_rede()
        self.assertNotIn("status", HISTORICO_REDE[0])  # os dados originais não são alterados

    def test_dados_simulados_geram_riscos_de_niveis_diferentes(self):
        normas = enriquecer_normas(_normas_falsas())
        rep = enriquecer_reputacao(_reputacao_falsa(TITULOS_NEG[:1] + TITULOS_POS + TITULOS_POS[:1]))
        ind = calc.montar_indicadores(None, normas, rep, False)
        niveis = {r["nivel"] for r in regras.gerar_riscos(ind, normas, rep)}
        self.assertGreaterEqual(len(niveis), 2)
