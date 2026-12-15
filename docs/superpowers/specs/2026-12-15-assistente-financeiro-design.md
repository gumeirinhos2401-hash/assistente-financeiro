# Assistente Financeiro — Design

## Intenção
App pessoal do Gustavo para controlar o próprio dinheiro no iPhone: metas com conquistas,
avisos e um gráfico que mostra os "erros" que ele comete com dinheiro. Uso próprio, não portfólio.

## Objetivos
- Lançar receitas e gastos rápido no iPhone (2-3 toques + valor).
- Marcar um gasto como **erro** com um tipo: impulso, juros/multa, delivery demais, assinatura esquecida, outro.
- Gráfico de erros: quanto perdeu por tipo no mês + evolução mês a mês (últimos 6 meses).
- Metas de economia (nome, valor alvo, prazo opcional), com depósitos e barra de progresso.
- Conquistas (medalhas) desbloqueadas por comportamento.
- Avisos dentro do app: orçamento por categoria estourando, contas perto do vencimento, erros subindo.
- Backup: exportar/importar JSON.

## Não-objetivos
- Notificação push (precisaria de servidor).
- Login, nuvem, sincronizar entre aparelhos.
- Conectar com banco/Open Finance.
- App Store / app nativo.

## Anti-objetivos (seria fracasso mesmo funcionando)
- Lançar um gasto ser demorado/chato no celular.
- Perder os dados sem aviso.
- Parecer site de PC espremido no iPhone.

## Restrições
- Funciona no Safari do iPhone como PWA ("Adicionar à Tela de Início"), offline.
- Dados só no aparelho (localStorage). Usuário desenvolve no Windows.
- Moeda BRL, textos em português do Brasil.

## Abordagens consideradas
1. **PWA (escolhida)** — HTML/CSS/JS, instalável, offline, hospedagem grátis. Sem push.
2. Artifact do Claude — depende do Claude, sem offline, pouco "app".
3. App nativo iOS — exige Mac + conta Apple. Descartado.

## Decisões de como fazer (chamadas do Claude)
- JavaScript puro com ES modules, sem build e sem framework (simples de hospedar e manter).
- Gráficos em SVG feitos à mão (sem biblioteca → funciona offline, leve).
- Lógica (cálculos, avisos, conquistas) em módulos puros testados com `node --test`.
- Service worker para cache offline + manifest com ícone.
- Navegação por abas embaixo: Início, Lançamentos, Metas, Erros, Ajustes.
- Hospedagem: GitHub Pages ou Vercel — só publicar com autorização do Gustavo.

## Telas
- **Início:** saldo do mês (receitas − gastos), avisos ativos, progresso das metas, botão "+".
- **Lançamentos:** lista do mês, filtro por mês, formulário (tipo, valor, categoria, data, descrição, "foi um erro?" + tipo).
- **Metas:** criar/editar/excluir, depositar, progresso, medalha ao concluir. Seção de conquistas.
- **Erros:** total perdido no mês, barras por tipo, barras dos últimos 6 meses, comparação com mês anterior.
- **Ajustes:** orçamentos por categoria, contas fixas (nome, valor, dia de vencimento), exportar/importar, apagar tudo.

## Regras
- Avisos:
  - Orçamento: ≥80% do limite da categoria no mês → atenção; ≥100% → estourou.
  - Conta fixa: vence em até 3 dias (ou hoje) → aviso.
  - Erros do mês atual > erros do mês anterior → aviso.
  - Sem backup há mais de 30 dias → lembrete.
- Conquistas: primeiro lançamento; primeira meta criada; meta concluída; 7 dias seguidos sem erro
  (com pelo menos um lançamento no período); mês com menos erros que o anterior; 3 metas concluídas.

## Referências (pesquisa 2026-12-15)
- **Pierre** (CloudWalk): finanças por conversa, sem planilha; acha assinaturas esquecidas; compara meses; metas; alerta fora do padrão.
- **Tony** (otony.ai): lançamento por chat/áudio, categoriza sozinho; metas; assinaturas e contas futuras; offline; sem acesso ao banco.

Adaptações aprovadas:
- **Lançamento por conversa** no Início: campo "Diga o que aconteceu" ("gastei 35 no ifood", "recebi 1500 de salário",
  "paguei 12 de juros do cartão"). Parser local por regras (sem IA/servidor) extrai tipo, valor, categoria e
  tipo de erro sugerido; mostra uma prévia confirmável antes de salvar. Voz = ditado do teclado do iPhone.
- **Avisos como mensagens do assistente** (bolhas de chat) no Início, incluindo insight de comparação mensal por categoria
  (categoria com alta ≥30% vs mês anterior, mínimo R$ 50).
- Contas fixas incluem assinaturas (campo "é assinatura").

## Deixado para quem constrói
- Categorias padrão (Alimentação, Transporte, Moradia, Lazer, Saúde, Compras, Contas, Outros).
- Visual (tema escuro, cores), ícone.
