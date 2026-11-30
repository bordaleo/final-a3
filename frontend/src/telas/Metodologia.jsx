import { useEffect, useState } from "react";
import { useApi } from "../api.js";
import Icone from "../components/Icone.jsx";
import { Resultado } from "../components/Estados.jsx";
import { dataHora, numero, ROTULO_TIPO } from "../formatar.js";

/* ------------------------------ Arquitetura ------------------------------ */

function Etapa({ icone, titulo, itens, destaque }) {
  return (
    <div className={`etapa ${destaque ? "etapa-destaque" : ""}`}>
      <span className="etapa-icone">
        <Icone nome={icone} tamanho={20} />
      </span>
      <strong>{titulo}</strong>
      <ul>
        {itens.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

function Seta() {
  return (
    <span className="etapa-seta" aria-hidden="true">
      <Icone nome="seta" tamanho={22} />
    </span>
  );
}

function Arquitetura() {
  return (
    <>
      <div className="arquitetura" role="img" aria-label="Fluxo: fontes de dados, coleta com cache, análise, API JSON e interface React">
        <Etapa
          icone="predio"
          titulo="Fontes de dados"
          itens={["API da Câmara dos Deputados", "GDELT (ou Google Notícias)", "Base interna simulada"]}
        />
        <Seta />
        <Etapa
          icone="reciclar"
          titulo="Coleta resiliente"
          itens={["Cache de 10 minutos", "Timeout e novas tentativas", "Arquivo de segurança"]}
        />
        <Seta />
        <Etapa
          icone="engrenagem"
          titulo="Análise (Python)"
          itens={["Classificação de textos", "Cálculo dos indicadores", "Motor de regras de risco"]}
          destaque
        />
        <Seta />
        <Etapa
          icone="codigo"
          titulo="API JSON (Django)"
          itens={["/api/indicadores", "/api/riscos", "/api/normas, /api/reputacao", "/api/relatorio, /api/status"]}
        />
        <Seta />
        <Etapa
          icone="painel"
          titulo="Interface (React)"
          itens={["Painel e matriz de risco", "Relatório em PDF e CSV", "Estados de carregamento e erro"]}
        />
      </div>
      <p className="nota">
        Não há banco de dados: os dados externos são coletados sob demanda e mantidos em cache; a base interna é um
        módulo Python simulado. Cada resposta informa sua origem (&ldquo;ao vivo&rdquo; ou &ldquo;cache de segurança&rdquo;) e a data da coleta.
      </p>
    </>
  );
}

function Resiliencia() {
  const passos = [
    ["1", "Há resposta no cache (menos de 10 min)?", "Sim: devolve na hora, sem consultar a API."],
    ["2", "Não: coleta ao vivo na API", "Timeout e novas tentativas. Se a GDELT estiver limitando (erro 429), as manchetes vêm do Google Notícias (RSS), identificado na tela. Sucesso: guarda no cache e grava o arquivo de segurança."],
    ["3", "Falhou: usa o arquivo de segurança", "Mostra a última coleta salva, rotulada como \"cache de segurança\" com a data."],
    ["4", "Sem arquivo e modo demonstração ligado?", "Mostra dados de exemplo, sempre rotulados como tal. Desligado por padrão."],
    ["5", "Nenhuma das opções", "Erro amigável: \"Não foi possível carregar. Tente novamente.\""],
  ];
  return (
    <ol className="passos">
      {passos.map(([n, titulo, texto]) => (
        <li key={n}>
          <span className="passos-numero">{n}</span>
          <span>
            <strong>{titulo}</strong>
            <br />
            <span className="discreto">{texto}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------ Indicadores e regras ------------------------------ */

const NOMES_INDICADOR = {
  intensidade_plastica: "Intensidade plástica",
  reciclabilidade: "Reciclabilidade do portfólio",
  desvio_aterro: "Desvio de aterro",
  conformidade: "Conformidade",
  exposicao_regulatoria: "Exposição regulatória",
  risco_reputacional: "Risco reputacional",
};

const FORMULAS = {
  intensidade_plastica: ["Plástico colocado no mercado ÷ faturamento (R$ mil)", "kg por R$ mil", "Interno"],
  reciclabilidade: ["Massa reciclável ÷ plástico colocado no mercado", "%", "Interno"],
  desvio_aterro: ["Plástico reciclado ÷ plástico gerado na operação", "%", "Interno"],
  conformidade: ["Obrigações de logística reversa atendidas ÷ total", "%", "Interno"],
  exposicao_regulatoria: ["Soma de (relevância do projeto × peso de atualidade)", "pontos", "API da Câmara"],
  risco_reputacional: ["Títulos de notícias classificados como negativos ÷ total", "%", "GDELT"],
};

function TabelaIndicadores({ limites }) {
  return (
    <div className="tabela-rolavel">
      <table className="tabela">
        <thead>
          <tr>
            <th>Indicador</th>
            <th>Fórmula</th>
            <th>Fonte</th>
            <th>Meta (OK)</th>
            <th>Crítico a partir de</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(FORMULAS).map(([id, [formula, unidade, fonte]]) => {
            const l = limites[id];
            return (
              <tr key={id}>
                <td><strong>{NOMES_INDICADOR[id]}</strong></td>
                <td>{formula}</td>
                <td>{fonte}</td>
                <td className="num">{l.maior_melhor ? "≥" : "≤"} {numero(l.ok)} <small>{unidade}</small></td>
                <td className="num">{l.maior_melhor ? "<" : ">"} {numero(l.atencao)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TabelaRegras({ regras }) {
  return (
    <div className="tabela-rolavel">
      <table className="tabela">
        <thead>
          <tr>
            <th>Regra</th>
            <th>Indicador observado</th>
            <th>Tipo</th>
            <th className="num">Impacto (1-3)</th>
          </tr>
        </thead>
        <tbody>
          {regras.map((r) => (
            <tr key={r.id}>
              <td><strong>{r.titulo}</strong></td>
              <td>{NOMES_INDICADOR[r.indicador]}{r.externo ? " (externo)" : ""}</td>
              <td>{ROTULO_TIPO[r.tipo]}</td>
              <td className="num">{r.impacto}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------ Saúde das fontes ------------------------------ */

function idadeDaColeta(iso) {
  if (!iso) return null;
  const minutos = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (Number.isNaN(minutos)) return null;
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.round(minutos / 60);
  return horas < 48 ? `${horas} h` : `${Math.round(horas / 24)} dias`;
}

export function SaudeDasFontes({ dados, latenciaMs }) {
  const comDados = dados.fontes.filter((f) => f.estado !== "sem dados").length;
  return (
    <>
      <div className="resumo">
        <div className="resumo-item">
          <span className="resumo-valor">{comDados} de {dados.fontes.length}</span>
          <span className="resumo-rotulo">fontes externas com dados disponíveis</span>
        </div>
        <div className="resumo-item">
          <span className="resumo-valor">{latenciaMs === null ? "-" : `${latenciaMs} ms`}</span>
          <span className="resumo-rotulo">tempo de resposta da API (medido agora, de /api/status)</span>
        </div>
        <div className="resumo-item">
          <span className="resumo-valor">{dados.modo_demo ? "Ligado" : "Desligado"}</span>
          <span className="resumo-rotulo">modo demonstração (dados de exemplo)</span>
        </div>
      </div>
      <div className="tabela-rolavel" style={{ marginTop: 14 }}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Fonte</th>
              <th>Estado</th>
              <th>Última coleta</th>
              <th className="num">Falhas seguidas</th>
              <th>Próxima coleta automática</th>
            </tr>
          </thead>
          <tbody>
            {dados.fontes.map((f) => {
              const idade = idadeDaColeta(f.coletado_em);
              const classe = f.estado === "ao vivo" ? "chip-vivo" : f.estado === "sem dados" ? "chip-neutro" : f.estado === "dados de exemplo" ? "chip-exemplo" : "chip-atencao";
              return (
                <tr key={f.nome}>
                  <td><strong>{f.rotulo}</strong></td>
                  <td><span className={`chip ${classe}`}>{f.estado}</span></td>
                  <td>{f.coletado_em ? `${dataHora(f.coletado_em)}${idade ? ` (há ${idade})` : ""}` : "-"}</td>
                  <td className="num">{f.falhas_seguidas}</td>
                  <td>
                    {f.atualizando
                      ? "Coletando agora..."
                      : f.proxima_coleta_automatica_em_s > 0
                        ? `em ${Math.ceil(f.proxima_coleta_automatica_em_s / 60)} min`
                        : "disponível"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function useLatencia(url) {
  const [ms, setMs] = useState(null);
  useEffect(() => {
    let ativo = true;
    const inicio = performance.now();
    fetch(url, { headers: { Accept: "application/json" } })
      .then(() => ativo && setMs(Math.round(performance.now() - inicio)))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [url]);
  return ms;
}

/* ------------------------------ Tela ------------------------------ */

const DECISOES = [
  ["Django sem Django REST Framework", "A API tem poucos endpoints somente de leitura; JsonResponse resolve com menos dependências e código mais simples de explicar."],
  ["Sem banco de dados", "Os dados externos são coletados sob demanda e a base interna é simulada. Um banco só faria sentido com dados reais da empresa e histórico."],
  ["Cache de 10 minutos + arquivo de segurança", "As APIs públicas são lentas e impõem limites de uso (a GDELT responde com erro 429). O painel precisa continuar funcionando, e sempre informa a origem e a data do dado."],
  ["Regras explícitas, e não modelo de IA, para os riscos", "Com dados simulados não há base para treinar um modelo. Regras são auditáveis: cada risco mostra o indicador, os números e a conta que o geraram."],
  ["Dicionário de termos para classificar textos", "Resultado explicável (mostramos os termos que levaram à classificação), sem treino e funciona sem internet. Um modelo de linguagem é a evolução natural."],
  ["Cálculo dos indicadores no backend", "Uma única implementação das fórmulas, testável sem navegador. A interface só exibe."],
  ["Testes automatizados sem rede", "Fontes externas são substituídas por dados fixos nos testes, que ficam rápidos e determinísticos."],
];

const LIMITACOES = [
  "A base interna (unidades, resíduos, obrigações) é simulada. Em produção viria de ERP, balanças e contratos de logística reversa.",
  "A busca por palavras-chave na Câmara retorna projetos que podem não ser de varejo; a relevância é uma estimativa por dicionário, não uma análise jurídica.",
  "O sentimento dos títulos é uma aproximação por termos; não capta ironia nem contexto. A GDELT cobre uma amostra da imprensa, não toda ela.",
  "A GDELT limita o ritmo de consultas; em horários de pico o painel usa a última coleta salva.",
  "Os limites de status (metas) e os impactos das regras são parâmetros de demonstração e devem ser validados com a área de sustentabilidade.",
  "Sem autenticação nem histórico: o painel mostra o retrato atual, e não a evolução ao longo do tempo.",
];

export default function Metodologia() {
  const api = useApi("/api/status");
  const latencia = useLatencia("/api/status");

  return (
    <>
      <section>
        <h2>Arquitetura</h2>
        <Arquitetura />
      </section>

      <section>
        <h2>O que acontece quando uma API externa falha</h2>
        <Resiliencia />
      </section>

      <Resultado api={api}>
        {(dados) => (
          <>
            <section>
              <h2>Indicadores, fórmulas e metas</h2>
              <TabelaIndicadores limites={dados.limites} />
              <p className="nota">
                Status: <b>OK</b> quando a meta é atingida; <b>Atenção</b> entre a meta e o limite; <b>Crítico</b> além do limite.
                A intensidade plástica considera o plástico colocado no mercado, para comparar unidades de portes diferentes.
              </p>
            </section>

            <section>
              <h2>Como os riscos são gerados (motor de regras)</h2>
              <TabelaRegras regras={dados.regras} />
              <div className="cartao" style={{ marginTop: 14 }}>
                <p>
                  <b>Probabilidade (1 a 3)</b> vem dos dados: 3 se a rede está crítica ou se metade ou mais das
                  unidades está crítica; 2 se a rede está em atenção ou se ao menos uma unidade está crítica; 1 nos demais casos.
                  Para indicadores externos (regulatório e reputacional) vale só o status da rede.
                </p>
                <p>
                  <b>Impacto (1 a 3)</b> é definido pela regra e reflete a gravidade do tema para o negócio.{" "}
                  <b>Score = probabilidade &times; impacto</b>: alto a partir de 6, médio de 3 a 5, baixo abaixo de 3.
                  Cada risco exibe as evidências (números) que o geraram e a ação e o responsável sugeridos.
                </p>
              </div>
            </section>

            <section>
              <h2>Saúde das fontes e KPIs do projeto</h2>
              <SaudeDasFontes dados={dados} latenciaMs={latencia} />
              <p className="nota">
                Indicadores de engenharia acompanhados: disponibilidade das fontes, frescor da coleta (idade do dado),
                tempo de resposta e número de falhas seguidas. Indicadores socioambientais (ESG): intensidade plástica,
                desvio de aterro, reciclabilidade e conformidade, na Visão geral.
              </p>
            </section>
          </>
        )}
      </Resultado>

      <section>
        <h2>Classificação automática de textos (PLN)</h2>
        <div className="duas-colunas">
          <div className="cartao">
            <h3>Notícias (GDELT)</h3>
            <p>
              Cada título é normalizado (minúsculas, sem acentos) e comparado com dicionários de termos para definir o
              <b> tema</b> (regulatório, operacional, reputacional, financeiro) e o <b>sentimento</b> (negativo, neutro,
              positivo, pelo saldo entre termos positivos e negativos). O risco reputacional é a parcela de títulos negativos.
            </p>
          </div>
          <div className="cartao">
            <h3>Projetos de lei (Câmara)</h3>
            <p>
              A ementa recebe uma <b>relevância de 0 a 100</b> pela soma dos pesos dos termos encontrados (embalagem,
              plástico, logística reversa, resíduos sólidos...), com penalidade para assuntos de outro contexto. A
              exposição regulatória soma relevância &times; atualidade do projeto.
            </p>
          </div>
        </div>
        <p className="nota">
          Escolha deliberada: dicionários em vez de aprendizado de máquina, para que cada classificação seja explicável.
          O documento da Entrega 1 prevê regras na primeira versão e IA na seguinte.
        </p>
      </section>

      <section>
        <h2>Decisões técnicas e justificativas</h2>
        <ul className="decisoes">
          {DECISOES.map(([titulo, texto]) => (
            <li key={titulo}>
              <strong>{titulo}</strong>
              <span>{texto}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Limitações e próximos passos</h2>
        <ul className="limitacoes">
          {LIMITACOES.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="nota">
          Próximos passos: integrar dados reais da empresa, guardar histórico (banco de dados) para ver tendências,
          substituir o dicionário por um modelo de linguagem avaliado contra títulos rotulados à mão e acrescentar
          autenticação por perfil (sustentabilidade, jurídico, operações).
        </p>
      </section>
    </>
  );
}
