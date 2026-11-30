import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { numero } from "../formatar.js";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function rotuloMes(mes) {
  const [ano, m] = mes.split("-");
  return `${MESES[Number(m) - 1]}/${ano.slice(2)}`;
}

const INDICADORES = [
  { id: "intensidade_plastica", nome: "Intensidade plástica", unidade: "kg/R$ mil", casas: 2, melhorQuandoCai: true },
  { id: "reciclabilidade", nome: "Reciclabilidade do portfólio", unidade: "%", casas: 1 },
  { id: "desvio_aterro", nome: "Desvio de aterro", unidade: "%", casas: 1 },
  { id: "conformidade", nome: "Conformidade", unidade: "%", casas: 1 },
];

const COR_STATUS = { ok: "#1d9a4d", atencao: "#c98a00", critico: "#d94c4c" };

function Cartao({ indicador, meses, meta }) {
  const dados = meses.map((m) => ({ mes: rotuloMes(m.mes), valor: m[indicador.id], status: m.status[indicador.id] }));
  const primeiro = dados[0].valor;
  const ultimo = dados[dados.length - 1];
  const variacao = ((ultimo.valor - primeiro) / primeiro) * 100;
  const melhorou = indicador.melhorQuandoCai ? variacao < 0 : variacao > 0;
  const valores = [...dados.map((d) => d.valor), meta.ok];
  const margem = (Math.max(...valores) - Math.min(...valores)) * 0.15 || 1;
  const dominio = [Math.min(...valores) - margem, Math.max(...valores) + margem];

  return (
    <div className="cartao-evolucao">
      <div className="cartao-evolucao-topo">
        <strong>{indicador.nome}</strong>
        <span className={`tendencia ${melhorou ? "tendencia-boa" : "tendencia-ruim"}`}>
          {melhorou ? "▲ melhora" : "▼ piora"} {numero(Math.abs(variacao), 1)}% em 6 meses
        </span>
      </div>
      <div role="img" aria-label={`Evolução mensal de ${indicador.nome}`}>
        <ResponsiveContainer width="100%" height={170}>
          <LineChart data={dados} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
            <CartesianGrid stroke="#e1ede5" vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
            <YAxis domain={dominio} tick={{ fontSize: 11 }} tickFormatter={(v) => numero(v, indicador.casas === 2 ? 1 : 0)} />
            <Tooltip
              formatter={(v) => [`${numero(v, indicador.casas)} ${indicador.unidade}`, indicador.nome]}
              contentStyle={{ borderRadius: 12, border: "1px solid #e1ede5" }}
            />
            <ReferenceLine
              y={meta.ok}
              stroke="#16a34a"
              strokeDasharray="5 4"
              label={{ value: `meta ${meta.maior_melhor ? "≥" : "≤"} ${numero(meta.ok)}`, position: "insideTopRight", fontSize: 10.5, fill: "#15803d" }}
            />
            <Line
              type="monotone"
              dataKey="valor"
              stroke="#0a4d2e"
              strokeWidth={2.5}
              isAnimationActive={false}
              dot={({ cx, cy, payload, index }) => (
                <circle key={index} cx={cx} cy={cy} r={4.5} fill="#fff" stroke={COR_STATUS[payload.status]} strokeWidth={3} />
              )}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="cartao-evolucao-rodape">
        Hoje: <b>{numero(ultimo.valor, indicador.casas)} {indicador.unidade}</b>
      </p>
    </div>
  );
}

/** Quatro mini-gráficos com a evolução mensal da rede e a linha da meta. */
export default function Evolucao({ dados }) {
  return (
    <>
      <div className="evolucao-grade">
        {INDICADORES.map((i) => (
          <Cartao key={i.id} indicador={i} meses={dados.meses} meta={dados.metas[i.id]} />
        ))}
      </div>
      <p className="nota">
        Histórico simulado dos 5 meses anteriores; o último ponto é o valor de hoje, calculado em tempo real. A cor do
        ponto é o status naquele mês (verde: OK, amarelo: atenção, vermelho: crítico); a linha tracejada é a meta.
      </p>
    </>
  );
}
