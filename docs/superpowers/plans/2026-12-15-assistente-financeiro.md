# Assistente Financeiro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PWA pessoal de finanças para iPhone: lançamentos (inclusive por frase), metas + conquistas, avisos estilo assistente e gráfico de erros.

**Architecture:** Site estático, JavaScript puro em ES modules, sem build. Lógica pura (dinheiro, parser, estatísticas, avisos, conquistas, gráficos SVG como string) em `js/core/` testada com `node --test`; UI em `js/ui/` lê/escreve o estado via `js/store.js` (localStorage). Service worker faz cache offline.

**Tech Stack:** HTML, CSS, JS (ES2022 modules), Node 20+ `node:test` para testes, SVG.

**Spec:** `docs/superpowers/specs/2026-12-15-assistente-financeiro-design.md`

## Global Constraints
- Textos em português do Brasil; moeda BRL formatada `R$ 1.234,56`.
- Valores guardados como **centavos inteiros**.
- Datas guardadas como string `YYYY-MM-DD`; mês como `YYYY-MM`.
- Tipos de erro (ids fixos): `impulso`, `juros`, `delivery`, `assinatura`, `outro`. Rótulos: Impulso, Juros/multa, Delivery demais, Assinatura esquecida, Outro.
- Categorias padrão: Alimentação, Transporte, Moradia, Lazer, Saúde, Compras, Contas, Salário, Outros.
- Sem dependências externas em runtime; tudo funciona offline.
- Layout mobile-first, safe-area do iPhone, alvos de toque ≥ 44px, tema escuro.
- Nada é publicado sem autorização do usuário.

## Review Focus
1. Valor digitado como `35,50`, `1.234,56`, `R$ 35` ou `35.5` → deve virar 3550 / 123456 / 3500 / 3550; vazio ou `abc` → inválido (não salva). Teste em Task 1.
2. Conta fixa com dia 31 em mês de 30 dias (ou fevereiro) → vence no último dia do mês. Teste em Task 4.
3. "Mês anterior" em janeiro → dezembro do ano anterior. Teste em Task 1 (`prevMonth`).
4. Importar backup com JSON inválido ou formato errado → erro claro, estado atual intacto. Teste em Task 2.
5. localStorage indisponível/cheio → app não quebra; mostra aviso de que não salvou. Teste em Task 2.

---

### Task 1: Núcleo de dinheiro e datas

**Files:**
- Create: `package.json` (`{"type":"module","scripts":{"test":"node --test tests/"}}`), `js/core/money.js`, `js/core/dates.js`
- Test: `tests/money.test.js`, `tests/dates.test.js`

**Interfaces — Produces:**
- `parseValor(str: string) -> number|null` (centavos)
- `formatBRL(cents: number) -> string`
- `monthKey(dateStr: string) -> 'YYYY-MM'`, `prevMonth(key) -> key`, `lastMonths(key, n) -> key[]` (antigo→recente, inclui `key`)
- `todayStr(d = new Date()) -> 'YYYY-MM-DD'` (data local), `daysBetween(a, b) -> number`, `daysInMonth(key) -> number`

- [ ] Testes: `parseValor('35,50')===3550`, `'1.234,56'→123456`, `'R$ 35'→3500`, `'35.5'→3550`, `'1.234'→123400`, `''`/`'abc'`/`'-5'`→`null`; `formatBRL(123456)==='R$ 1.234,56'`; `prevMonth('2026-01')==='2025-12'`; `lastMonths('2026-02',3)` → `['2025-12','2026-01','2026-02']`; `daysInMonth('2026-02')===28`; `daysBetween('2026-12-15','2026-12-18')===3`.
- [ ] Rodar `npm test` → FAIL. Implementar. Rodar → PASS. Commit `feat: núcleo de dinheiro e datas`.

Regra do ponto: `.` seguido de exatamente 3 dígitos e sem vírgula = milhar; senão decimal.

### Task 2: Store (estado, persistência, backup)

**Files:** Create `js/store.js`; Test `tests/store.test.js`

**Interfaces — Produces:**
- `defaultState() -> State` com `{version:1, transacoes:[], metas:[], orcamentos:{}, contas:[], conquistas:{}, ultimoBackup:null}`
- `loadState(storage) -> State` (storage com getItem/setItem; chave `af:state`; JSON quebrado → defaultState)
- `saveState(storage, state) -> boolean` (false se lançar exceção)
- `exportState(state) -> string`; `importState(json: string) -> {ok:true,state}|{ok:false,erro:string}` (valida `version===1` e arrays/objetos obrigatórios)
- `uid() -> string`
- Tipos: Transacao `{id,tipo:'gasto'|'receita',valor,categoria,data,descricao,erro:null|ErroId}`; Meta `{id,nome,alvo,guardado,prazo:null|data,criadaEm,concluidaEm:null|data}`; Conta `{id,nome,valor,dia,assinatura:boolean,pagas:string[] /*meses*/}`

