# EcoRadar: roteiro da apresentação

Roteiro para o vídeo (uma pessoa, uns 12 a 15 minutos). Cada tela tem: o que mostrar, o que falar (pode ler ou
adaptar), por que importa para o negócio e como isso foi feito na tecnologia.

> Números marcados com (tela) mudam conforme os dados ao vivo: leia o que estiver aparecendo na hora de gravar.
> Os dados internos (lojas, resíduos, obrigações, histórico) são **simulados**. Diga isso logo no começo.

---

## 1. A decisão de posicionamento (o que "somos")

O professor pediu que o grupo decida o tipo de empresa. A proposta, coerente com a Entrega 1 (seção 3.4):

**A EcoRadar é uma empresa de tecnologia que vende uma plataforma por assinatura (SaaS) para redes
supermercadistas regionais de médio porte.** No painel mostramos um cliente fictício: uma rede regional com
**4 unidades** (Centro, Zona Leste, Zona Sul e um atacarejo, o Atacarejo Norte).

| Opção | Por que sim | Por que não | Decisão |
| --- | --- | --- | --- |
| Uma loja só | Simples de implantar | Sem várias unidades não há comparação, que é o coração do painel. Volume pequeno, pouca verba | Não é o foco |
| Micro/pequenos mercados | Muitos clientes possíveis | Sem equipe de sustentabilidade e sem dados organizados; baixa disposição a pagar (hipótese a validar) | Fica como expansão futura |
| **Rede regional de médio porte (4 a ~30 lojas)** | Tem as mesmas obrigações das grandes (Decreto nº 12.688/2025), mas não tem departamento de ESG. Há várias unidades para comparar. Decisão e verba centralizadas | Dados espalhados entre lojas (justamente o problema que resolvemos) | **Escolhida** |
| Grupo que controla várias redes (holding) | Contrato grande | Integrações complexas, ciclo de venda longo e já têm equipes de ESG (na Entrega 1 é público secundário) | Público secundário |

Argumentos de negócio para falar:

- **Quem usa:** gestor de sustentabilidade/qualidade (indicadores e relatório), compras (embalagens e
  fornecedores), operações/lojas (resíduos por loja), diretoria, jurídico e marketing (alertas).
- **Quem paga e por quê:** a diretoria, para evitar custo de adequação feita às pressas, sanções e perda de
  imagem, e para ganhar tempo no relatório anual.
- **Modelo de receita (sugestão, a validar):** mensalidade por unidade monitorada, com implantação
  (integração com ERP e cadastro de produtos) cobrada à parte. Os valores o grupo define.
- **Diferencial:** consultoria pontual e planilha não monitoram continuamente nem transformam dados em risco
  priorizado e ação recomendada.
- **Escalabilidade:** o mesmo painel serve de 4 a 30 lojas; o que cresce é a coleta de dados por unidade.
- **Honestidade:** a escolha do público é uma **hipótese** (a Entrega 1 diz isso). Próximo passo: entrevistas
  com gestores de redes regionais.

---

## 2. Estrutura do vídeo

| Parte | Tempo | O que aparece |
| --- | --- | --- |
| 1. Problema e contexto | 2 min | Slides |
| 2. Quem somos e para quem | 1,5 min | Slide (tabela acima) |
| 3. Demonstração do sistema | 7 min | Navegador, 7 telas |
| 4. Tecnologia e KPIs | 2 min | Tela Metodologia + slide |
| 5. Fechamento | 1 min | Slide |

### Slides sugeridos (6 a 8)

1. Título: EcoRadar, inteligência socioambiental para o varejo.
2. O problema: o plástico no varejo e a pressão regulatória (dados abaixo).
3. Quem somos e para quem (a decisão de posicionamento).
4. Proposta de valor: tecnologia + gestão (Quadro 1 da Entrega 1, resumido).
5. (Demonstração, sem slide.)
6. Como funciona por dentro (arquitetura) e KPIs.
7. Modelo de negócio e próximos passos.
8. Obrigado e perguntas.

### Dados do contexto (todos da Entrega 1)

- O Brasil gerou 81,6 milhões de toneladas de resíduos urbanos em 2024; 40,3% tiveram destino inadequado.
- Só 24,4% das embalagens plásticas pós-consumo foram recicladas mecanicamente em 2024.
- O **Decreto nº 12.688/2025** (21/10/2025) criou a logística reversa de embalagens plásticas: o comerciante
  precisa manter pontos de entrega voluntária, orientar o consumidor e entregar **relatório anual até 30 de julho**.
- Metas de recuperação de embalagens a partir de 2026: 32%, chegando a 47% em 2038. Conteúdo reciclado:
  22% em 2026, chegando a 40% em 2040.
