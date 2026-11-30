import { useEffect, useState } from "react";
import Hero from "./components/Hero.jsx";
import Icone from "./components/Icone.jsx";
import VisaoGeral from "./telas/VisaoGeral.jsx";
import Riscos from "./telas/Riscos.jsx";
import Normas from "./telas/Normas.jsx";
import Reputacao from "./telas/Reputacao.jsx";
import Relatorio from "./telas/Relatorio.jsx";
import Metodologia from "./telas/Metodologia.jsx";

const TELAS = [
  {
    id: "visao-geral",
    rotulo: "Visão geral",
    nome: "Visão geral",
    icone: "painel",
    titulo: "Visão geral",
    Componente: VisaoGeral,
  },
  {
    id: "riscos",
    rotulo: "Riscos",
    nome: "Riscos",
    icone: "escudo",
    titulo: "Matriz de riscos",
    subtitulo: "Probabilidade e impacto para priorizar as ações da rede.",
    Componente: Riscos,
  },
  {
    id: "normas",
    rotulo: "Normas",
    nome: "Normas",
    icone: "predio",
    titulo: "Normas e projetos de lei",
    subtitulo: "Projetos em discussão na Câmara dos Deputados que afetam embalagens e resíduos.",
    Componente: Normas,
  },
  {
    id: "reputacao",
    rotulo: "Reputação (API GDELT)",
    nome: "Reputação",
    fonte: "API GDELT",
    icone: "jornal",
    titulo: "Reputação na imprensa",
    subtitulo: "Tom e volume das notícias sobre plástico no varejo ao longo do último mês.",
    Componente: Reputacao,
  },
  {
    id: "relatorio",
    rotulo: "Relatório",
    nome: "Relatório",
    icone: "documento",
    titulo: "Relatório anual",
    subtitulo: "Resumo executivo, indicadores e plano de ação gerados automaticamente. Exporte em PDF ou CSV.",
    Componente: Relatorio,
  },
  {
    id: "metodologia",
    rotulo: "Metodologia",
    nome: "Metodologia",
    icone: "engrenagem",
    titulo: "Metodologia e arquitetura",
    subtitulo: "Como os dados são coletados, classificados e transformados em indicadores, riscos e relatório.",
    Componente: Metodologia,
  },
];

/** Marca do logo: radar estilizado dentro de um quadrado arredondado verde. */
function MarcaLogo() {
  return (
    <span className="logo-marca" aria-hidden="true">
      <svg viewBox="0 0 40 40" width="40" height="40">
        <defs>
          <linearGradient id="logo-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3fd47f" />
            <stop offset="1" stopColor="#0f7a3b" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill="url(#logo-grad)" />
        <g fill="none" stroke="#fff" strokeWidth="1.6" strokeOpacity="0.55">
          <circle cx="20" cy="21" r="12" />
          <circle cx="20" cy="21" r="7" />
        </g>
        <path d="M20 21 31 14.5A12.8 12.8 0 0 1 32.6 21Z" fill="#fff" fillOpacity="0.35" />
        <path d="M20 21 31 14.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <circle cx="20" cy="21" r="2.4" fill="#fff" />
        <circle cx="13.5" cy="15" r="1.7" fill="#d7f7e3" />
      </svg>
    </span>
  );
}

function telaDoHash() {
  const id = window.location.hash.replace("#", "");
  return TELAS.some((t) => t.id === id) ? id : TELAS[0].id;
}

export default function App() {
  const [telaId, setTelaId] = useState(telaDoHash);
  const [menuAberto, setMenuAberto] = useState(false);
  const [rolou, setRolou] = useState(false);

  useEffect(() => {
    const aoRolar = () => setRolou(window.scrollY > 8);
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  useEffect(() => {
    const aoMudar = () => {
      setTelaId(telaDoHash());
      setMenuAberto(false);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", aoMudar);
    return () => window.removeEventListener("hashchange", aoMudar);
  }, []);

  const tela = TELAS.find((t) => t.id === telaId);
  const { Componente } = tela;

  useEffect(() => {
    document.title = `${tela.titulo} - EcoRadar`;
  }, [tela]);

  return (
    <div className="app">
      <header className={`topo sem-impressao ${rolou ? "topo-rolou" : ""}`}>
        <div className="topo-int">
          <a className="logo" href="#visao-geral" aria-label="EcoRadar - Inteligência socioambiental - início">
            <MarcaLogo />
            <span className="logo-textos">
              <span className="logo-nome">
                Eco<b>Radar</b>
              </span>
              <span className="logo-sub">Inteligência socioambiental</span>
            </span>
          </a>

          <button
            type="button"
            className="topo-menu-botao"
            aria-expanded={menuAberto}
            aria-controls="menu-principal"
            aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
            onClick={() => setMenuAberto(!menuAberto)}
          >
            <Icone nome={menuAberto ? "fechar" : "menu"} tamanho={20} />
          </button>

          <nav id="menu-principal" className={`menu ${menuAberto ? "menu-aberto" : ""}`} aria-label="Menu principal">
            {TELAS.map((t) => (
              <a
                key={t.id}
                href={`#${t.id}`}
                className={t.id === telaId ? "ativo" : ""}
                aria-current={t.id === telaId ? "page" : undefined}
                aria-label={t.rotulo}
              >
                <Icone nome={t.icone} tamanho={16} />
                <span className="menu-nome">{t.nome}</span>
                {t.fonte && <span className="menu-fonte">{t.fonte}</span>}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main>
        {tela.id === "visao-geral" ? (
          <Hero />
        ) : (
          <section className="cabecalho-pagina sem-impressao">
            <div className="cabecalho-pagina-int">
              <p className="hero-etiqueta">
                <Icone nome="folha" tamanho={14} /> EcoRadar
              </p>
              <h1>{tela.titulo}</h1>
              <p className="cabecalho-pagina-sub">{tela.subtitulo}</p>
            </div>
          </section>
        )}

        <div className="conteudo">
          <Componente key={tela.id} />
        </div>
      </main>

      <footer className="rodape sem-impressao">
        <div className="rodape-int">
          <span>
            <strong>EcoRadar</strong> &middot; Trabalho A3 &middot; Inovação, Sustentabilidade e Competitividade Empresarial
          </span>
          <span>Dados internos simulados. Normas: Câmara dos Deputados. Reputação: GDELT.</span>
        </div>
      </footer>

      <button
        type="button"
        className="topo-voltar sem-impressao"
        aria-label="Voltar ao topo"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        <Icone nome="setaCima" tamanho={20} />
      </button>
    </div>
  );
}
