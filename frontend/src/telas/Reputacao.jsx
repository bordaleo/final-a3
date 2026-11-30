import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApi } from "../api.js";
import { OrigemDado, Resultado } from "../components/Estados.jsx";
import { Tag } from "../components/RiscoPecas.jsx";
import { dataCurta, diaMes, numero } from "../formatar.js";

const COR_TOM = "#16a34a";
const COR_VOLUME = "#d97706";

function Resumo({ d }) {
  const variacao = d.variacao_volume;
  return (
    <div className="resumo">
      {d.tom_medio !== null && d.tom_medio !== undefined && (
        <div className="resumo-item">
          <span className="resumo-valor">{numero(d.tom_medio, 2)}</span>
          <span className="resumo-rotulo">tom médio (negativo abaixo de 0)</span>
        </div>
      )}
      {variacao !== null && variacao !== undefined && (
        <div className="resumo-item">
          <span className="resumo-valor">{`${variacao > 0 ? "+" : ""}${numero(variacao, 1)}%`}</span>
          <span className="resumo-rotulo">variação do volume (2ª metade do período contra a 1ª)</span>
        </div>
      )}
      <div className="resumo-item">
        <span className="resumo-valor">{d.pct_negativo === null ? "-" : `${numero(d.pct_negativo, 1)}%`}</span>
        <span className="resumo-rotulo">
          {d.criterio_negativo === "titulos"
            ? `das ${d.noticias.length} notícias têm título classificado como negativo`
            : `do período com tom em ou abaixo de ${numero(d.limiar_tom_negativo ?? -2, 1)} (proxy de menções negativas)`}
        </span>
      </div>
      <div className="resumo-item">
        <span className="resumo-valor">{d.noticias.length}</span>
        <span className="resumo-rotulo">
          {d.total_coletadas > d.noticias.length
            ? `notícias distintas (de ${d.total_coletadas} coletadas; as parecidas foram agrupadas)`
            : "notícias listadas"}
        </span>
      </div>
    </div>
  );
}

const SENTIMENTOS = [
  ["negativo", "Negativas", "#d94c4c"],
  ["neutro", "Neutras", "#9bb7a5"],
  ["positivo", "Positivas", "#22b45a"],
];
const ROTULO_SENTIMENTO = { negativo: "Negativa", neutro: "Neutra", positivo: "Positiva" };
const ROTULO_TEMA = {
  "regulatório": "Regulatório",
  operacional: "Operacional",
  reputacional: "Reputacional",
  financeiro: "Financeiro",
  outros: "Outros",
};

