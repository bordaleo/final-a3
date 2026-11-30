import { useApi } from "../api.js";
import Icone from "../components/Icone.jsx";
import { Resultado } from "../components/Estados.jsx";
import { csvIndicadores, csvRiscos, csvUnidades, baixarArquivo } from "../exportar.js";
import { dataCurta, dataHora, numero, ROTULO_NIVEL, ROTULO_TIPO } from "../formatar.js";

function formatarValor(ind) {
  if (ind.valor === null || ind.valor === undefined) return "sem dados";
  if (ind.unidade === "kg por R$ mil") return `${numero(ind.valor, 2)} kg/R$ mil`;
  if (ind.unidade === "projetos ponderados") return `${numero(ind.valor, 1)} pontos`;
  return `${numero(ind.valor, 1)}%`;
}

function nomeArquivo(base) {
  return `ecoradar-${base}-${new Date().toISOString().slice(0, 10)}.csv`;
}

function Barra({ d }) {
  const prazo = d.prazo_relatorio;
  return (
    <div className="relatorio-barra sem-impressao">
      <div className="relatorio-barra-textos">
        <strong>Relatório anual de gestão de resíduos plásticos</strong>
        <span>
          Gerado automaticamente a partir dos indicadores. Use &ldquo;Imprimir / salvar PDF&rdquo; e escolha
          &ldquo;Salvar como PDF&rdquo; no destino da impressora.
        </span>
      </div>
      <div className="relatorio-acoes">
        <button type="button" className="botao-pilula botao-primario" onClick={() => window.print()}>
          <Icone nome="imprimir" tamanho={16} />&nbsp;Imprimir / salvar PDF
        </button>
        <button type="button" className="botao-pilula botao-secundario"
          onClick={() => baixarArquivo(nomeArquivo("indicadores"), csvIndicadores(d.indicadores))}>
          <Icone nome="baixar" tamanho={16} />&nbsp;Indicadores (CSV)
        </button>
        <button type="button" className="botao-pilula botao-secundario"
          onClick={() => baixarArquivo(nomeArquivo("riscos"), csvRiscos(d.riscos))}>
          <Icone nome="baixar" tamanho={16} />&nbsp;Riscos (CSV)
        </button>
        <button type="button" className="botao-pilula botao-secundario"
          onClick={() => baixarArquivo(nomeArquivo("unidades"), csvUnidades(d.lojas))}>
          <Icone nome="baixar" tamanho={16} />&nbsp;Unidades (CSV)
        </button>
      </div>
      <span className="relatorio-prazo">
        <Icone nome="alerta" tamanho={16} />
        Prazo do relatório anual (Decreto nº 12.688/2025): <b>{dataCurta(prazo.data)}</b> &middot; faltam{" "}
        <b>{prazo.dias}</b> dias
      </span>
    </div>
  );
}

