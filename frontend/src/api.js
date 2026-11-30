import { useCallback, useEffect, useRef, useState } from "react";

export const MENSAGEM_ERRO = "Não foi possível carregar. Tente novamente.";

// A consulta à GDELT faz 3 chamadas com pausa de 5 s entre elas e pode demorar.
// O backend tenta por até ~2 minutos (repetições após 429/timeout), então o limite é maior.
const TEMPO_LIMITE_MS = 180000;

async function buscarJson(url, sinal) {
  const resposta = await fetch(url, { signal: sinal, headers: { Accept: "application/json" } });
  let corpo;
  try {
    corpo = await resposta.json();
  } catch {
    throw new Error(MENSAGEM_ERRO);
  }
  if (!resposta.ok) throw new Error(MENSAGEM_ERRO);
  return corpo;
}

/**
 * Carrega JSON de uma URL e controla os estados de carregamento e erro.
 *
 * Opções:
 *  - repetirSe(dados): se retornar true, consulta de novo após `intervalo` ms
 *    (até `maxTentativas`). Usado quando o servidor ainda está coletando dados
 *    em segundo plano.
 */
export function useApi(url, { repetirSe, intervalo = 8000, maxTentativas = 8 } = {}) {
  const [estado, setEstado] = useState({ dados: null, erro: null, carregando: true });
  const [versao, setVersao] = useState(0);
  const repetirRef = useRef(repetirSe);
  repetirRef.current = repetirSe;

  useEffect(() => {
    let ativo = true; // vira false ao trocar de tela/URL
    let temporizador;
    let controleAtual;
    let tentativas = 0;

    async function carregar(primeira) {
      if (primeira) setEstado({ dados: null, erro: null, carregando: true });
      controleAtual = new AbortController();
      const limite = setTimeout(() => controleAtual.abort(), TEMPO_LIMITE_MS);
      try {
        const dados = await buscarJson(url, controleAtual.signal);
        if (!ativo) return;
        setEstado({ dados, erro: null, carregando: false });
        if (repetirRef.current?.(dados) && tentativas < maxTentativas) {
          tentativas += 1;
          temporizador = setTimeout(() => carregar(false), intervalo);
        }
      } catch {
        if (!ativo) return;
        setEstado({ dados: null, erro: MENSAGEM_ERRO, carregando: false });
      } finally {
        clearTimeout(limite);
      }
    }

    carregar(true);
    return () => {
      ativo = false;
      clearTimeout(temporizador);
      controleAtual?.abort();
    };
  }, [url, versao, intervalo, maxTentativas]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { ...estado, recarregar };
}
