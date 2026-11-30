/**
 * Carteira de clientes FICTÍCIA, usada só no painel do operador (admin) de demonstração.
 * Em produção, estes dados viriam de um banco de dados e de um sistema de cobrança.
 */

/** Preço por unidade monitorada, por mês (valores ilustrativos, iguais aos da landing page). */
export const PRECO_UNIDADE = { Essencial: 290, Profissional: 190, Rede: 150 };

export const CLIENTES = [
  { id: 1, nome: "Rede Modelo Supermercados", cidade: "Curitiba/PR", plano: "Profissional", unidades: 4, inicio: "2026-06-12", situacao: "ativo" },
  { id: 2, nome: "Mercado Bom Preço", cidade: "Londrina/PR", plano: "Essencial", unidades: 3, inicio: "2026-07-03", situacao: "ativo" },
  { id: 3, nome: "Supermercados Planalto", cidade: "Goiânia/GO", plano: "Profissional", unidades: 14, inicio: "2026-03-18", situacao: "ativo" },
  { id: 4, nome: "Atacado Vale Verde", cidade: "Ribeirão Preto/SP", plano: "Profissional", unidades: 22, inicio: "2026-02-09", situacao: "ativo" },
  { id: 5, nome: "Empório Serra Azul", cidade: "Caxias do Sul/RS", plano: "Essencial", unidades: 2, inicio: "2026-09-21", situacao: "em teste" },
  { id: 6, nome: "Rede Costa Sul", cidade: "Florianópolis/SC", plano: "Profissional", unidades: 9, inicio: "2026-04-27", situacao: "ativo" },
  { id: 7, nome: "Grupo Alvorada Varejo", cidade: "Belo Horizonte/MG", plano: "Rede", unidades: 48, inicio: "2026-01-15", situacao: "ativo" },
  { id: 8, nome: "Mercadinho Família", cidade: "Maringá/PR", plano: "Essencial", unidades: 5, inicio: "2026-05-30", situacao: "inadimplente" },
  { id: 9, nome: "Supermercado Rio Claro", cidade: "Campinas/SP", plano: "Profissional", unidades: 11, inicio: "2026-08-05", situacao: "ativo" },
  { id: 10, nome: "Hiper Central", cidade: "Cuiabá/MT", plano: "Profissional", unidades: 6, inicio: "2026-10-14", situacao: "em teste" },
  { id: 11, nome: "Rede Bem Viver", cidade: "Salvador/BA", plano: "Profissional", unidades: 17, inicio: "2026-03-02", situacao: "ativo" },
  { id: 12, nome: "Armazém do Vale", cidade: "Blumenau/SC", plano: "Essencial", unidades: 4, inicio: "2026-10-28", situacao: "em teste" },
];

export const PLANOS = ["Essencial", "Profissional", "Rede"];

/** Resumo calculado a partir da carteira: só clientes "ativos" geram receita (MRR). */
export function resumoDaCarteira(clientes = CLIENTES) {
  const ativos = clientes.filter((c) => c.situacao === "ativo");
  const mrr = ativos.reduce((soma, c) => soma + c.unidades * PRECO_UNIDADE[c.plano], 0);
  return {
    totalClientes: clientes.length,
    ativos: ativos.length,
    emTeste: clientes.filter((c) => c.situacao === "em teste").length,
    inadimplentes: clientes.filter((c) => c.situacao === "inadimplente").length,
    unidades: clientes.reduce((soma, c) => soma + c.unidades, 0),
    mrr,
    porPlano: PLANOS.map((plano) => {
      const doPlano = clientes.filter((c) => c.plano === plano);
      return {
        plano,
        clientes: doPlano.length,
        mrr: doPlano.filter((c) => c.situacao === "ativo").reduce((s, c) => s + c.unidades * PRECO_UNIDADE[plano], 0),
      };
    }),
  };
}