- Cerca de 37% dos consumidores pagariam mais por produtos sustentáveis (Neogrid/Opinion Box).

---

## 3. Demonstração, tela por tela

Antes de gravar: backend e frontend rodando, abrir `http://localhost:5173`.

### Tela 1: Visão geral (≈ 2 min 30 s)

**Mostre:** o topo (marca "Menos plástico, mais inteligência no varejo"), depois role até **Indicadores**.

**Fale:**
> "Esta é a visão geral da rede de quatro unidades. Os seis indicadores respondem às perguntas de gestão do
> nosso Quadro 3: quanto plástico usamos por faturamento, quanto do portfólio é reciclável, quanto do resíduo
> sai do aterro, se estamos em dia com a logística reversa, e duas medidas do mundo externo: a exposição a
> novas normas e o risco reputacional."

**Mostre e explique:**
- **Os três cartões** (críticos, em atenção, dentro da meta): resumo em um segundo.
- **A tabela:** valor, faixa de referência (a bolinha mostra onde estamos entre OK, atenção e crítico), status e
  **origem do dado**. "Simulado" é a base interna; "ao vivo" ou "cache de segurança" vêm das APIs externas, com
  data e hora. "Nunca escondemos a origem do dado."
- **Filtro de Unidade:** escolha "Zona Leste" e mostre que os indicadores internos mudam e ficam piores.
  Os dois indicadores externos (normas e reputação) são da rede e não mudam.
- **Evolução nos últimos 6 meses:** quatro gráficos com a meta tracejada. "Vemos que a rede melhora, mas
  ainda não chegou na meta em todos." (histórico simulado; hoje é calculado em tempo real)
- **Principais alertas:** abra o primeiro. Mostre a linha **"Gerado por regra"**, a ação recomendada e o
  responsável.
- **Comparativo por unidade:** a Zona Leste e o Atacarejo Norte aparecem piores. "É onde agir primeiro."

**Negócio:** transforma dados espalhados em uma visão única e comparável entre lojas.
**Tecnologia:** as contas são feitas em Python no backend (uma só implementação, testável); o React só mostra.

### Tela 2: Riscos (≈ 1 min 30 s)

**Mostre:** a matriz 3×3 e a lista.

**Fale:**
> "Aqui os indicadores viram risco. O score é probabilidade vezes impacto. Acima de 6, risco alto. Estes
> riscos não são digitados por ninguém: um motor de regras os calcula a partir dos indicadores. Se os dados
> mudarem, a matriz muda."

**Mostre:** clique numa célula da matriz (a lista filtra); clique no filtro de tipo (Regulatório, Operacional,
Financeiro, Reputacional); abra um cartão e leia "Gerado por regra a partir do indicador...".

**Negócio:** a diretoria vê **o que atacar primeiro**, com ação e responsável, em vez de uma lista de números.
**Tecnologia:** `radar/regras.py`. A probabilidade vem do status da rede e das unidades; o impacto é definido na
regra. Cada risco mostra as evidências numéricas, então é auditável.

### Tela 3: Normas (≈ 1 min 15 s)

**Mostre:** resumo, barra de relevância, "Projetos mais relevantes", gráfico por ano.

**Fale:**
> "Esta tela consulta a API de Dados Abertos da Câmara dos Deputados, uma fonte pública e real. Encontramos
> (tela) projetos de lei sobre embalagens e resíduos. Como nem todos interessam ao varejo, o sistema dá a cada
> ementa uma relevância de 0 a 100, pelos termos que ela contém, como embalagem, plástico e logística reversa."

**Explique a exposição ponderada:** soma de relevância × atualidade; projetos mais novos pesam mais. Isso é o
indicador de exposição regulatória do Quadro 3 (aproximando "prazo" e "parcela afetada").

**Mostre:** "Termos que levaram a esta classificação" em um projeto.

**Negócio:** antecipar a regulação, em vez de reagir quando já é obrigação.
**Tecnologia:** classificação por dicionário de termos (`radar/classificacao.py`), explicável e sem treino.

### Tela 4: Reputação (≈ 1 min 15 s)

**Mostre:** origem, classificação automática, lista de notícias.

**Fale:**
> "Aqui medimos como o tema plástico aparece na imprensa. Nossa fonte principal é a GDELT, mas ela limita
> consultas por IP. Por isso o sistema tem um plano B: quando a GDELT não responde, usa manchetes reais do
> Google Notícias, e a tela avisa de onde vieram. Cada título é classificado por tema e sentimento, e manchetes
> parecidas são agrupadas para a mesma história não pesar duas vezes."

