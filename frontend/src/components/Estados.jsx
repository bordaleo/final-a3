import { dataHora } from "../formatar.js";
import { MENSAGEM_ERRO } from "../api.js";

export function Carregando({ texto = "Carregando..." }) {
  return (
    <div className="estado" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}

export function Erro({ onTentarNovamente, dica }) {
  return (
    <div className="estado estado-erro estado-erro-bloco" role="alert">
      <div className="estado-erro-linha">
        <strong>{MENSAGEM_ERRO}</strong>
        {onTentarNovamente && (
          <button type="button" className="botao" onClick={onTentarNovamente}>
            Tentar novamente
          </button>
        )}
      </div>
      {dica && <p className="estado-dica">{dica}</p>}
    </div>
  );
}

/** Mostra o estado de carregamento/erro ou, quando há dados, o conteúdo. */
export function Resultado({ api, textoCarregando, dicaErro, children }) {
  if (api.carregando) return <Carregando texto={textoCarregando} />;
  if (api.erro || !api.dados) return <Erro onTentarNovamente={api.recarregar} dica={dicaErro} />;
  return children(api.dados);
}

/** Origem do dado: "ao vivo" ou "cache de segurança" + horário da coleta. */
export function OrigemDado({ fonte, coletadoEm, nomeApi }) {
  const seguranca = fonte === "cache de segurança";
  const exemplo = fonte === "dados de exemplo";
  if (exemplo) {
    return (
      <p className="origem origem-exemplo" role="status">
        <strong>DADOS DE EXEMPLO.</strong> A API {nomeApi} não respondeu e não há coleta salva; os
        números e notícias abaixo são fictícios, só para demonstrar a tela. Eles não vêm da fonte real.
      </p>
    );
  }
  return (
    <p className={`origem ${seguranca ? "origem-seguranca" : ""}`}>
      <strong>Origem:</strong> {nomeApi} &middot; <strong>{fonte}</strong>
      {" "}&middot; coletado em {dataHora(coletadoEm)}
      {seguranca && (
        <span className="origem-nota">
          {" "}A API estava indisponível; exibindo a última coleta salva.
        </span>
      )}
    </p>
  );
}

/** Selo com a relevância (0 a 100) de um projeto de lei. */
export function SeloRelevancia({ nivel, valor }) {
  const rotulo = { alta: "Relevância alta", media: "Relevância média", baixa: "Relevância baixa" }[nivel];
  return (
    <span className={`selo-relevancia selo-relevancia-${nivel}`} title={`Pontuação de relevância: ${valor} de 100`}>
      {rotulo} · {valor}
    </span>
  );
}

export function AvisoSimulado({ texto }) {
  return (
    <p className="aviso">
      <strong>Dados simulados.</strong> {texto || "Os dados internos desta tela são fictícios, criados apenas para demonstração."}
    </p>
  );
}

export function StatusBadge({ status, rotulo }) {
  return <span className={`status status-${status}`}>{rotulo}</span>;
}