function Documento({ d }) {
  const normas = d.normas;
  const rep = d.reputacao;
  return (
    <article className="relatorio-folha">
      <header className="relatorio-cabecalho">
        <div>
          <p className="relatorio-marca">EcoRadar &middot; Inteligência socioambiental</p>
          <h2 className="relatorio-titulo">Relatório de resíduos plásticos e riscos socioambientais</h2>
          <p className="discreto">
            Rede de supermercados &middot; gerado em {dataHora(d.gerado_em)} &middot; {d.lojas.length} unidades
          </p>
        </div>
        <span className="relatorio-selo">Dados internos simulados</span>
      </header>

      <section>
        <h3>1. Resumo executivo</h3>
        {d.resumo_executivo.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>

      <section>
        <h3>2. Indicadores da rede</h3>
        <table className="tabela-relatorio">
          <thead>
            <tr>
              <th>Indicador</th>
              <th className="num">Valor</th>
              <th className="num">Meta</th>
              <th>Status</th>
              <th>Origem</th>
            </tr>
          </thead>
          <tbody>
            {d.indicadores.map((i) => (
              <tr key={i.id}>
                <td>
                  <strong>{i.nome}</strong>
                  <br />
                  <span className="discreto">{i.formula}</span>
                </td>
                <td className="num">{formatarValor(i)}</td>
                <td className="num">
                  {i.faixas.maior_melhor ? "≥" : "≤"} {numero(i.faixas.ok)}
                </td>
                <td>
                  <span className={`status status-${i.status}`}>{i.status_rotulo}</span>
                </td>
                <td>{i.origem.tipo === "interno" ? "Interno (simulado)" : `${i.origem.rotulo}${i.origem.fonte ? ` · ${i.origem.fonte}` : ""}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>3. Desempenho por unidade</h3>
        <table className="tabela-relatorio">
          <thead>
            <tr>
              <th>Unidade</th>
              <th className="num">Intensidade plástica (kg/R$ mil)</th>
              <th className="num">Reciclabilidade (%)</th>
              <th className="num">Desvio de aterro (%)</th>
              <th className="num">Conformidade (%)</th>
            </tr>
          </thead>
          <tbody>
            {d.lojas.map((l) => (
              <tr key={l.id}>
                <td><strong>{l.nome}</strong></td>
                {["intensidade_plastica", "reciclabilidade", "desvio_aterro", "conformidade"].map((k) => (
                  <td key={k} className="num">
                    <span className={`valor-pilula valor-pilula-${l.status[k]}`}>
                      {numero(l[k], k === "intensidade_plastica" ? 2 : 1)}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>4. Riscos priorizados e plano de ação</h3>
        <table className="tabela-relatorio">
          <thead>
            <tr>
              <th>Risco</th>
              <th>Tipo</th>
              <th className="num">Score</th>
              <th>Ação recomendada</th>
              <th>Responsável</th>
            </tr>
          </thead>
          <tbody>
            {d.riscos.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.titulo}</strong>
                  <br />
                  <span className="discreto">{r.detalhe}</span>
                </td>
                <td>{ROTULO_TIPO[r.tipo]}</td>
                <td className="num">
                  <span className={`tag tag-nivel-${r.nivel}`}>
                    {r.score} · {ROTULO_NIVEL[r.nivel]}
                  </span>
                </td>
                <td>{r.acao}</td>
                <td>{r.responsavel}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="discreto">
          Score = probabilidade &times; impacto (1 a 3 cada). Alto: 6 ou mais; médio: 3 a 5; baixo: abaixo de 3.
          Riscos gerados por regras a partir dos indicadores.
        </p>
      </section>

      <section>
        <h3>5. Contexto externo</h3>
        {normas ? (
          <div className="relatorio-bloco">
            <h4>Normas em discussão (Câmara dos Deputados &middot; {normas.fonte})</h4>
            <p>
              {normas.total} projetos de lei encontrados; {normas.projetos_relevantes} de relevância alta ou
              média. Exposição regulatória ponderada: {numero(normas.exposicao_ponderada, 1)} pontos.
            </p>
            <ul>
              {normas.mais_relevantes.map((p) => (
                <li key={p.id}>
                  <strong>{p.identificacao}</strong> (relevância {p.relevancia}): {p.ementa}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="discreto">Dados da Câmara dos Deputados indisponíveis no momento da geração.</p>
        )}
        {rep ? (
          <div className="relatorio-bloco">
            <h4>Reputação na imprensa (GDELT &middot; {rep.fonte})</h4>
            <p>
              {rep.pct_negativo === null || rep.pct_negativo === undefined
                ? "Sem percentual de notícias negativas disponível."
                : `${numero(rep.pct_negativo, 1)}% das notícias analisadas são negativas`}
              {rep.tom_medio !== null && rep.tom_medio !== undefined && `; tom médio ${numero(rep.tom_medio, 2)}`}.
              {rep.fonte === "dados de exemplo" && " ATENÇÃO: estes são dados de exemplo, não vêm da GDELT."}
            </p>
          </div>
        ) : (
          <p className="discreto">Dados de reputação (GDELT) indisponíveis no momento da geração.</p>
        )}
      </section>

      <footer className="relatorio-rodape">
        Fontes: dados internos simulados; API de Dados Abertos da Câmara dos Deputados; GDELT Project. Metodologia
        e limitações na página &ldquo;Metodologia&rdquo; do EcoRadar. Trabalho acadêmico (A3), não é documento oficial.
      </footer>
    </article>
  );
}

export default function Relatorio() {
  const api = useApi("/api/relatorio");
  return (
    <Resultado api={api} textoCarregando="Montando o relatório...">
      {(d) => (
        <>
          <Barra d={d} />
          <Documento d={d} />
        </>
      )}
    </Resultado>
  );
}