- [ ] Testes: load com storage vazio → default; load com `'{lixo'` → default; save com storage cujo setItem lança → `false`; `importState('xx').ok===false`; `importState('{"version":2}').ok===false`; round-trip export→import igual.
- [ ] FAIL → implementar → PASS → commit `feat: store e backup`.

### Task 3: Parser de frases

**Files:** Create `js/core/parser.js`; Test `tests/parser.test.js`

**Interfaces — Produces:** `parseFrase(texto: string) -> {tipo, valor, categoria, descricao, erro}|null` (null se não achar valor)

Regras: valor = primeiro número (usa `parseValor`, aceita "35", "35,50", "1.200", "R$ 20", "20 reais"). Receita se contém recebi/ganhei/salário/salario/entrou/pix recebido; senão gasto. Categoria/erro por palavras-chave (minúsculas, sem acento):
- ifood, rappi, delivery, lanche, pizza → Alimentação, erro `delivery` (só ifood/rappi/delivery marcam erro; lanche/pizza só categoria)
- mercado, restaurante, almoço, padaria → Alimentação
- uber, 99, ônibus, gasolina, metrô → Transporte
- aluguel, luz, água, internet, condomínio → Moradia
- netflix, spotify, assinatura, prime, disney → Contas
- juros, multa, atraso, rotativo → Contas, erro `juros`
- impulso, sem precisar, nem precisava, por impulso → erro `impulso`
- cinema, bar, show, jogo → Lazer; farmácia, remédio, médico → Saúde; roupa, tênis, shopee, amazon, shein → Compras
- receita sem palavra → Salário se "salário", senão Outros
Descrição = texto original aparado.

- [ ] Testes: `'gastei 35 no ifood'` → `{tipo:'gasto',valor:3500,categoria:'Alimentação',erro:'delivery'}`; `'recebi 1500 de salário'` → receita 150000 Salário erro null; `'paguei 12,90 de juros do cartão'` → 1290 Contas `juros`; `'comprei tênis 300 por impulso'` → Compras `impulso`; `'uber 22'` → Transporte null; `'oi tudo bem'` → null.
- [ ] FAIL → implementar → PASS → commit `feat: parser de frases`.

### Task 4: Estatísticas e avisos

**Files:** Create `js/core/stats.js`, `js/core/alerts.js`; Test `tests/stats.test.js`, `tests/alerts.test.js`

**Interfaces — Produces:**
- `resumoMes(state, key) -> {receitas, gastos, saldo, erros}` (erros = soma dos gastos com erro)
- `errosPorTipo(state, key) -> {impulso, juros, delivery, assinatura, outro}` (centavos)
- `errosPorMes(state, key, n=6) -> [{mes, total}]`
- `gastosPorCategoria(state, key) -> {categoria: cents}`
- `vencimentoConta(conta, key) -> 'YYYY-MM-DD'` (dia limitado a `daysInMonth`)
- `buildAlerts(state, hoje: 'YYYY-MM-DD') -> [{nivel:'info'|'atencao'|'perigo', texto, acao?:{tipo:'pagar',contaId}}]`

Regras de `buildAlerts` (spec): orçamento ≥80% atencao / ≥100% perigo; conta não paga no mês com vencimento entre hoje e hoje+3 → atencao (hoje → perigo); erros mês atual > mês anterior (e anterior > 0) → atencao; categoria com gasto ≥30% maior que mês anterior e diferença ≥ R$ 50 → info; `ultimoBackup` null com ≥1 transação, ou >30 dias → info. Textos em tom de assistente, ex.: `"Você já usou 85% do limite de Alimentação (R$ 425,00 de R$ 500,00)."`, `"A conta Netflix vence em 2 dias (R$ 39,90)."`, `"Seus erros este mês (R$ 120,00) já passaram os do mês passado (R$ 80,00)."`, `"Você gastou 40% a mais em Alimentação que no mês passado."`, `"Faz tempo que você não faz backup. Vá em Ajustes > Exportar."`.

- [ ] Testes: resumo com 1 receita + 2 gastos (1 erro); `vencimentoConta({dia:31}, '2026-02')==='2026-02-28'`; orçamento 85% → atencao, 100% → perigo; conta paga no mês → sem aviso; conta dia 17 com hoje 15 → aviso "2 dias"; erros jan vs dez do ano anterior → aviso; categoria +40% → info.
- [ ] FAIL → implementar → PASS → commit `feat: estatísticas e avisos`.

