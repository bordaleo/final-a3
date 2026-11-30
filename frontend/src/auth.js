/**
 * Login de DEMONSTRAÇÃO (protótipo acadêmico).
 *
 * Não há autenticação real: a "sessão" é só um marcador guardado na aba do navegador
 * (sessionStorage), para separar a vitrine (landing page), a área do cliente e a área do
 * operador (admin). Em produção, o login seria feito no backend (ex.: autenticação do Django
 * + sessão/token) e as telas e a API exigiriam permissão por perfil.
 */
const CHAVE = "ecoradar:sessao";

export const CONTA_DEMO = {
  email: "demo@ecoradar.com.br",
  senha: "ecoradar2026",
  empresa: "Rede Modelo Supermercados",
  plano: "Profissional",
  perfil: "cliente",
};

export const CONTA_ADMIN = {
  email: "admin@ecoradar.com.br",
  senha: "admin2026",
  empresa: "EcoRadar (operação)",
  plano: "Administrador",
  perfil: "admin",
};

const CONTAS = [CONTA_DEMO, CONTA_ADMIN];

/** Primeira tela de cada perfil. */
export function rotaInicial(sessao) {
  return sessao && sessao.perfil === "admin" ? "admin" : "visao-geral";
}

export function lerSessao() {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE));
  } catch {
    return null;
  }
}

/** Devolve a sessão se as credenciais forem de uma conta de demonstração; senão, null. */
export function entrar(email, senha) {
  const conta = CONTAS.find((c) => c.email === email.trim().toLowerCase() && c.senha === senha);
  if (!conta) return null;
  const sessao = { email: conta.email, empresa: conta.empresa, plano: conta.plano, perfil: conta.perfil };
  sessionStorage.setItem(CHAVE, JSON.stringify(sessao));
  return sessao;
}

export function sair() {
  sessionStorage.removeItem(CHAVE);
}
