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
cd frontend && npm run build    # frontend
```

## Estrutura

```
config/                 projeto Django (settings, urls)
radar/                  app Django
  dados.py              dados internos SIMULADOS (unidades e riscos)
  indicadores.py        cálculo dos indicadores, status e matriz de risco
  fontes.py             cache de 10 min + plano B (arquivos de segurança)
  camara.py             coleta na API da Câmara dos Deputados
  gdelt.py              coleta na API GDELT
  views.py / urls.py    endpoints JSON em /api/
  fallback/             última coleta bem-sucedida (normas.json, reputacao.json)
frontend/               React + Vite
```

## Endpoints (todos em `/api/`, retornam JSON)

| Endpoint | Descrição |
| --- | --- |
| `/api/indicadores?loja=<id>` | Indicadores calculados a partir dos dados simulados. `loja` é opcional (`centro`, `zona-leste`, `zona-sul`, `atacarejo-norte`); sem ele, soma a rede. |
| `/api/lojas` | Dados e indicadores por unidade. |
| `/api/riscos` | Matriz de risco (probabilidade × impacto). Score ≥ 6 alto, 3 a 5 médio, abaixo de 3 baixo. |
| `/api/normas` | **Dados reais** da API de Dados Abertos da Câmara dos Deputados. |
| `/api/reputacao` | **Dados reais** da API GDELT DOC 2.0. |

## Dados

**Simulados (aviso exibido na interface):** unidades, resíduos, plástico no mercado, obrigações de logística
reversa, menções internas e os 5 riscos (`radar/dados.py`).

**Reais:**

- **Câmara dos Deputados** (`/api/v2/proposicoes`, sem chave): busca por várias palavras-chave, une os
  resultados sem duplicar por `id` e calcula total, projetos por ano e os 10 mais recentes.
  O parâmetro `keywords` da Câmara consulta o índice de palavras-chave das proposições, não o texto completo;
  por isso o total é uma **aproximação** do número de projetos sobre o tema (não filtra apenas os "em tramitação").
- **GDELT** (`/api/v2/doc/doc`, sem chave): 3 chamadas em sequência com `time.sleep(5)` entre elas
  (`ArtList`, `TimelineTone`, `TimelineVol`), por causa do limite de ~1 requisição a cada 5 segundos.
  Resposta que não seja JSON válido, ou sem nenhum dado, conta como falha.
  A GDELT não informa o tom de cada notícia, então o "risco reputacional" usa como proxy a parcela do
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

- Os valores simulados e os limites de status (ok / atenção / crítico) ficam em `radar/dados.py` e
  `radar/indicadores.py` e podem ser ajustados.
- Os indicadores de exposição regulatória e de risco reputacional são da **rede** (vêm de APIs públicas) e
  não mudam com o filtro de unidade.
