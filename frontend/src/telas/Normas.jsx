import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApi } from "../api.js";
import { OrigemDado, Resultado, SeloRelevancia } from "../components/Estados.jsx";
import { Tag } from "../components/RiscoPecas.jsx";
import { numero } from "../formatar.js";

const COR_DESTAQUE = "#16a34a";

function Projeto({ p }) {
  return (
    <li>
      <div className="item-linha">
        <a href={p.link} target="_blank" rel="noopener noreferrer" className="item-titulo">
          {p.identificacao}
        </a>
        <SeloRelevancia nivel={p.nivel} valor={p.relevancia} />
        <Tag>{p.tema}</Tag>
      </div>
      <p>{p.ementa || "Sem ementa disponível."}</p>
      {p.termos?.length > 0 && (
        <p className="discreto">Termos que levaram a esta classificação: {p.termos.join(", ")}</p>
      )}
    </li>
  );
}

function DistribuicaoNiveis({ d }) {
  const total = d.projetos.length || 1;
  const itens = [
    ["alta", "Relevância alta", "#d94c4c"],
    ["media", "Relevância média", "#e0a40a"],
    ["baixa", "Relevância baixa", "#9bb7a5"],
  ];
  return (
    <div className="distribuicao" role="img" aria-label="Distribuição dos projetos por nível de relevância">
      <div className="distribuicao-barra">
        {itens.map(([nivel, , cor]) => (
          <span
            key={nivel}
            style={{ width: `${(d.por_nivel[nivel] / total) * 100}%`, background: cor }}
            title={`${d.por_nivel[nivel]} projetos`}
          />
        ))}
      </div>
      <ul className="distribuicao-legenda">
        {itens.map(([nivel, rotulo, cor]) => (
          <li key={nivel}>
            <span className="legenda-ponto" style={{ background: cor }} />
            {rotulo}: <strong>{d.por_nivel[nivel]}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Normas() {
  const api = useApi("/api/normas");

  return (
    <Resultado
      api={api}
      textoCarregando="Consultando a API de Dados Abertos da Câmara dos Deputados..."
      dicaErro="A API da Câmara dos Deputados não respondeu e ainda não há uma coleta salva. Tente novamente em instantes."
    >
      {(d) => (
        <>
          <OrigemDado
            nomeApi="API de Dados Abertos da Câmara dos Deputados"
            fonte={d.fonte}
            coletadoEm={d.coletado_em}
          />

          <section>
            <h2>Resumo</h2>
            <div className="resumo">
              <div className="resumo-item">
                <span className="resumo-valor">{d.total}</span>
                <span className="resumo-rotulo">projetos encontrados</span>
              </div>
              <div className="resumo-item">
                <span className="resumo-valor">{d.projetos_relevantes}</span>
                <span className="resumo-rotulo">de relevância alta ou média para embalagens e resíduos</span>
              </div>
              <div className="resumo-item">
                <span className="resumo-valor">{numero(d.exposicao_ponderada, 1)}</span>
                <span className="resumo-rotulo">exposição regulatória ponderada (pontos)</span>
              </div>
            </div>
            <DistribuicaoNiveis d={d} />
            <p className="nota">
              <strong>Como a exposição é calculada:</strong> cada ementa recebe uma relevância de 0 a 100,
              pela presença de termos como embalagem, plástico, logística reversa e resíduos sólidos
              (dicionário com pesos). A exposição é a soma de relevância &times; atualidade (1,0 para
              projetos de até 1 ano, 0,7 para 2 anos e 0,4 para os mais antigos). Busca por palavras-chave:{" "}
              {d.palavras_chave.join(", ")}. Resultados repetidos são contados uma única vez.
              {d.parcial && " A coleta salva é antiga e só tem os projetos recentes; rode novamente a coleta para a lista completa."}
            </p>
          </section>

          <section>
            <h2>Projetos mais relevantes para o varejo</h2>
            <ol className="lista-itens">
              {d.mais_relevantes.map((p) => (
                <Projeto key={p.id} p={p} />
              ))}
            </ol>
          </section>

          <section>
            <h2>Projetos por ano de apresentação</h2>
            {d.por_ano.length === 0 ? (
              <p className="vazio">Sem dados para exibir.</p>
            ) : (
              <div className="grafico" role="img" aria-label="Gráfico de barras com o número de projetos por ano">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={d.por_ano} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid stroke="#e1ede5" vertical={false} />
                    <XAxis dataKey="ano" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(v) => [v, "Projetos"]}
                      labelFormatter={(ano) => `Ano ${ano}`}
                      cursor={{ fill: "#eef9f2" }}
                      contentStyle={{ borderRadius: 12, border: "1px solid #e1ede5" }}
                    />
                    <Bar dataKey="total" name="Projetos" fill={COR_DESTAQUE} radius={[8, 8, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section>
            <h2>10 projetos mais recentes</h2>
            <ol className="lista-itens">
              {d.recentes.map((p) => (
                <Projeto key={p.id} p={p} />
              ))}
            </ol>
          </section>
        </>
      )}
    </Resultado>
  );
}
