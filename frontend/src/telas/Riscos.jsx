import { useState } from "react";
import { useApi } from "../api.js";
import Icone, { ICONE_TIPO } from "../components/Icone.jsx";
import { BlocosAcao, Tag } from "../components/RiscoPecas.jsx";
import { AvisoSimulado, Resultado } from "../components/Estados.jsx";
import { ROTULO_IMPACTO, ROTULO_NIVEL, ROTULO_PROB, ROTULO_TIPO } from "../formatar.js";

const NIVEL = (score) => (score >= 6 ? "alto" : score >= 3 ? "medio" : "baixo");
const TIPOS = ["regulatório", "operacional", "financeiro", "reputacional"];

/* ------------------------------ Matriz ------------------------------ */

function Matriz({ riscos, selecionada, onSelecionar }) {
  const impactos = [3, 2, 1];
  const probabilidades = [1, 2, 3];

  return (
    <div className="matriz-area">
      <div className="matriz-eixo-y">Impacto &rarr;</div>
      <div className="matriz" role="group" aria-label="Matriz de risco: probabilidade por impacto">
        {impactos.map((impacto) => (
          <div className="matriz-linha" key={impacto}>
            <div className="matriz-rotulo">{ROTULO_IMPACTO[impacto]}</div>
            {probabilidades.map((prob) => {
              const noCelula = riscos.filter((r) => r.probabilidade === prob && r.impacto === impacto);
              const score = prob * impacto;
              const ativa = selecionada && selecionada.prob === prob && selecionada.impacto === impacto;
              return (
                <button
                  type="button"
                  key={prob}
                  className={`celula celula-${NIVEL(score)} ${ativa ? "celula-ativa" : ""} ${noCelula.length ? "celula-cheia" : ""}`}
                  aria-pressed={ativa}
                  aria-label={`Probabilidade ${ROTULO_PROB[prob].toLowerCase()}, impacto ${ROTULO_IMPACTO[impacto].toLowerCase()}, score ${score}: ${noCelula.length} risco(s)`}
                  onClick={() => onSelecionar(ativa ? null : { prob, impacto })}
                >
                  <span className="celula-numero">{score}</span>
                  <span className="celula-marcas">
                    {noCelula.map((r) => (
                      <span className="marca-risco" key={r.id} title={r.titulo}>R{r.id}</span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
        <div className="matriz-linha matriz-rodape">
          <div className="matriz-rotulo" />
          {probabilidades.map((p) => (
            <div className="matriz-rotulo" key={p}>{ROTULO_PROB[p]}</div>
          ))}
        </div>
        <div className="matriz-eixo-x">Probabilidade &rarr;</div>
      </div>
    </div>
  );
}

function PainelResumo({ riscos }) {
  const contar = (n) => riscos.filter((r) => r.nivel === n).length;
  const itens = [
    ["alto", "Risco alto", "score 6 ou mais"],
    ["medio", "Risco médio", "score de 3 a 5"],
    ["baixo", "Risco baixo", "score abaixo de 3"],
  ];
  return (
    <div className="painel-resumo">
      {itens.map(([nivel, rotulo, regra]) => (
        <div key={nivel} className={`painel-resumo-item painel-resumo-${nivel}`}>
          <strong>{contar(nivel)}</strong>
          <span>
            <b>{rotulo}</b>
            <small>{regra}</small>
          </span>
        </div>
      ))}
      <p className="discreto painel-resumo-nota">Score = probabilidade &times; impacto (cada um de 1 a 3).</p>
    </div>
  );
}

/* ------------------------------ Lista ------------------------------ */

function CartaoRisco({ r }) {
  return (
    <li className={`risco risco-${r.nivel}`}>
      <div className="risco-topo">
        <span className={`risco-icone risco-icone-${r.nivel}`}>
          <Icone nome={ICONE_TIPO[r.tipo]} tamanho={22} />
        </span>
        <div className="risco-titulos">
          <div className="risco-linha">
            <span className="marca-risco">R{r.id}</span>
            <strong className="risco-titulo">{r.titulo}</strong>
          </div>
          <div className="alerta-tags">
            <Tag>{ROTULO_TIPO[r.tipo]}</Tag>
            <Tag>Probabilidade {ROTULO_PROB[r.probabilidade].toLowerCase()}</Tag>
            <Tag>Impacto {ROTULO_IMPACTO[r.impacto].toLowerCase()}</Tag>
          </div>
        </div>
        <div className={`risco-score risco-score-${r.nivel}`} aria-label={`Score ${r.score}, risco ${ROTULO_NIVEL[r.nivel].toLowerCase()}`}>
          <b>{r.score}</b>
          <span>{ROTULO_NIVEL[r.nivel]}</span>
        </div>
      </div>
      <p className="risco-detalhe">{r.detalhe}</p>
      <p className="risco-regra">
        <Icone nome="engrenagem" tamanho={14} />
        <span>
          <b>Gerado por regra</b> a partir do indicador <b>{r.indicador.nome}</b> ({r.indicador.status_rotulo.toLowerCase()}).{" "}
          {r.justificativa}. Probabilidade {r.probabilidade} &times; impacto {r.impacto} = score {r.score}.
        </span>
      </p>
      <BlocosAcao acao={r.acao} responsavel={r.responsavel} />
    </li>
  );
}

function ListaRiscos({ riscos }) {
  if (riscos.length === 0) {
    return <p className="vazio">Nenhum risco com esses filtros.</p>;
  }
  return (
    <ul className="lista-riscos">
      {riscos.map((r) => (
        <CartaoRisco key={r.id} r={r} />
      ))}
    </ul>
  );
}

/* ------------------------------ Tela ------------------------------ */

export default function Riscos() {
  const api = useApi("/api/riscos");
  const [selecionada, setSelecionada] = useState(null);
  const [tipo, setTipo] = useState("");

  return (
    <>
      <AvisoSimulado texto="Os riscos são calculados automaticamente por regras a partir dos indicadores (a base interna é fictícia). Se os dados mudarem, a matriz muda. As regras estão descritas na página Metodologia." />
      <Resultado api={api}>
        {(dados) => {
          const filtrados = dados.riscos.filter(
            (r) =>
              (!selecionada || (r.probabilidade === selecionada.prob && r.impacto === selecionada.impacto)) &&
              (!tipo || r.tipo === tipo)
          );
          const filtrosAtivos = Boolean(selecionada || tipo);
          return (
            <>
              <section>
                <div className="secao-cabecalho">
                  <h2>Matriz de risco</h2>
                  <span className="discreto">Clique em uma célula para filtrar a lista. Clique de novo para limpar.</span>
                </div>
                <div className="matriz-bloco">
                  <Matriz riscos={dados.riscos} selecionada={selecionada} onSelecionar={setSelecionada} />
                  <PainelResumo riscos={dados.riscos} />
                </div>
              </section>

              <section>
                <div className="secao-cabecalho">
                  <h2>
                    Lista de riscos
                    <span className="contador">
                      {filtrados.length}
                      {filtrosAtivos ? ` de ${dados.riscos.length}` : ""}
                    </span>
                  </h2>
                  {filtrosAtivos && (
                    <button
                      type="button"
                      className="botao"
                      onClick={() => {
                        setSelecionada(null);
                        setTipo("");
                      }}
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>

                <div className="filtros-tipo" role="group" aria-label="Filtrar por tipo de risco">
                  <button type="button" className={`filtro-chip ${tipo === "" ? "filtro-chip-ativo" : ""}`} aria-pressed={tipo === ""} onClick={() => setTipo("")}>
                    Todos
                  </button>
                  {TIPOS.map((t) => (
                    <button
                      type="button"
                      key={t}
                      className={`filtro-chip ${tipo === t ? "filtro-chip-ativo" : ""}`}
                      aria-pressed={tipo === t}
                      onClick={() => setTipo(tipo === t ? "" : t)}
                    >
                      <Icone nome={ICONE_TIPO[t]} tamanho={14} />
                      {ROTULO_TIPO[t]}
                    </button>
                  ))}
                </div>

                <ListaRiscos riscos={filtrados} />
              </section>
            </>
          );
        }}
      </Resultado>
    </>
  );
}
