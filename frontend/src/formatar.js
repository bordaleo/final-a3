const fmtNumero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const fmtInteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

export function numero(valor, casas) {
  if (valor === null || valor === undefined) return "-";
  if (casas !== undefined) {
    return new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
    }).format(valor);
  }
  return fmtNumero.format(valor);
}

export function inteiro(valor) {
  if (valor === null || valor === undefined) return "-";
  return fmtInteiro.format(valor);
}

export function dataHora(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

// Datas da GDELT vêm como '2026-10-01T12:00:00' (UTC, sem fuso). Mostra só dia/mês.
export function diaMes(iso) {
  if (!iso) return "";
  const [data] = iso.split("T");
  const [, mes, dia] = data.split("-");
  return `${dia}/${mes}`;
}

export function dataCurta(iso) {
  if (!iso) return "";
  const [data] = iso.split("T");
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

export const ROTULO_TIPO = {
  operacional: "Operacional",
  financeiro: "Financeiro",
  reputacional: "Reputacional",
  "regulatório": "Regulatório",
};

export const ROTULO_NIVEL = { alto: "Alto", medio: "Médio", baixo: "Baixo" };
export const ROTULO_PROB = { 1: "Baixa", 2: "Média", 3: "Alta" };
export const ROTULO_IMPACTO = { 1: "Baixo", 2: "Médio", 3: "Alto" };
