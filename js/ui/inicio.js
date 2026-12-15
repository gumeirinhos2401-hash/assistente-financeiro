import { h, anexar } from './dom.js';
import { formatBRL } from '../core/money.js';
import { monthKey } from '../core/dates.js';
import { resumoMes, ROTULO_ERRO } from '../core/stats.js';
import { buildAlerts } from '../core/alerts.js';
import { parseFrase } from '../core/parser.js';
import { abrirFormTransacao } from './form-transacao.js';
import { uid } from '../store.js';

const saudacao = () => { const hr = new Date().getHours(); return hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite'; };

const bolha = (de, ...conteudo) => h('div', { class: `bolha bolha-${de}` }, ...conteudo);

function bolhasDoAssistente(ctx) {
  const { state, hoje } = ctx;
  const out = [];
  if (!state.transacoes.length) {
    out.push(bolha('bot', 'Oi! Me conta o que aconteceu com seu dinheiro do jeito que você falaria. Por exemplo: ',
      h('em', {}, '“gastei 35 no ifood”'), ' ou ', h('em', {}, '“recebi 1500 de salário”'), '.'));
    out.push(bolha('bot', 'Dá pra usar o microfone do teclado também. Eu entendo o valor, a categoria e se foi um erro.'));
  }
  for (const a of buildAlerts(state, hoje)) {
    const conta = a.acao?.tipo === 'pagar' && state.contas.find((c) => c.id === a.acao.contaId);
    out.push(h('div', { class: `bolha bolha-bot nivel-${a.nivel}` },
      h('span', { class: 'nivel-icone', 'aria-hidden': 'true' }, a.nivel === 'perigo' ? '⛔' : a.nivel === 'atencao' ? '⚠️' : '💡'),
      h('span', {}, a.texto),
      conta && h('button', { class: 'btn-mini', onclick: () => { conta.pagas = [...(conta.pagas ?? []), a.acao.mes ?? monthKey(hoje)]; ctx.save(`${conta.nome} marcada como paga`); } }, 'Já paguei')));
  }
  const emAndamento = state.metas.filter((m) => !m.concluidaEm).slice(0, 2);
  for (const m of emAndamento) {
    const pct = Math.min(100, Math.round((m.guardado / m.alvo) * 100));
    out.push(bolha('bot', `Sua meta ${m.nome} está em ${pct}% (${formatBRL(m.guardado)} de ${formatBRL(m.alvo)}).`,
      h('div', { class: 'progresso mini', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
        h('div', { style: `width:${pct}%` }))));
  }
  if (state.transacoes.length && out.length === 0) {
    const r = resumoMes(state, monthKey(hoje));
    out.push(bolha('bot', r.erros
      ? `Tudo sob controle. Este mês os erros somam ${formatBRL(r.erros)}.`
      : 'Tudo sob controle, e nenhum erro registrado este mês. Continue assim!'));
  }
  return out;
}

function cartaoPrevia(ctx, msg) {
  const p = msg.previa;
  const salvar = () => {
    msg.usada = true;
    ctx.state.transacoes.push({ id: uid(), data: ctx.hoje, ...p });
    ctx.conversa.push({ de: 'bot', texto: `Anotado ✅ ${p.tipo === 'gasto' ? 'Gasto' : 'Entrada'} de ${formatBRL(p.valor)} em ${p.categoria}.` });
    ctx.save();
  };
  return h('div', { class: 'previa' },
    h('p', {}, 'Entendi assim:'),
    h('dl', {},
      h('dt', {}, 'Tipo'), h('dd', {}, p.tipo === 'gasto' ? 'Gasto' : 'Entrada'),
      h('dt', {}, 'Valor'), h('dd', { class: 'num' }, formatBRL(p.valor)),
      h('dt', {}, 'Categoria'), h('dd', {}, p.categoria),
      p.erro && [h('dt', {}, 'Erro'), h('dd', { class: 'tag-erro' }, ROTULO_ERRO[p.erro])]),
    h('div', { class: 'acoes' },
      h('button', { class: 'btn-mini primario', onclick: salvar }, 'Salvar'),
      h('button', { class: 'btn-mini', onclick: () => abrirFormTransacao(ctx, { ...p, depois: () => {
        msg.usada = true;
        ctx.conversa.push({ de: 'bot', texto: 'Anotado ✅ com os seus ajustes.' }); } }) }, 'Ajustar')));
}

export function render(root, ctx) {
  const mes = monthKey(ctx.hoje);
  const r = resumoMes(ctx.state, mes);

  const topo = h('header', { class: 'inicio-topo' },
    h('p', { class: 'muted' }, `${saudacao()}! Saldo do mês`),
    h('p', { class: `saldo num ${r.saldo < 0 ? 'negativo' : ''}` }, formatBRL(r.saldo)),
    h('div', { class: 'mini-stats' },
      h('div', {}, h('span', { class: 'muted' }, 'Entrou'), h('strong', { class: 'num positivo' }, formatBRL(r.receitas))),
      h('div', {}, h('span', { class: 'muted' }, 'Saiu'), h('strong', { class: 'num' }, formatBRL(r.gastos))),
      h('button', { class: 'stat-erro', onclick: () => ctx.go('erros') }, h('span', { class: 'muted' }, 'Erros'), h('strong', { class: 'num cor-erro' }, formatBRL(r.erros)))));

  const conversa = ctx.conversa.map((m) => m.de === 'eu' ? bolha('eu', m.texto)
    : m.previa ? (m.usada ? null : h('div', { class: 'bolha bolha-bot' }, cartaoPrevia(ctx, m)))
    : bolha('bot', m.texto));
  const fio = h('section', { class: 'fio', 'aria-label': 'Conversa com o assistente', 'aria-live': 'polite' }, bolhasDoAssistente(ctx), conversa);

  const entrada = h('input', { type: 'text', placeholder: 'Diga o que aconteceu…', enterkeyhint: 'send', autocomplete: 'off', 'aria-label': 'Diga o que aconteceu' });
  const enviar = (e) => {
    e.preventDefault();
    const texto = entrada.value.trim();
    if (!texto) return;
    ctx.conversa.push({ de: 'eu', texto });
    const p = parseFrase(texto);
    if (!p) ctx.conversa.push({ de: 'bot', texto: 'Não achei um valor nessa frase. Tente algo como “uber 22” ou “gastei 50 no mercado”.' });
    else ctx.conversa.push({ de: 'bot', previa: p, usada: false });
    ctx.render();
    requestAnimationFrame(() => { document.querySelector('.compositor input')?.focus(); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); });
  };
  const compositor = h('form', { class: 'compositor', onsubmit: enviar },
    h('button', { type: 'button', class: 'btn-redondo fantasma', 'aria-label': 'Novo lançamento manual', onclick: () => abrirFormTransacao(ctx) }, '+'),
    entrada,
    h('button', { type: 'submit', class: 'btn-redondo', 'aria-label': 'Enviar' }, '↑'));

  anexar(root, topo, fio, compositor);
}