**Negócio:** o percentual de notícias negativas alimenta o indicador de risco reputacional.
**Tecnologia:** resiliência de fontes. Esse é um bom momento para mostrar que o sistema **continua funcionando
quando uma API externa cai**.

### Tela 5: Relatório (≈ 1 min)

**Mostre:** o resumo executivo, o prazo (30/07) e os botões. Clique em **Imprimir / salvar PDF** e mostre a
prévia; mostre também um CSV.

**Fale:**
> "O Decreto nº 12.688 exige um relatório anual até 30 de julho. O EcoRadar já gera o resumo executivo, os
> indicadores, o desempenho por unidade e o plano de ação, e exporta em PDF e CSV. A mensagem é: o relatório
> deixa de ser um trabalho manual de semanas."

Observação honesta: o relatório é um apoio ao relatório oficial, não substitui o documento exigido pelo decreto.

### Tela 6: Metodologia (≈ 1 min 30 s)

**Mostre:** arquitetura, "O que acontece quando uma API externa falha", tabela de regras, saúde das fontes.

**Fale:**
> "Esta tela é para a parte de tecnologia. O fluxo vai das fontes de dados para uma coleta resiliente, depois
> para a análise em Python, uma API em JSON e a interface em React. Cada decisão técnica está justificada aqui,
> e as limitações também."

Pontos de destaque: cache de 10 minutos; arquivo de segurança; plano B de fonte; regras explícitas em vez de IA
(auditáveis); testes automatizados; "Saúde das fontes" mostra disponibilidade, idade do dado e tempo de resposta.

---

## 4. Tecnologia e KPIs (Entrega 2: 3 a 5 KPIs que unem tecnologia e ESG)

Sugestão de cinco, todos medidos no próprio painel:

| KPI | Tipo | Onde está | Por que importa |
| --- | --- | --- | --- |
| Desvio de aterro (%) | ESG | Visão geral | Quanto do plástico operacional volta à cadeia produtiva |
| Intensidade plástica (kg por R$ mil) | ESG | Visão geral | Se usamos menos plástico por faturamento |
| Conformidade (%) | ESG / gestão | Visão geral | Obrigações do decreto atendidas |
| Disponibilidade das fontes de dados | Tecnologia | Metodologia | Se o painel tem dados para decidir |
| Frescor do dado (idade da última coleta) | Tecnologia | Metodologia | Se a decisão usa informação atual |

Ideia para a fala: "unimos tecnologia e ESG: de nada adianta um bom indicador ambiental se o dado está velho ou
indisponível; por isso medimos os dois lados."

---

## 5. Fechamento (≈ 1 min)

> "O EcoRadar ajuda redes regionais a deixarem de reagir e passarem a antecipar: o plástico gera risco
> operacional, financeiro e reputacional, e o decreto novo traz prazos. Entregamos um painel funcional que
> coleta dados reais, classifica, calcula risco e gera o relatório. Os próximos passos são integrar dados reais
> de um cliente-piloto, guardar histórico, avaliar um modelo de linguagem para classificar textos e validar
> nossas hipóteses com entrevistas com gestores."

---

## 6. Perguntas que o professor pode fazer

- **Por que não usaram IA?** Com dados simulados não há base para treinar; as regras são auditáveis e a
  classificação por dicionário é explicável. A Entrega 1 já previa regras agora e IA depois.
- **Os dados são reais?** Os internos são simulados (e avisamos isso na tela). Câmara e notícias são reais.
- **E se a API cair?** Cache de 10 minutos, arquivo de segurança, plano B de fonte, e a tela informa a origem.
- **Por que redes regionais, e não grandes ou micro?** Têm a mesma obrigação legal, mas sem equipe de ESG, e têm
  várias unidades para comparar. É uma hipótese a validar com entrevistas.
- **Como ganham dinheiro?** Assinatura mensal por unidade, mais implantação. Valores a definir.
- **O que falta para produção?** Integração com ERP, histórico em banco de dados, autenticação por perfil,
  validação das metas com o cliente.
- **Qual a parte de tecnologia?** Coleta resiliente, classificação de textos, motor de regras, API, testes
  automatizados e monitoramento da saúde das fontes.

---

## 7. Checklist antes de gravar

1. `python manage.py coletar_dados` (uma vez, para ter dados salvos).
2. Terminal 1: `venv\Scripts\activate` e `python manage.py runserver`.
3. Terminal 2: `cd frontend` e `npm run dev`.
4. Abrir `http://localhost:5173`, passar por todas as telas para aquecer o cache.
5. Tela do navegador em 100%, janela larga (o menu fica melhor acima de 1000 px).
6. Fechar abas e notificações. Ensaiar uma vez cronometrando.