### Task 5: Conquistas

**Files:** Create `js/core/achievements.js`; Test `tests/achievements.test.js`

**Interfaces — Produces:**
- `CONQUISTAS: [{id, nome, descricao, emoji}]` ids: `primeiro-lancamento`, `primeira-meta`, `meta-concluida`, `semana-sem-erro`, `mes-melhor`, `tres-metas`
- `avaliarConquistas(state, hoje) -> string[]` (ids NOVOS, não presentes em `state.conquistas`)

Regras: semana-sem-erro = nos últimos 7 dias (hoje incluso) há ≥1 transação e 0 gastos com erro, e a transação mais antiga do usuário tem ≥7 dias; mes-melhor = mês anterior tinha erros >0 e erros do mês ANTERIOR < erros do mês retrasado (avalia meses fechados).

- [ ] Testes: estado vazio → `[]`; 1 transação → `['primeiro-lancamento']`; já desbloqueada não volta; meta com `concluidaEm` → `meta-concluida`; semana sem erro positivo e negativo.
- [ ] FAIL → implementar → PASS → commit `feat: conquistas`.

### Task 6: Gráficos SVG

**Files:** Create `js/core/charts.js`; Test `tests/charts.test.js`

**Interfaces — Produces:**
- `barrasHorizontais(itens: [{rotulo, valor, cor}]) -> string` (SVG, rótulo + valor BRL ao lado da barra; tudo zero → mensagem "Nenhum erro registrado 🎉")
- `barrasVerticais(itens: [{rotulo, valor}], {destaqueUltimo:true}) -> string`
- Escapa texto (`&<>"`).

- [ ] Testes: retorna string começando com `<svg`; contém `R$ 35,00`; maior barra tem largura máxima; tudo zero → contém "Nenhum erro"; rótulo `<b>` vem escapado.
- [ ] FAIL → implementar → PASS → commit `feat: gráficos svg`.

### Task 7: Casca do app, PWA e UI

**Files:** Create `index.html`, `css/app.css`, `manifest.webmanifest`, `sw.js`, `icons/` (icon.svg + PNG 180/192/512), `js/app.js`, `js/ui/inicio.js`, `js/ui/lancamentos.js`, `js/ui/metas.js`, `js/ui/erros.js`, `js/ui/ajustes.js`, `js/ui/dom.js` (helpers `h()`, `toast()`, `sheet()` bottom-sheet)

**Interfaces — Consumes:** tudo das Tasks 1-6. Cada tela exporta `render(root: HTMLElement, ctx: {state, save(), go(tela)})`.

Requisitos:
- `index.html`: meta `apple-mobile-web-app-capable`, `viewport-fit=cover`, `theme-color`, apple-touch-icon; tab bar fixa embaixo (Início, Lançamentos, Metas, Erros, Ajustes).
- Início: saudação, saldo do mês, bolhas do assistente (`buildAlerts`, botão "Marcar como paga"), campo "Diga o que aconteceu…" → prévia editável (`parseFrase`) → Salvar; atalho "+ Manual"; mini progresso das metas.
- Lançamentos: seletor de mês, lista agrupada por dia, toque → editar/excluir, formulário completo com toggle "Foi um erro?" + tipo.
- Metas: cards com progresso, depositar/retirar, criar/editar/excluir; ao chegar a 100% grava `concluidaEm` e mostra celebração; grade de conquistas (bloqueadas em cinza).
- Erros: total do mês vs anterior, `barrasHorizontais` por tipo, `barrasVerticais` 6 meses, dica por tipo dominante.
- Ajustes: orçamentos por categoria, contas/assinaturas (nome, valor, dia, assinatura), Exportar (baixa JSON e grava `ultimoBackup`), Importar (file input, confirma), Apagar tudo (confirmação dupla).
- Após qualquer save: `avaliarConquistas` → grava data e mostra toast "🏆 Conquista: …". Save falhou → toast de erro.
- `sw.js`: cache-first de todos os arquivos estáticos, versão `af-v1`.

- [ ] `npm test` continua PASS.
- [ ] Servir local (`npx serve` ou `python -m http.server`) e verificar no navegador em viewport 390×844: cada aba renderiza; frase "gastei 35 no ifood" cria lançamento com erro delivery; meta chega a 100% → conquista; gráfico aparece; export/import funcionam; sem erros no console.
- [ ] Commit `feat: interface do app e PWA`.

### Task 8: Instruções

**Files:** Create `LEIA-ME.html` (como rodar local, publicar e instalar no iPhone), `README.md` curto (feito com assistência de IA — Claude Code).
- [ ] Commit `docs: instruções`.
