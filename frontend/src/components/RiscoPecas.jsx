import Icone from "./Icone.jsx";

/** Dois blocos lado a lado: ação recomendada e responsável. */
export function BlocosAcao({ acao, responsavel }) {
  return (
    <div className="blocos-acao">
      <div className="bloco bloco-acao">
        <span className="bloco-titulo">
          <span className="bloco-icone"><Icone nome="conformidade" tamanho={14} /></span>
          Ação recomendada
        </span>
        <p>{acao}</p>
      </div>
      <div className="bloco bloco-responsavel">
        <span className="bloco-titulo">
          <span className="bloco-icone"><Icone nome="usuarios" tamanho={14} /></span>
          Responsável
        </span>
        <p>{responsavel}</p>
      </div>
    </div>
  );
}

export function Tag({ children, className = "" }) {
  return <span className={`tag ${className}`}>{children}</span>;
}
