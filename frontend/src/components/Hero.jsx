import { useApi } from "../api.js";
import { numero } from "../formatar.js";
import Icone from "./Icone.jsx";

function Garrafa() {
  return (
    <svg className="garrafa" viewBox="0 0 120 220" aria-hidden="true">
      <rect x="44" y="4" width="32" height="16" rx="5" fill="#ffffff" />
      <rect x="48" y="20" width="24" height="10" fill="#e6f6ec" />
      <path
        d="M48 30h24c0 18 30 26 30 56v104a20 20 0 0 1-20 20H38a20 20 0 0 1-20-20V86c0-30 30-38 30-56Z"
        fill="#ffffff"
      />
      <path d="M18 112h84v52H18z" fill="#d9f2e2" />
      <g transform="translate(60 138)" fill="none" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-14 6a14 14 0 0 1 4-18l6 4" />
        <path d="M-12 -18 -4 -8" />
        <path d="M14 -6a14 14 0 0 1-4 18l-6-4" />
        <path d="M12 18 4 8" />
      </g>
      <path d="M30 70c0 0 4-18 14-28" stroke="#d9f2e2" strokeWidth="6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Selo() {
  return (
    <div className="selo" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="selo-texto">
        <defs>
          <path id="selo-curva" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
        </defs>
        <text fontSize="10.5" fontWeight="600" letterSpacing="2.6" fill="#bfeacf">
          <textPath href="#selo-curva">ECORADAR · MONITORAMENTO · SOCIOAMBIENTAL ·</textPath>
        </text>
      </svg>
      <span className="selo-miolo">
        <Icone nome="folha" tamanho={22} />
      </span>
    </div>
  );
}

function Ficha({ icone, rotulo, valor, className }) {
  return (
    <div className={`ficha ${className}`}>
      <span className="ficha-icone">
        <Icone nome={icone} tamanho={14} />
      </span>
      <span className="ficha-texto">
        <span className="ficha-rotulo">{rotulo}</span>
        {valor && <span className="ficha-valor">{valor}</span>}
      </span>
    </div>
  );
}

export default function Hero() {
  const api = useApi("/api/indicadores");
  const valor = (id) => {
    const ind = api.dados?.indicadores?.find((i) => i.id === id);
    return ind && ind.valor !== null ? `${numero(ind.valor, 1)}%` : null;
  };

  function irParaPainel() {
    document.getElementById("painel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <section className="hero">
      <span className="hero-marca-dagua" aria-hidden="true">sustentável</span>

      <div className="hero-int">
        <div className="hero-texto">
          <p className="hero-etiqueta">
            <Icone nome="folha" tamanho={14} /> Varejo supermercadista
          </p>
          <h1>
            Menos plástico,
            <br />
            mais <em>inteligência</em>
            <br />
            <em>no varejo.</em>
          </h1>
          <p className="hero-subtitulo">
            Monitore resíduos plásticos, riscos, normas e reputação em um só painel.
          </p>

          <div className="hero-acoes">
            <button type="button" className="botao-pilula botao-primario" onClick={irParaPainel}>
              Ver indicadores
            </button>
            <a className="botao-pilula botao-secundario" href="#riscos">
              Conheça os riscos
            </a>
          </div>

          <div className="hero-atalhos" aria-label="Atalhos">
            <a href="#riscos" title="Riscos" aria-label="Riscos" className="atalho">
              <Icone nome="escudo" tamanho={14} />
            </a>
            <a href="#normas" title="Normas (API Câmara)" aria-label="Normas (API Câmara)" className="atalho">
              <Icone nome="predio" tamanho={14} />
            </a>
            <a href="#reputacao" title="Reputação (API GDELT)" aria-label="Reputação (API GDELT)" className="atalho">
              <Icone nome="jornal" tamanho={14} />
            </a>
          </div>

          <svg className="faisca" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 0c.8 6.6 5.4 11.2 12 12-6.6.8-11.2 5.4-12 12-.8-6.6-5.4-11.2-12-12C6.6 11.2 11.2 6.6 12 0Z" fill="currentColor" />
          </svg>
        </div>

        <div className="visual" aria-hidden="true">
          <div className="visual-pontos" />
          <div className="visual-anel visual-anel-1" />
          <div className="visual-anel visual-anel-2" />
          <div className="visual-circulo">
            <svg className="radar" viewBox="0 0 200 200">
              <g fill="none" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1">
                <circle cx="100" cy="100" r="92" />
                <circle cx="100" cy="100" r="68" />
                <circle cx="100" cy="100" r="44" />
                <circle cx="100" cy="100" r="20" />
                <path d="M100 8v184M8 100h184" />
              </g>
            </svg>
            <div className="varredura" />
            <span className="ponto ponto-1" />
            <span className="ponto ponto-2" />
            <span className="ponto ponto-3" />
            <Garrafa />
          </div>

          <Selo />
          <Ficha className="ficha-1" icone="reciclar" rotulo="Desvio de aterro" valor={valor("desvio_aterro")} />
          <Ficha className="ficha-2" icone="atividade" rotulo="Conformidade" valor={valor("conformidade")} />
          <Ficha className="ficha-3" icone="grafico" rotulo="Reciclabilidade" valor={valor("reciclabilidade")} />

          <svg className="onda" viewBox="0 0 260 60">
            <path
              d="M0 34h60l10-22 14 40 12-34 10 16h154"
              fill="none"
              stroke="#16a34a"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
