/** Exportação de dados para CSV (feita no navegador, sem servidor). */

// Excel em português usa ";" como separador e "," como decimal. O BOM faz o Excel ler UTF-8.
const SEPARADOR = ";";

function celula(valor) {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "number") return String(valor).replace(".", ",");
  const texto = String(valor).replace(/\r?\n/g, " ");
  return /[";]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function paraCsv(cabecalho, linhas) {
  const todas = [cabecalho, ...linhas];
  return "\ufeff" + todas.map((l) => l.map(celula).join(SEPARADOR)).join("\r\n");
}

export function baixarArquivo(nome, conteudo, tipo = "text/csv;charset=utf-8") {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function csvIndicadores(indicadores) {
  return paraCsv(
    ["Indicador", "Valor", "Unidade", "Meta (ok)", "Limite de atenção", "Status", "Fórmula", "Origem do dado"],
    indicadores.map((i) => [
      i.nome,
      i.valor,
      i.unidade,
      i.faixas.ok,
      i.faixas.atencao,
      i.status_rotulo,
      i.formula,
      i.origem.tipo === "interno" ? "Interno (simulado)" : `${i.origem.rotulo}${i.origem.fonte ? ` (${i.origem.fonte})` : ""}`,
    ])
  );
}

export function csvRiscos(riscos) {
  return paraCsv(
    ["Risco", "Tipo", "Probabilidade (1-3)", "Impacto (1-3)", "Score", "Nível", "Evidência", "Ação recomendada", "Responsável"],
    riscos.map((r) => [
      r.titulo,
      r.tipo,
      r.probabilidade,
      r.impacto,
      r.score,
      r.nivel,
      r.detalhe,
      r.acao,
      r.responsavel,
    ])
  );
}

export function csvUnidades(lojas) {
  return paraCsv(
    ["Unidade", "Intensidade plástica (kg/R$ mil)", "Reciclabilidade (%)", "Desvio de aterro (%)", "Conformidade (%)", "Plástico gerado (kg)", "Plástico reciclado (kg)"],
    lojas.map((l) => [
      l.nome,
      l.intensidade_plastica,
      l.reciclabilidade,
      l.desvio_aterro,
      l.conformidade,
      l.plastico_gerado_kg,
      l.plastico_reciclado_kg,
    ])
  );
}
