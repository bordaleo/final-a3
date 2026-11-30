import { useEffect, useState } from "react";
import { useApi } from "../api.js";
import Icone from "../components/Icone.jsx";
import MarcaLogo from "../components/MarcaLogo.jsx";
import { Resultado } from "../components/Estados.jsx";
import { CLIENTES, PRECO_UNIDADE, resumoDaCarteira } from "../dadosAdmin.js";
import { SaudeDasFontes, useLatencia } from "../telas/Metodologia.jsx";

const moeda = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const dataBr = (iso) => iso.split("-").reverse().join("/");

const CHIP_SITUACAO = { ativo: "chip-vivo", "em teste": "chip-atencao", inadimplente: "chip-critico" };

function Cartao({ valor, rotulo }) {
  return (
    <div className="resumo-item">
      <span className="resumo-valor">{valor}</span>
      <span className="resumo-rotulo">{rotulo}</span>
    </div>
  );
}

export default function Admin({ sessao, onSair }) {
  const resumo = resumoDaCarteira();
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("todas");
  const api = useApi("/api/status");
  const latencia = useLatencia("/api/status");

  useEffect(() => {
    document.title = "Administração - EcoRadar";
    window.scrollTo({ top: 0 });
  }, []);

  const clientes = CLIENTES.filter(
    (c) =>
      (situacao === "todas" || c.situacao === situacao) &&
      `${c.nome} ${c.cidade}`.toLowerCase().includes(busca.trim().toLowerCase())
  );
  const maiorMrr = Math.max(...resumo.porPlano.map((p) => p.mrr), 1);

  return (
    <div className="app">
      <header className="topo topo-rolou sem-impressao">
        <div className="topo-int">
          <a className="logo" href="#admin" aria-label="EcoRadar - administração">
            <MarcaLogo />
            <span className="logo-textos">
              <span className="logo-nome">
                Eco<b>Radar</b>
              </span>
              <span className="logo-sub">Painel do operador</span>
            </span>
          </a>
          <div className="conta" title={sessao.email}>
            <span className="conta-avatar" aria-hidden="true">A</span>
            <span className="conta-textos">
              <strong>{sessao.empresa}</strong>
              <small>{sessao.plano}</small>
            </span>
            <button type="button" className="conta-sair" onClick={onSair} aria-label="Sair da conta" title="Sair">
              <Icone nome="sair" tamanho={16} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="cabecalho-pagina">
          <div className="cabecalho-pagina-int">
            <p className="hero-etiqueta">
              <Icone nome="engrenagem" tamanho={14} /> Administração
            </p>
            <h1>Painel do operador</h1>
            <p className="cabecalho-pagina-sub">
              Visão do negócio EcoRadar: carteira de clientes, receita recorrente e saúde da plataforma.
            </p>
          </div>
        </section>

        <div className="conteudo">
          <p className="aviso">
            <strong>Dados fictícios.</strong> Os clientes e valores abaixo são de exemplo, só para demonstrar a visão do
            operador. Em produção, viriam de um banco de dados e de um sistema de cobrança.
          </p>

          <section>
            <h2>Resumo do negócio</h2>
            <div className="resumo">
              <Cartao valor={resumo.totalClientes} rotulo={`clientes na carteira (${resumo.ativos} ativos)`} />
              <Cartao valor={resumo.unidades} rotulo="unidades monitoradas no total" />
              <Cartao valor={moeda(resumo.mrr)} rotulo="receita mensal recorrente (MRR), só clientes ativos" />
              <Cartao valor={resumo.emTeste} rotulo="clientes em período de teste" />
              <Cartao valor={resumo.inadimplentes} rotulo="clientes inadimplentes" />
            </div>
          </section>

          <section>
            <h2>Receita por plano</h2>
            <div className="admin-barras">
              {resumo.porPlano.map((p) => (
                <div className="admin-barra-linha" key={p.plano}>
                  <span className="admin-barra-nome">
                    {p.plano}
                    <small>{moeda(PRECO_UNIDADE[p.plano])} por unidade</small>
                  </span>
                  <span className="admin-barra-trilho">
                    <span className="admin-barra" style={{ width: `${(p.mrr / maiorMrr) * 100}%` }} />
                  </span>
                  <span className="admin-barra-valor">
                    {moeda(p.mrr)} <small>{p.clientes} cliente(s)</small>
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2>Clientes</h2>
            <div className="admin-filtros">
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome ou cidade"
                aria-label="Buscar cliente"
              />
              <select value={situacao} onChange={(e) => setSituacao(e.target.value)} aria-label="Filtrar por situação">
                <option value="todas">Todas as situações</option>
                <option value="ativo">Ativos</option>
                <option value="em teste">Em teste</option>
                <option value="inadimplente">Inadimplentes</option>
              </select>
            </div>
            <div className="tabela-rolavel">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Plano</th>
                    <th className="num">Unidades</th>
                    <th className="num">Mensalidade</th>
                    <th>Início</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {clientes.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.nome}</strong>
                        <br />
                        <small className="discreto">{c.cidade}</small>
                      </td>
                      <td>{c.plano}</td>
                      <td className="num">{c.unidades}</td>
                      <td className="num">{c.situacao === "em teste" ? "-" : moeda(c.unidades * PRECO_UNIDADE[c.plano])}</td>
                      <td>{dataBr(c.inicio)}</td>
                      <td><span className={`chip ${CHIP_SITUACAO[c.situacao]}`}>{c.situacao}</span></td>
                    </tr>
                  ))}
                  {clientes.length === 0 && (
                    <tr>
                      <td colSpan={6}>Nenhum cliente encontrado.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2>Saúde da plataforma</h2>
            <Resultado api={api}>{(dados) => <SaudeDasFontes dados={dados} latenciaMs={latencia} />}</Resultado>
          </section>
        </div>
      </main>

      <footer className="rodape sem-impressao">
        <div className="rodape-int">
          <span>
            <strong>EcoRadar</strong> &middot; Área do operador (demonstração)
          </span>
          <span>
            <a href="#inicio" className="rodape-link">Voltar ao site</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
