import { useState } from "react";
import { useApi } from "../api.js";
import Icone, { ICONE_INDICADOR, ICONE_TIPO } from "../components/Icone.jsx";
import Evolucao from "../components/Evolucao.jsx";
import { BlocosAcao, Tag } from "../components/RiscoPecas.jsx";
import { AvisoSimulado, Resultado } from "../components/Estados.jsx";
import { dataHora, numero, ROTULO_NIVEL, ROTULO_TIPO } from "../formatar.js";

/* ------------------------------ Indicadores ------------------------------ */

function Valor({ ind }) {
  if (ind.valor === null || ind.valor === undefined) return <span className="valor-grande valor-vazio">-</span>;
  let texto;
  let unidade;
  if (ind.unidade === "projetos ponderados") {
    texto = numero(ind.valor, 1);
    unidade = "pontos";
  } else if (ind.unidade === "kg por R$ mil") {
    texto = numero(ind.valor, 2);
    unidade = "kg / R$ mil";
  } else {
    texto = numero(ind.valor, 1);
    unidade = ind.id === "risco_reputacional" ? "% negativo" : "%";
  }
  return (
    <span className="valor-grande">
      {texto} <small>{unidade}</small>
    </span>
  );
}

/** Medidor com as três faixas (crítico, atenção, ok) e um marcador no valor atual. */
function Medidor({ ind }) {
  const { ok, atencao, maior_melhor: maiorMelhor, maximo } = ind.faixas;
  const pct = (v) => Math.max(0, Math.min(100, (v / maximo) * 100));
  const faixas = maiorMelhor
    ? [["critico", pct(atencao)], ["atencao", pct(ok) - pct(atencao)], ["ok", 100 - pct(ok)]]
    : [["ok", pct(ok)], ["atencao", pct(atencao) - pct(ok)], ["critico", 100 - pct(atencao)]];
  const unidadeMeta = ind.unidade === "projetos ponderados" ? " pontos" : ind.unidade === "kg por R$ mil" ? " kg/R$ mil" : "%";
  const meta = `Meta: ${maiorMelhor ? "≥" : "≤"} ${numero(ok)}${unidadeMeta}`;

  return (
    <div className="medidor">
      <div className="medidor-barra" role="img" aria-label={`${ind.nome}: ${ind.status_rotulo}. ${meta}`}>
        {faixas.map(([tipo, largura]) => (
          <span key={tipo} className={`medidor-faixa medidor-${tipo}`} style={{ width: `${largura}%` }} />
        ))}
        {ind.valor !== null && ind.valor !== undefined && (
          <span className={`medidor-marca medidor-marca-${ind.status}`} style={{ left: `${pct(ind.valor)}%` }} />
        )}
      </div>
      <span className="medidor-meta">{meta}</span>
    </div>
  );
}

function StatusPilula({ status, rotulo }) {
  return (
    <span className={`status status-${status}`}>
      <span className="status-ponto" />
      {rotulo}
    </span>
  );
}

function Origem({ origem, pendente }) {
  if (origem.tipo === "interno") {
    return (
      <div className="origem-celula">
        <span className="chip chip-neutro">Simulado</span>
        <span className="discreto">Dado interno</span>
      </div>
    );
  }
  if (!origem.fonte) {
    return (
      <div className="origem-celula">
        <span className="chip chip-neutro">{pendente ? "Coletando..." : "Sem dados"}</span>
        <span className="discreto">{origem.rotulo}</span>
      </div>
    );
  }
  const seguranca = origem.fonte === "cache de segurança";
  const exemplo = origem.fonte === "dados de exemplo";
  return (
    <div className="origem-celula">
      <span className={`chip ${exemplo ? "chip-exemplo" : seguranca ? "chip-atencao" : "chip-vivo"}`}>
        <span className="chip-ponto" />
        {origem.fonte}
        {pendente ? " · atualizando" : ""}
      </span>
      <span className="discreto">
        {origem.rotulo} · {dataHora(origem.coletado_em)}
      </span>
    </div>
  );
}

