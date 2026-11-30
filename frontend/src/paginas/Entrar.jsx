import { useEffect, useState } from "react";
import Icone from "../components/Icone.jsx";
import MarcaLogo from "../components/MarcaLogo.jsx";
import { CONTA_ADMIN, CONTA_DEMO, entrar } from "../auth.js";

export default function Entrar({ onEntrar }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  function tentar(e, s) {
    const sessao = entrar(e, s);
    if (!sessao) {
      setErro("E-mail ou senha incorretos. Use a conta de demonstração ao lado.");
      return;
    }
    onEntrar(sessao);
  }

  // Link de atalho para a demonstração (#entrar?auto): entra sozinho com a conta de teste.
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("auto=admin")) tentar(CONTA_ADMIN.email, CONTA_ADMIN.senha);
    else if (hash.includes("auto")) tentar(CONTA_DEMO.email, CONTA_DEMO.senha);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="login">
      <aside className="login-lado">
        <a className="login-voltar" href="#inicio">
          <Icone nome="seta" tamanho={16} className="seta-esquerda" /> Voltar ao site
        </a>
        <div className="login-lado-texto">
          <h1>Acompanhe o plástico da sua rede, e antecipe o que vem pela frente.</h1>
          <p>Indicadores, riscos, normas e reputação em um só painel, com um relatório anual pronto.</p>
        </div>
        <div className="login-demo">
          <strong>Conta de demonstração</strong>
          <span>
            E-mail: <code>{CONTA_DEMO.email}</code>
          </span>
          <span>
            Senha: <code>{CONTA_DEMO.senha}</code>
          </span>
          <span className="login-demo-admin">
            <strong>Operador (admin):</strong> <code>{CONTA_ADMIN.email}</code> / <code>{CONTA_ADMIN.senha}</code>
          </span>
          <small>Protótipo acadêmico: não há autenticação real nem cadastro de usuários.</small>
        </div>
      </aside>

      <main className="login-form-area">
        <form
          className="login-form"
          onSubmit={(ev) => {
            ev.preventDefault();
            setErro("");
            tentar(email, senha);
          }}
        >
          <a className="logo" href="#inicio" aria-label="EcoRadar - página inicial">
            <MarcaLogo />
            <span className="logo-textos">
              <span className="logo-nome">
                Eco<b>Radar</b>
              </span>
              <span className="logo-sub">Inteligência socioambiental</span>
            </span>
          </a>
          <h2>Entrar na sua conta</h2>
          <p className="discreto">Acesse o painel da sua rede.</p>

          <label>
            E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" placeholder="voce@suarede.com.br" required />
          </label>
          <label>
            Senha
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" placeholder="Sua senha" required />
          </label>

          {erro && <p className="login-erro" role="alert">{erro}</p>}

          <button type="submit" className="botao-pilula botao-primario login-botao">Entrar</button>
          <button
            type="button"
            className="botao-pilula botao-secundario login-botao"
            onClick={() => {
              setEmail(CONTA_DEMO.email);
              setSenha(CONTA_DEMO.senha);
              setErro("");
              tentar(CONTA_DEMO.email, CONTA_DEMO.senha);
            }}
          >
            Entrar com a conta de demonstração
          </button>
        </form>
      </main>
    </div>
  );
}
