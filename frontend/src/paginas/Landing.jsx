import { useEffect, useState } from "react";
import Icone from "../components/Icone.jsx";
import MarcaLogo from "../components/MarcaLogo.jsx";

function irPara(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const SECOES = [
  ["como-funciona", "Como funciona"],
  ["recursos", "Recursos"],
  ["planos", "Planos"],
  ["perguntas", "Perguntas"],
];

/* ------------------------------ Cabeçalho ------------------------------ */

function Cabecalho() {
  const [rolou, setRolou] = useState(false);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const aoRolar = () => setRolou(window.scrollY > 8);
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  const ir = (id) => {
    setAberto(false);
    irPara(id);
  };

  return (
    <header className={`topo ${rolou ? "topo-rolou" : ""}`}>
      <div className="topo-int">
        <a className="logo" href="#inicio" aria-label="EcoRadar - Inteligência socioambiental - início">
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
          aria-expanded={aberto}
          aria-controls="menu-landing"
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          onClick={() => setAberto(!aberto)}
        >
          <Icone nome={aberto ? "fechar" : "menu"} tamanho={20} />
        </button>

        <nav id="menu-landing" className={`lp-menu ${aberto ? "lp-menu-aberto" : ""}`} aria-label="Menu do site">
          {SECOES.map(([id, nome]) => (
            <button type="button" key={id} className="lp-link" onClick={() => ir(id)}>
              {nome}
            </button>
          ))}
          <a className="botao-pilula botao-secundario lp-entrar" href="#entrar">
            Entrar
          </a>
          <button type="button" className="botao-pilula botao-primario" onClick={() => ir("contato")}>
            Solicitar demonstração
          </button>
        </nav>
      </div>
    </header>
  );
}

/* ------------------------------ Hero ------------------------------ */

function PreviaDoPainel() {
  const linhas = [
    ["Desvio de aterro", "45,8%", "atencao", "Atenção"],
    ["Conformidade", "73,8%", "critico", "Crítico"],
    ["Reciclabilidade do portfólio", "66,6%", "ok", "OK"],
  ];
  return (
    <div className="lp-previa" aria-label="Exemplo ilustrativo do painel">
      <div className="lp-previa-topo">
        <span className="lp-previa-ponto" />
        <span className="lp-previa-ponto" />
        <span className="lp-previa-ponto" />
        <span className="lp-previa-titulo">Painel EcoRadar · exemplo</span>
      </div>
      <ul className="lp-previa-linhas">
        {linhas.map(([nome, valor, status, rotulo]) => (
          <li key={nome}>
            <span>{nome}</span>
            <strong>{valor}</strong>
            <span className={`status status-${status}`}>
              <span className="status-ponto" />
              {rotulo}
            </span>
          </li>
        ))}
      </ul>
      <div className="lp-previa-alerta">
        <span className="alerta-icone alerta-icone-alto">
          <Icone nome="regulatorio" tamanho={20} />
        </span>
        <span>
          <b>Risco alto · score 9</b>
          <small>Descumprimento das obrigações do Decreto nº 12.688/2025</small>
          <small className="lp-previa-acao">Ação: plano de adequação por unidade, com prazos e responsáveis.</small>
        </span>
      </div>
      <p className="lp-previa-nota">Exemplo ilustrativo com dados simulados.</p>
    </div>
  );
}

function Hero() {
  return (
    <section className="hero lp-hero">
      <div className="hero-marca-dagua" aria-hidden="true">EcoRadar</div>
      <div className="hero-int">
        <div className="hero-texto">
          <p className="hero-etiqueta">
            <Icone nome="folha" tamanho={14} /> Para redes supermercadistas regionais
          </p>
          <h1>
            Antecipe as regras do plástico <em>antes que virem custo.</em>
          </h1>
          <p className="hero-subtitulo lp-hero-sub">
            O EcoRadar reúne os dados de resíduos da sua rede, as novas normas e as notícias em um só painel, e diz
            o que fazer primeiro.
          </p>
          <div className="hero-acoes">
            <button type="button" className="botao-pilula botao-primario" onClick={() => irPara("contato")}>
              Solicitar demonstração
            </button>
            <a className="botao-pilula botao-secundario" href="#entrar?auto">
              Ver o painel (demo)
            </a>
          </div>
          <p className="lp-hero-nota">Sem instalação: acesso pelo navegador, por assinatura.</p>
        </div>
        <PreviaDoPainel />
      </div>
    </section>
  );
}

/* ------------------------------ Seções ------------------------------ */

function Numeros() {
  const itens = [
    ["40,3%", "dos resíduos urbanos do Brasil tiveram destino inadequado em 2024"],
    ["24,4%", "das embalagens plásticas pós-consumo foram recicladas em 2024"],
    ["30/07", "prazo anual do relatório de logística reversa (Decreto nº 12.688/2025)"],
    ["32% → 47%", "metas de recuperação de embalagens plásticas, de 2026 até 2038"],
  ];
  return (
    <section className="lp-numeros">
      <div className="lp-contenedor">
        <ul>
          {itens.map(([n, t]) => (
            <li key={n}>
              <strong>{n}</strong>
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <p className="lp-fonte">Fontes: Abrema (Panorama dos Resíduos 2025), PICPlast e Decreto nº 12.688/2025, conforme a Entrega 1.</p>
      </div>
    </section>
  );
}

function Problema() {
  const itens = [
    ["operacional", "Operacional", "Pontos de entrega, separação de embalagens e relatório anual com dados espalhados entre as lojas e planilhas."],
    ["financeiro", "Financeiro", "Adequação feita às pressas, sanções e repasse de custo de embalagens pelos fornecedores."],
    ["reputacional", "Reputacional", "Consumidores atentos às embalagens, e o plástico aparecendo cada vez mais na imprensa."],
  ];
  return (
    <section className="lp-secao">
      <div className="lp-contenedor">
        <p className="lp-etiqueta">O problema</p>
        <h2>Sua rede só descobre o risco do plástico quando ele já virou obrigação.</h2>
        <p className="lp-lead">
          Os dados que importam estão em lugares diferentes: sistemas das lojas, publicações oficiais e o debate
          público. Sem uma visão única, a empresa reage tarde.
        </p>
        <div className="lp-grade lp-grade-3">
          {itens.map(([icone, titulo, texto]) => (
            <div className="lp-cartao" key={titulo}>
              <span className="lp-icone"><Icone nome={icone === "operacional" ? "operacional" : icone} tamanho={22} /></span>
              <h3>Risco {titulo.toLowerCase()}</h3>
              <p>{texto}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ComoFunciona() {
  const passos = [
    ["Reúne", "Dados internos das lojas, projetos de lei da Câmara dos Deputados e notícias da imprensa."],
    ["Classifica", "Lê as ementas e os títulos e separa o que realmente afeta o varejo de embalagens."],
    ["Calcula o risco", "Transforma indicadores em riscos priorizados, com as evidências por trás de cada um."],
    ["Recomenda e reporta", "Sugere a ação e o responsável, e monta o relatório anual em PDF e CSV."],
  ];
  return (
    <section id="como-funciona" className="lp-secao lp-secao-clara">
      <div className="lp-contenedor">
        <p className="lp-etiqueta">Como funciona</p>
        <h2>Dos dados dispersos à decisão, em quatro passos.</h2>
        <ol className="lp-passos">
          {passos.map(([titulo, texto], i) => (
            <li key={titulo}>
              <span className="lp-passo-numero">{i + 1}</span>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Recursos() {
  const itens = [
    ["painel", "Visão geral", "Seis indicadores com meta, status por unidade e evolução dos últimos meses."],
    ["escudo", "Matriz de riscos", "Riscos gerados por regras, com probabilidade, impacto, ação recomendada e responsável."],
    ["predio", "Radar de normas", "Projetos de lei da Câmara classificados por relevância para embalagens e resíduos."],
    ["jornal", "Reputação na imprensa", "Notícias classificadas por tema e sentimento, sem repetir a mesma história."],
    ["documento", "Relatório anual", "Resumo executivo, indicadores e plano de ação, exportáveis em PDF e CSV."],
    ["engrenagem", "Transparência", "Cada número mostra a origem, a data da coleta e a regra que o gerou."],
  ];
  return (
    <section id="recursos" className="lp-secao">
      <div className="lp-contenedor">
        <p className="lp-etiqueta">Recursos</p>
        <h2>Tudo o que a gestão de plástico da sua rede precisa acompanhar.</h2>
        <div className="lp-grade lp-grade-3">
          {itens.map(([icone, titulo, texto]) => (
            <div className="lp-cartao" key={titulo}>
              <span className="lp-icone"><Icone nome={icone} tamanho={22} /></span>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ParaQuem() {
  const papeis = [
    ["Sustentabilidade e qualidade", "Indicadores, conformidade e relatório anual."],
    ["Compras e categorias", "Embalagens e fornecedores com baixa reciclabilidade."],
    ["Operações e lojas", "Resíduos por unidade e desempenho dos pontos de entrega."],
    ["Diretoria, jurídico e marketing", "Alertas regulatórios e de reputação para decidir e comunicar."],
  ];
  return (
    <section className="lp-secao lp-secao-clara">
      <div className="lp-contenedor">
        <p className="lp-etiqueta">Para quem</p>
        <h2>Feito para redes regionais que ainda não têm um departamento de ESG.</h2>
        <div className="lp-grade lp-grade-4">
          {papeis.map(([titulo, texto]) => (
            <div className="lp-cartao lp-cartao-simples" key={titulo}>
              <span className="lp-icone"><Icone nome="usuarios" tamanho={20} /></span>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const PLANOS = [
  {
    nome: "Essencial",
    para: "Até 5 unidades",
    preco: "R$ 290",
    itens: ["Indicadores e evolução mensal", "Matriz de riscos por regras", "Radar de normas (Câmara)", "Suporte por e-mail"],
  },
  {
    nome: "Profissional",
    para: "Até 30 unidades",
    preco: "R$ 190",
    destaque: true,
    itens: ["Tudo do Essencial", "Reputação na imprensa", "Relatório anual em PDF e CSV", "Alertas e plano de ação por área"],
  },
  {
    nome: "Rede",
    para: "Mais de 30 unidades",
    preco: "Sob consulta",
    itens: ["Tudo do Profissional", "Integração com ERP (sob projeto)", "Perfis de acesso por área", "Acompanhamento dedicado"],
  },
];

function Planos() {
  return (
    <section id="planos" className="lp-secao">
      <div className="lp-contenedor">
        <p className="lp-etiqueta">Planos</p>
        <h2>Assinatura mensal por unidade monitorada.</h2>
        <div className="lp-grade lp-grade-3 lp-planos">
          {PLANOS.map((p) => (
            <div className={`lp-plano ${p.destaque ? "lp-plano-destaque" : ""}`} key={p.nome}>
              {p.destaque && <span className="lp-plano-selo">Mais indicado</span>}
              <h3>{p.nome}</h3>
              <p className="discreto">{p.para}</p>
              <p className="lp-preco">
                {p.preco}
                {p.preco.startsWith("R$") && <small> / unidade / mês</small>}
              </p>
              <ul>
                {p.itens.map((i) => (
                  <li key={i}>
                    <Icone nome="conformidade" tamanho={16} /> {i}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={`botao-pilula ${p.destaque ? "botao-primario" : "botao-secundario"} lp-plano-botao`}
                onClick={() => irPara("contato")}
              >
                Solicitar demonstração
              </button>
            </div>
          ))}
        </div>
        <p className="lp-fonte">Valores ilustrativos, definidos para este trabalho acadêmico e sujeitos a validação com clientes.</p>
      </div>
    </section>
  );
}

const PERGUNTAS = [
  ["Os dados que aparecem são reais?", "As normas vêm da API de Dados Abertos da Câmara dos Deputados e as notícias vêm da imprensa. Os dados internos das lojas, nesta demonstração, são simulados e sempre identificados como tal na tela."],
  ["Preciso instalar algo?", "Não. O EcoRadar roda no navegador. Para usar dados reais da sua rede, a integração com o ERP e o cadastro de produtos é feita sob projeto."],
  ["O relatório substitui o documento oficial do decreto?", "Não. Ele organiza e consolida os dados para apoiar a elaboração do relatório anual exigido, reduzindo o trabalho manual."],
  ["Como vocês classificam notícias e projetos de lei?", "Com regras e dicionários de termos explicáveis: a tela mostra quais termos levaram a cada classificação. A evolução para um modelo de linguagem está nos próximos passos."],
];

function Perguntas() {
  return (
    <section id="perguntas" className="lp-secao lp-secao-clara">
      <div className="lp-contenedor lp-estreito">
        <p className="lp-etiqueta">Perguntas frequentes</p>
        <h2>Antes de começar</h2>
        <div className="lp-faq">
          {PERGUNTAS.map(([p, r]) => (
            <details key={p}>
              <summary>{p}</summary>
              <p>{r}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contato() {
  const [enviado, setEnviado] = useState(false);
  return (
    <section id="contato" className="lp-secao lp-contato">
      <div className="lp-contenedor lp-contato-int">
        <div>
          <p className="lp-etiqueta lp-etiqueta-clara">Demonstração</p>
          <h2>Veja o EcoRadar com os dados da sua rede.</h2>
          <p className="lp-lead">
            Conte um pouco sobre a sua operação e mostramos como o painel responderia às perguntas de gestão do
            plástico.
          </p>
          <a className="botao-pilula botao-secundario" href="#entrar?auto">
            Prefere explorar agora? Abrir o painel de demonstração
          </a>
        </div>

        {enviado ? (
          <div className="lp-formulario lp-formulario-ok" role="status">
            <h3>Recebemos o seu interesse!</h3>
            <p>Este é um protótipo acadêmico: nenhum dado foi enviado nem armazenado.</p>
          </div>
        ) : (
          <form
            className="lp-formulario"
            onSubmit={(e) => {
              e.preventDefault();
              setEnviado(true);
            }}
          >
            <label>
              Nome
              <input type="text" required placeholder="Seu nome" />
            </label>
            <label>
              Rede ou empresa
              <input type="text" required placeholder="Nome da rede" />
            </label>
            <label>
              E-mail
              <input type="email" required placeholder="voce@suarede.com.br" />
            </label>
            <label>
              Número de unidades
              <select defaultValue="">
                <option value="" disabled>Selecione</option>
                <option>1 a 5</option>
                <option>6 a 30</option>
                <option>Mais de 30</option>
              </select>
            </label>
            <button type="submit" className="botao-pilula botao-primario">Solicitar demonstração</button>
            <small>Protótipo acadêmico: o envio é apenas ilustrativo.</small>
          </form>
        )}
      </div>
    </section>
  );
}

function Rodape() {
  return (
    <footer className="rodape">
      <div className="rodape-int">
        <span>
          <strong>EcoRadar</strong> &middot; Trabalho A3 &middot; Inovação, Sustentabilidade e Competitividade Empresarial
        </span>
        <span>
          <a href="#entrar" className="rodape-link">Entrar</a> &middot; Projeto acadêmico, sem fins comerciais.
        </span>
      </div>
    </footer>
  );
}

export default function Landing() {
  useEffect(() => {
    document.title = "EcoRadar - Inteligência socioambiental para o varejo";
  }, []);
  return (
    <div className="app lp">
      <Cabecalho />
      <main>
        <Hero />
        <Numeros />
        <Problema />
        <ComoFunciona />
        <Recursos />
        <ParaQuem />
        <Planos />
        <Perguntas />
        <Contato />
      </main>
      <Rodape />
    </div>
  );
}