function ResumoStatus({ indicadores }) {
  const contar = (s) => indicadores.filter((i) => i.status === s).length;
  const itens = [
    ["critico", "Críticos", contar("critico")],
    ["atencao", "Em atenção", contar("atencao")],
    ["ok", "Dentro da meta", contar("ok")],
  ];
  return (
    <div className="resumo-status">
      {itens.map(([tipo, rotulo, n]) => (
        <div key={tipo} className={`resumo-status-item resumo-status-${tipo}`}>
          <strong>{n}</strong>
          <span>{rotulo}</span>
        </div>
      ))}
    </div>
  );
}

function TabelaIndicadores({ dados }) {
  return (
    <>
      <ResumoStatus indicadores={dados.indicadores} />
      <div className="tabela-rolavel">
        <table className="tabela tabela-indicadores">
          <thead>
            <tr>
              <th>Indicador</th>
              <th className="num">Valor</th>
              <th>Faixa de referência</th>
              <th>Status</th>
              <th>Origem do dado</th>
            </tr>
          </thead>
          <tbody>
            {dados.indicadores.map((ind) => (
              <tr key={ind.id}>
                <td>
                  <div className="ind-nome">
                    <span className={`ind-icone ind-icone-${ind.status}`}>
                      <Icone nome={ICONE_INDICADOR[ind.id]} tamanho={18} />
                    </span>
                    <span>
                      <strong>{ind.nome}</strong>
                      <span className="ind-formula">{ind.formula}</span>
                      {ind.complemento && <span className="ind-complemento">{ind.complemento}</span>}
                    </span>
                  </div>
                </td>
                <td className="num"><Valor ind={ind} /></td>
                <td><Medidor ind={ind} /></td>
                <td><StatusPilula status={ind.status} rotulo={ind.status_rotulo} /></td>
                <td><Origem origem={ind.origem} pendente={ind.pendente} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ------------------------------ Alertas ------------------------------ */

function Alerta({ risco, posicao, inicialAberto }) {
  const [aberto, setAberto] = useState(inicialAberto);
  const idPainel = `alerta-${risco.id}`;
  return (
    <li className={`alerta alerta-${risco.nivel} ${aberto ? "alerta-aberto" : ""}`}>
      <button
        type="button"
        className="alerta-cabecalho"
        aria-expanded={aberto}
        aria-controls={idPainel}
        onClick={() => setAberto(!aberto)}
      >
        <span className="alerta-posicao">{posicao}</span>
        <span className={`alerta-icone alerta-icone-${risco.nivel}`}>
          <Icone nome={ICONE_TIPO[risco.tipo]} tamanho={20} />
        </span>
        <span className="alerta-info">
          <span className="alerta-titulo">{risco.titulo}</span>
          <span className="alerta-tags">
            <Tag>{ROTULO_TIPO[risco.tipo]}</Tag>
            <Tag className={`tag-nivel-${risco.nivel}`}>
              Risco {ROTULO_NIVEL[risco.nivel].toLowerCase()} · score {risco.score}
            </Tag>
          </span>
        </span>
        <span className="alerta-seta">
          <Icone nome="seta" tamanho={18} />
        </span>
      </button>
      {aberto && (
        <div id={idPainel} className="alerta-corpo">
          <p>{risco.detalhe}</p>
          <p className="risco-regra">
            <Icone nome="engrenagem" tamanho={14} />
            <span>
              <b>Gerado por regra:</b> {risco.justificativa}. Score {risco.probabilidade} (probabilidade) &times;{" "}
              {risco.impacto} (impacto) = {risco.score}.
            </span>
          </p>
          <BlocosAcao acao={risco.acao} responsavel={risco.responsavel} />
        </div>
      )}
    </li>
  );
}

/* ------------------------------ Comparativo ------------------------------ */

function ComparativoUnidades({ lojas }) {
  const celula = (valor, status, casas = 1) => (
    <td className="num">
      <span className={`valor-pilula valor-pilula-${status}`}>{numero(valor, casas)}</span>
    </td>
  );
  return (
    <div className="tabela-rolavel">
      <table className="tabela">
        <thead>
          <tr>
            <th>Unidade</th>
            <th className="num">Intensidade plástica (kg/R$ mil)</th>
            <th className="num">Reciclabilidade (%)</th>
            <th className="num">Desvio de aterro (%)</th>
            <th className="num">Conformidade (%)</th>
            <th className="num">Menções negativas internas (%)</th>
          </tr>
        </thead>
        <tbody>
          {lojas.map((l) => (
            <tr key={l.id}>
              <td><strong>{l.nome}</strong></td>
              {celula(l.intensidade_plastica, l.status.intensidade_plastica, 2)}
              {celula(l.reciclabilidade, l.status.reciclabilidade)}
              {celula(l.desvio_aterro, l.status.desvio_aterro)}
              {celula(l.conformidade, l.status.conformidade)}
              <td className="num">{numero(l.mencoes_negativas_pct, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------ Tela ------------------------------ */

export default function VisaoGeral() {
  const [loja, setLoja] = useState("");
  const indicadores = useApi(`/api/indicadores${loja ? `?loja=${encodeURIComponent(loja)}` : ""}`, {
    repetirSe: (d) => d.pendente,
  });
  const riscos = useApi("/api/riscos");
  const lojas = useApi("/api/lojas");
  const historico = useApi("/api/historico");

  return (
    <>
      <AvisoSimulado texto="Os dados internos (unidades, resíduos, obrigações e menções internas) são fictícios. Exposição regulatória e risco reputacional vêm de APIs públicas e são classificados automaticamente. Os alertas abaixo são gerados por regras a partir dos indicadores." />

      <section id="painel">
        <div className="secao-cabecalho">
          <h2>Indicadores</h2>
          <label className="filtro">
            Unidade
            <select value={loja} onChange={(e) => setLoja(e.target.value)}>
              <option value="">Todas as unidades</option>
              {(lojas.dados?.lojas || []).map((l) => (
                <option key={l.id} value={l.id}>{l.nome}</option>
              ))}
            </select>
          </label>
        </div>
        <Resultado api={indicadores}>
          {(dados) => (
            <>
              <TabelaIndicadores dados={dados} />
              <p className="nota">
                Exposição regulatória e risco reputacional são indicadores da rede, vindos de APIs
                públicas, e não mudam com o filtro de unidade.
                {dados.pendente && " A coleta da GDELT está em andamento; esta tabela atualiza sozinha."}
              </p>
            </>
          )}
        </Resultado>
      </section>

      <section>
        <div className="secao-cabecalho">
          <h2>Evolução nos últimos 6 meses</h2>
          <span className="discreto">Rede inteira, indicadores internos.</span>
        </div>
        <Resultado api={historico}>{(dados) => <Evolucao dados={dados} />}</Resultado>
      </section>

      <section>
        <div className="secao-cabecalho">
          <h2>Principais alertas</h2>
          <span className="discreto">Os 3 riscos de maior score. Clique para ver a ação recomendada.</span>
        </div>
        <Resultado api={riscos}>
          {(dados) => (
            <ul className="lista-alertas">
              {dados.riscos.slice(0, 3).map((r, i) => (
                <Alerta key={r.id} risco={r} posicao={i + 1} inicialAberto={i === 0} />
              ))}
            </ul>
          )}
        </Resultado>
      </section>

      <section>
        <h2>Comparativo por unidade</h2>
        <Resultado api={lojas}>{(dados) => <ComparativoUnidades lojas={dados.lojas} />}</Resultado>
      </section>
    </>
  );
}