function Classificacao({ d }) {
  const total = d.noticias.length;
  if (total === 0) return <p className="vazio">Sem notícias para classificar.</p>;
  const temas = Object.entries(d.por_tema || {}).sort((a, b) => b[1] - a[1]);
  return (
    <div className="duas-colunas">
      <div className="cartao">
        <h3>Sentimento dos títulos</h3>
        <div className="distribuicao">
          <div className="distribuicao-barra">
            {SENTIMENTOS.map(([chave, , cor]) => (
              <span key={chave} style={{ width: `${(d.por_sentimento[chave] / total) * 100}%`, background: cor }} />
            ))}
          </div>
          <ul className="distribuicao-legenda">
            {SENTIMENTOS.map(([chave, rotulo, cor]) => (
              <li key={chave}>
                <span className="legenda-ponto" style={{ background: cor }} />
                {rotulo}: <strong>{d.por_sentimento[chave]}</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="cartao">
        <h3>Temas mais citados</h3>
        <ul className="barras-h">
          {temas.map(([tema, qtd]) => (
            <li key={tema}>
              <span className="barras-h-rotulo">{ROTULO_TEMA[tema] || tema}</span>
              <span className="barras-h-trilho">
                <span className="barras-h-preenchimento" style={{ width: `${(qtd / total) * 100}%` }} />
              </span>
              <span className="barras-h-valor">{qtd}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Grafico({ serie, unidadeVolume }) {
  const temTom = serie.some((p) => p.tom !== undefined && p.tom !== null);
  if (serie.length === 0) return <p className="vazio">Sem dados de tom e volume para o período.</p>;
  return (
    <div className="grafico" role="img" aria-label="Gráfico de linhas com o tom médio e o volume de notícias ao longo do tempo">
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <CartesianGrid stroke="#e1ede5" vertical={false} />
          <XAxis dataKey="data" tickFormatter={diaMes} tick={{ fontSize: 12 }} minTickGap={24} />
          <YAxis
            hide={!temTom}
            yAxisId="tom"
            tick={{ fontSize: 12 }}
            label={{ value: "Tom médio", angle: -90, position: "insideLeft", fontSize: 12, fill: COR_TOM }}
          />
          <YAxis
            yAxisId="volume"
            orientation="right"
            tick={{ fontSize: 12 }}
            label={{ value: `Volume (${unidadeVolume})`, angle: 90, position: "insideRight", fontSize: 12, fill: COR_VOLUME }}
          />
          <Tooltip
            labelFormatter={(v) => dataCurta(v)}
            formatter={(valor, nome) => [numero(valor, 2), nome]}
            contentStyle={{ borderRadius: 12, border: "1px solid #e1ede5" }}
          />
          <Legend />
          {temTom && (
            <Line yAxisId="tom" type="monotone" dataKey="tom" name="Tom médio" stroke={COR_TOM} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
          )}
          <Line yAxisId="volume" type="monotone" dataKey="volume" name="Volume de notícias" stroke={COR_VOLUME} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Reputacao() {
  // Se o servidor ainda está coletando, consulta de novo sozinho até chegar o dado novo.
  const api = useApi("/api/reputacao", { repetirSe: (d) => d.atualizando, intervalo: 6000, maxTentativas: 10 });

  return (
    <Resultado
      api={api}
      textoCarregando="Consultando a GDELT (se ela estiver limitando as consultas, usamos o Google Notícias). Pode levar até 1 minuto..."
      dicaErro="Nem a GDELT nem o Google Notícias responderam e ainda não há uma coleta salva. Verifique a internet e tente novamente. Para guardar uma cópia de segurança, rode no terminal do backend: python manage.py coletar_dados"
    >
      {(d) => (
        <>
          <OrigemDado
            nomeApi={d.provedor === "Google Notícias (RSS)" ? "Google Notícias (RSS)" : "GDELT Project (DOC 2.0)"}
            fonte={d.fonte}
            coletadoEm={d.coletado_em}
          />
          {d.atualizando && (
            <p className="aviso aviso-info" role="status">
              <strong>Atualizando.</strong> O servidor está buscando notícias novas; esta tela atualiza sozinha.
            </p>
          )}
          {d.provedor === "Google Notícias (RSS)" && (
            <p className="aviso">
              <strong>Fonte alternativa.</strong> A GDELT estava limitando as consultas, então as manchetes vieram do
              Google Notícias (RSS), que é real. Nesse caso não há tom médio da GDELT, e o volume é a contagem
              de manchetes por semana. Sentimento e tema continuam sendo classificados pelo EcoRadar.
            </p>
          )}
          <p className="nota">
            Consulta: <code>{d.consulta}</code> &middot; período: {d.provedor === "Google Notícias (RSS)" ? "últimos 60 dias" : "último mês"}.
            {d.provedor !== "Google Notícias (RSS)" &&
              " O tom é a média da análise de sentimento da GDELT; o volume é a participação do tema na cobertura total."}
          </p>

          <section>
            <h2>Resumo</h2>
            <Resumo d={d} />
          </section>

          <section>
            <h2>Classificação automática das notícias</h2>
            <Classificacao d={d} />
            <p className="nota">
              Cada título é classificado por um dicionário de termos (tema e sentimento), sem modelo de
              aprendizado de máquina: assim o resultado é explicável, e a lista abaixo mostra os termos
              que levaram à classificação. É uma aproximação: ironia e contexto não são captados.
            </p>
          </section>

          <section>
            <h2>{d.provedor === "Google Notícias (RSS)" ? "Volume de manchetes ao longo do tempo" : "Tom médio e volume de notícias ao longo do tempo"}</h2>
            <Grafico serie={d.serie} unidadeVolume={d.unidade_volume || "% da cobertura"} />
          </section>

          <section>
            <h2>Notícias recentes</h2>
            {d.noticias.length === 0 ? (
              <p className="vazio">Nenhuma notícia encontrada para o período.</p>
            ) : (
              <ol className="lista-itens">
                {d.noticias.map((n, i) => (
                  <li key={n.url || i}>
                    <div className="item-linha">
                      {n.url ? (
                        <a href={n.url} target="_blank" rel="noopener noreferrer" className="item-titulo">
                          {n.titulo || n.url}
                        </a>
                      ) : (
                        <span className="item-titulo item-titulo-sem-link">{n.titulo}</span>
                      )}
                    </div>
                    <div className="item-tags">
                      <Tag className={`tag-sentimento-${n.sentimento}`}>{ROTULO_SENTIMENTO[n.sentimento]}</Tag>
                      <Tag>{ROTULO_TEMA[n.tema] || n.tema}</Tag>
                      {n.similares > 0 && (
                        <Tag className="tag-similares" >
                          +{n.similares} {n.similares === 1 ? "parecida" : "parecidas"}
                        </Tag>
                      )}
                      <span className="discreto">
                        {n.dominio}
                        {n.data ? ` · ${dataCurta(n.data)}` : ""}
                        {n.termos?.length > 0 ? ` · termos: ${n.termos.join(", ")}` : ""}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </Resultado>
  );
}
