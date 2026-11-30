# EcoRadar

Painel de inteligência socioambiental para monitorar **resíduos plásticos no varejo supermercadista**.
Trabalho universitário A3 (Universidade São Judas Tadeu), Tema B – Plataforma de Mapeamento de Problemas Socioambientais.

- **Backend:** Django 5 + requests (sem Django REST Framework, apenas `JsonResponse`), porta 8000.
- **Frontend:** React 18 + Vite + recharts, na pasta `frontend/`, porta 5173 (proxy de `/api` para `localhost:8000`).

## Como rodar

São necessários **dois terminais**, abertos na pasta raiz do projeto.

### Terminal 1 – backend (Django)

```bash
python -m venv venv

# Windows (PowerShell ou CMD)
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
python manage.py runserver
```

### Terminal 2 – frontend (React)

```bash
cd frontend
npm install
npm run dev
```

Abra o endereço mostrado pelo Vite (normalmente <http://localhost:5173>).

> No PowerShell, se o `venv\Scripts\activate` for bloqueado por política de execução, rode antes:
> `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`

### Verificações

```bash
python manage.py check          # backend
python manage.py test           # testes automatizados (sem internet e sem banco)
cd frontend && npm run build    # frontend
```

### Se uma API externa estiver bloqueando (modo demonstração, opcional)

Se a GDELT estiver limitando as consultas e não houver coleta salva, ligue o modo demonstração **antes** de subir
o backend. A tela Reputação passa a mostrar notícias fictícias, sempre com o aviso **"DADOS DE EXEMPLO"**:

```powershell
$env:ECORADAR_MODO_DEMO="1"; python manage.py runserver     # PowerShell
```
```bash
ECORADAR_MODO_DEMO=1 python manage.py runserver             # Mac/Linux
```

O ideal é, antes da apresentação, rodar `python manage.py coletar_dados` (veja abaixo) para ter dados reais salvos.

## Estrutura

```
config/                 projeto Django (settings, urls)
radar/                  app Django
  dados.py              dados internos SIMULADOS (unidades)
  indicadores.py        fórmulas dos indicadores e limites de status
  regras.py             motor de regras: gera os riscos a partir dos indicadores
  classificacao.py      classificação de textos (PLN por dicionário): notícias e projetos de lei
  analise.py            junta fontes + classificação + indicadores + regras
  relatorio.py          resumo executivo e prazo do relatório anual
  fontes.py             cache de 10 min, plano B (arquivos de segurança) e saúde das fontes
  camara.py             coleta na API da Câmara dos Deputados
  gdelt.py              coleta na API GDELT
  exemplo.py            dados de exemplo (só no modo demonstração)
  views.py / urls.py    endpoints JSON em /api/
  tests.py              testes automatizados
  fallback/             última coleta bem-sucedida (normas.json, reputacao.json)
frontend/               React + Vite
```

## Endpoints (todos em `/api/`, retornam JSON)

| Endpoint | Descrição |
| --- | --- |
| `/api/indicadores?loja=<id>` | Indicadores calculados a partir dos dados simulados. `loja` é opcional (`centro`, `zona-leste`, `zona-sul`, `atacarejo-norte`); sem ele, soma a rede. |
| `/api/lojas` | Dados e indicadores por unidade. |
| `/api/riscos` | Riscos **gerados por regras** a partir dos indicadores (probabilidade × impacto, evidências, ação e responsável). Score ≥ 6 alto, 3 a 5 médio, abaixo de 3 baixo. |
| `/api/normas` | **Dados reais** da API de Dados Abertos da Câmara dos Deputados, com relevância (0 a 100) e tema de cada projeto e a exposição regulatória ponderada. |
| `/api/reputacao` | **Dados reais** da API GDELT DOC 2.0, com tema e sentimento de cada notícia. |
| `/api/historico` | Evolução mensal da rede (5 meses simulados + mês atual calculado em tempo real) e metas. |
| `/api/relatorio` | Tudo para o relatório anual: resumo executivo, indicadores, unidades, riscos, contexto externo e prazo. |
| `/api/status` | Saúde das fontes (estado, última coleta, falhas) e regras/limites em vigor. Não consulta APIs externas. |

## Análise automática (o que o sistema faz com os dados)

1. **Motor de regras (`regras.py`):** cada regra observa um indicador e decide se há risco, com que
   probabilidade (pelo status da rede e das unidades) e qual ação recomendar. O impacto é definido na regra.
   Todo risco traz as evidências numéricas que o geraram. Se os dados mudam, a matriz muda.
2. **Classificação de textos (`classificacao.py`):** dicionários de termos com pesos (sem aprendizado de
   máquina, de propósito: é explicável e funciona sem internet). Títulos de notícias recebem tema e
   sentimento; ementas de projetos de lei recebem relevância para embalagens/resíduos.
3. **Exposição regulatória ponderada:** soma de relevância × peso de atualidade dos projetos
   (1,0 até 1 ano, 0,7 com 2 anos, 0,4 acima disso).
4. **Relatório anual:** página Relatório com impressão/PDF (CSS de impressão) e CSV (indicadores, riscos, unidades).
5. **Evidências de engenharia:** testes automatizados, página Metodologia (arquitetura, fórmulas, regras,
   decisões e limitações) e saúde das fontes em tempo real.

## Dados

**Simulados (aviso exibido na interface):** unidades, resíduos, plástico no mercado, obrigações de logística
reversa e menções internas (`radar/dados.py`). Os riscos **não** são mais fixos: são calculados.

**Reais:**

- **Câmara dos Deputados** (`/api/v2/proposicoes`, sem chave): busca por várias palavras-chave, une os
  resultados sem duplicar por `id` e calcula total, projetos por ano e os 10 mais recentes.
  O parâmetro `keywords` da Câmara consulta o índice de palavras-chave das proposições, não o texto completo;
  por isso o total é uma **aproximação** do número de projetos sobre o tema (não filtra apenas os "em tramitação").
- **GDELT** (`/api/v2/doc/doc`, sem chave): 3 chamadas em sequência com `time.sleep(5)` entre elas
  (`ArtList`, `TimelineTone`, `TimelineVol`), por causa do limite de ~1 requisição a cada 5 segundos.
  Resposta que não seja JSON válido, ou sem nenhum dado, conta como falha.
  A GDELT não informa o tom de cada notícia: o "risco reputacional" usa a parcela de **títulos classificados
  como negativos** (`classificacao.py`) quando há ao menos 5 notícias, e, senão, como proxy, a parcela do
  último mês com tom médio em ou abaixo de -2 (`LIMIAR_TOM_NEGATIVO` em `radar/gdelt.py`).

## Cache e plano B

- Cache de **10 minutos** (`LocMemCache` do Django) para as duas APIs.
- **Timeout de 10 segundos** em cada requisição, com `try/except`.
- Na primeira coleta bem-sucedida, o resultado é salvo em `radar/fallback/normas.json` e
  `radar/fallback/reputacao.json` (e atualizado a cada nova coleta).
- Se a API falhar, o backend devolve o último arquivo salvo. Todo JSON dessas fontes traz
  `"fonte": "ao vivo"` ou `"fonte": "cache de segurança"` e `"coletado_em"` (data/hora da coleta),
  e a interface mostra os dois campos.
- Se a API falhar e ainda não existir arquivo salvo, o endpoint responde `503` e a tela exibe
  "Não foi possível carregar. Tente novamente."
- Quando o plano B é usado, o resultado fica 2 minutos no cache para não insistir em uma API fora do ar.

### Pré-coletar os dados antes de uma apresentação

```bash
python manage.py coletar_dados
```

Coleta Câmara e GDELT agora (repetindo se a GDELT limitar) e grava `radar/fallback/*.json`. Assim, se uma API
estiver fora do ar durante a demonstração, o painel mostra a última coleta com a origem "cache de segurança".

### Plano B da reputação: Google Notícias (RSS)

A GDELT bloqueia por IP e pode responder `429` por muito tempo (ocorreu nesta rede, mesmo com uma única consulta).
Quando a lista de notícias da GDELT falha, o backend usa manchetes reais do **Google Notícias (RSS, sem chave)**
(`radar/noticias_rss.py`), filtradas por termos de plástico/embalagem e de varejo. A interface mostra o provedor
("Google Notícias (RSS)") e um aviso. Diferenças: não há tom médio da GDELT, e o volume é a contagem semanal de
manchetes. Depois da falha, a GDELT fica 10 minutos sem ser tentada, e o sentimento continua vindo da classificação
dos títulos. Se a GDELT voltar a funcionar, ela volta a ser a fonte principal.

### Observações sobre a GDELT

- A GDELT é lenta (10 a 20 s por resposta é comum) e responde `429` quando limita as consultas. Por isso o
  timeout dela é de 30 s (o da Câmara é de 10 s), erros e `429` são repetidos até 3 vezes por chamada, e cada
  chamada que dá certo é guardada por 10 minutos: se a coleta falhar no meio, a próxima tentativa continua de
  onde parou. A coleta completa pode levar de 30 segundos a 2 minutos.
- Depois de uma falha, a coleta **automática** (Visão geral) espera 2, 5 e 15 minutos antes de tentar de novo.
  A tela **Reputação** sempre tenta quando aberta.
- A tela **Visão geral** nunca espera a GDELT: usa o cache ou o arquivo de segurança e dispara a coleta em
  segundo plano; o indicador "Risco reputacional" é atualizado sozinho quando a coleta termina.
- A GDELT responde `429` se houver muitas consultas seguidas. Se isso acontecer, aguarde alguns minutos.

## Observações para o grupo

- Os valores simulados ficam em `radar/dados.py`; os limites de status (ok / atenção / crítico) em
  `radar/indicadores.py` (`LIMITES`); impactos e textos dos riscos em `radar/regras.py`. Tudo pode ser ajustado.
- Os indicadores de exposição regulatória e de risco reputacional são da **rede** (vêm de APIs públicas) e
  não mudam com o filtro de unidade.

## Site público e login de demonstração

- #inicio: landing page de venda (problema, como funciona, recursos, planos, FAQ, contato).
- #entrar: login. Conta de demonstração: **demo@ecoradar.com.br** / **ecoradar2026** (atalho: #entrar?auto).
- Após entrar, abre a área do cliente (#visao-geral, #riscos, ...). Rotas do painel sem sessão redirecionam ao login; Sair volta ao site.
- O login é só demonstração (sessionStorage, sem autenticação real). Os preços dos planos são ilustrativos.

### Área do operador (admin)

- Conta: **admin@ecoradar.com.br** / **admin2026** (atalho: #entrar?auto=admin). Abre #admin.
- Mostra clientes, unidades, MRR, receita por plano, lista filtrável de clientes e saúde das fontes (/api/status).
- Os clientes são fictícios (rontend/src/dadosAdmin.js). Cada perfil só acessa a sua área: o cliente não abre #admin e o admin não abre o painel do cliente.
