import { useEffect, useState } from "react";
import Hero from "./components/Hero.jsx";
import Icone from "./components/Icone.jsx";
import MarcaLogo from "./components/MarcaLogo.jsx";
import { lerSessao, rotaInicial, sair } from "./auth.js";
import Admin from "./paginas/Admin.jsx";
import Entrar from "./paginas/Entrar.jsx";
import Landing from "./paginas/Landing.jsx";
import VisaoGeral from "./telas/VisaoGeral.jsx";
import Riscos from "./telas/Riscos.jsx";
import Normas from "./telas/Normas.jsx";
import Reputacao from "./telas/Reputacao.jsx";
import Relatorio from "./telas/Relatorio.jsx";
import Metodologia from "./telas/Metodologia.jsx";

/** Telas da área do cliente (exigem login). */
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
    rotulo: "Reputação",
    nome: "Reputação",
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

/** Rota atual, sem o "#" e sem parâmetros (ex.: "#entrar?auto" vira "entrar"). */
function rotaDoHash() {
  return window.location.hash.replace("#", "").split("?")[0];
}

/* ------------------------------ Área do cliente ------------------------------ */

function Painel({ tela, sessao, onSair }) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [rolou, setRolou] = useState(false);
  const { Componente } = tela;

  useEffect(() => {
    const aoRolar = () => setRolou(window.scrollY > 8);
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  useEffect(() => {
    setMenuAberto(false);
    window.scrollTo({ top: 0 });
    document.title = `${tela.titulo} - EcoRadar`;
  }, [tela]);

  return (
    <div className="app">
      <header className={`topo sem-impressao ${rolou ? "topo-rolou" : ""}`}>
        <div className="topo-int">
          <a className="logo" href="#visao-geral" aria-label="EcoRadar - Inteligência socioambiental - início do painel">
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
                className={t.id === tela.id ? "ativo" : ""}
                aria-current={t.id === tela.id ? "page" : undefined}
                aria-label={t.rotulo}
              >
                <Icone nome={t.icone} tamanho={16} />
                <span className="menu-nome">{t.nome}</span>
                {t.fonte && <span className="menu-fonte">{t.fonte}</span>}
              </a>
            ))}
            <button type="button" className="menu-sair" onClick={onSair}>
              <Icone nome="sair" tamanho={16} />
              <span>Sair</span>
            </button>
          </nav>

          <div className="conta" title={`${sessao.empresa} · Plano ${sessao.plano}`}>
            <span className="conta-avatar" aria-hidden="true">{sessao.empresa.slice(0, 1)}</span>
            <span className="conta-textos">
              <strong>{sessao.empresa}</strong>
              <small>Plano {sessao.plano}</small>
            </span>
            <button type="button" className="conta-sair" onClick={onSair} aria-label="Sair da conta" title="Sair">
              <Icone nome="sair" tamanho={16} />
            </button>
          </div>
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
          <span>
            Dados internos simulados. Normas: Câmara dos Deputados. Reputação: GDELT / Google Notícias.{" "}
            <a href="#inicio" className="rodape-link">Voltar ao site</a>
          </span>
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

/* ------------------------------ Roteador ------------------------------ */

export default function App() {
  const [rota, setRota] = useState(rotaDoHash);
  const [sessao, setSessao] = useState(lerSessao);

  useEffect(() => {
    const aoMudar = () => {
      setRota(rotaDoHash());
      if (!TELAS.some((t) => t.id === rotaDoHash())) window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", aoMudar);
    return () => window.removeEventListener("hashchange", aoMudar);
  }, []);

  const tela = TELAS.find((t) => t.id === rota);
  const ehAdmin = sessao?.perfil === "admin";
  const protegida = Boolean(tela) || rota === "admin";
  const precisaLogin = protegida && !sessao;
  const jaLogadoNoLogin = rota === "entrar" && sessao;
  // Cada perfil só acessa a sua área: o cliente não abre #admin e o operador não abre o painel do cliente.
  const perfilErrado = Boolean(sessao) && ((rota === "admin" && !ehAdmin) || (Boolean(tela) && ehAdmin));

  // Redirecionamentos: sem login vai para o login; login já feito vai para a área do perfil.
  useEffect(() => {
    if (precisaLogin) window.location.replace("#entrar");
    else if (perfilErrado) window.location.replace(`#${rotaInicial(sessao)}`);
    else if (jaLogadoNoLogin && rotaDoHash() === "entrar" && !window.location.hash.includes("auto")) window.location.replace(`#${rotaInicial(sessao)}`);
  }, [precisaLogin, perfilErrado, jaLogadoNoLogin, sessao]);

  const aoSair = () => {
    sair();
    setSessao(null);
    window.location.hash = "inicio";
  };

  if (rota === "admin" && ehAdmin) return <Admin sessao={sessao} onSair={aoSair} />;
  if (tela && sessao && !ehAdmin) return <Painel tela={tela} sessao={sessao} onSair={aoSair} />;

  if (rota === "entrar" || precisaLogin) {
    return (
      <Entrar
        onEntrar={(s) => {
          setSessao(s);
          // Atalho de demonstração: "#entrar?auto&destino=riscos" abre direto a tela pedida.
          const destino = /destino=([\w-]+)/.exec(window.location.hash)?.[1];
          const permitido = destino && s.perfil !== "admin" && TELAS.some((t) => t.id === destino);
          window.location.hash = permitido ? destino : rotaInicial(s);
        }}
      />
    );
  }

  return <Landing />;
}
