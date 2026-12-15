import { h, seletorMes, anexar } from './dom.js';
import { formatBRL } from '../core/money.js';
import { monthKey, prevMonth, nextMonth } from '../core/dates.js';
import { resumoMes, ROTULO_ERRO } from '../core/stats.js';
import { EMOJI_CATEGORIA, nomeMes, dataBR } from '../core/categorias.js';
import { abrirFormTransacao } from './form-transacao.js';

export function render(root, ctx) {
  ctx.mesLanc ??= monthKey(ctx.hoje);
  const mes = ctx.mesLanc;
  const r = resumoMes(ctx.state, mes);
  const doMes = ctx.state.transacoes.filter((t) => monthKey(t.data) === mes)
    .sort((a, b) => (a.data === b.data ? 0 : a.data < b.data ? 1 : -1));

  const porDia = new Map();
  for (const t of doMes) porDia.set(t.data, [...(porDia.get(t.data) ?? []), t]);

  const lista = doMes.length
    ? [...porDia].map(([dia, itens]) => h('section', { class: 'grupo-dia' },
        h('h3', {}, dia === ctx.hoje ? 'Hoje' : dataBR(dia)),
        h('ul', { class: 'lista' }, itens.map((t) => h('li', {},
          h('button', { class: 'item', onclick: () => abrirFormTransacao(ctx, t) },
            h('span', { class: 'item-icone', 'aria-hidden': 'true' }, EMOJI_CATEGORIA[t.categoria] ?? '📦'),
            h('span', { class: 'item-texto' },
              h('strong', {}, t.descricao || t.categoria),
              h('small', {}, t.categoria, t.erro && h('span', { class: 'tag-erro' }, ROTULO_ERRO[t.erro]))),
            h('span', { class: `num item-valor ${t.tipo === 'receita' ? 'positivo' : ''}` },
              (t.tipo === 'receita' ? '+' : '−') + formatBRL(t.valor))))))))
    : h('div', { class: 'vazio-tela' },
        h('p', {}, 'Nenhum lançamento em ', nomeMes(mes), '.'),
        h('button', { class: 'btn btn-primario', onclick: () => abrirFormTransacao(ctx) }, 'Adicionar lançamento'));

  anexar(root, 
    h('header', { class: 'tela-topo' }, h('h1', {}, 'Lançamentos'),
      h('button', { class: 'btn-redondo', 'aria-label': 'Novo lançamento', onclick: () => abrirFormTransacao(ctx) }, '+')),
    seletorMes(mes, (k) => { ctx.mesLanc = k; ctx.render(); }, { prevMonth, nextMonth, nomeMes }),
    h('div', { class: 'resumo-linha' },
      h('div', {}, h('span', { class: 'muted' }, 'Entrou'), h('strong', { class: 'num positivo' }, formatBRL(r.receitas))),
      h('div', {}, h('span', { class: 'muted' }, 'Saiu'), h('strong', { class: 'num' }, formatBRL(r.gastos))),
      h('div', {}, h('span', { class: 'muted' }, 'Saldo'), h('strong', { class: `num ${r.saldo < 0 ? 'negativo' : ''}` }, formatBRL(r.saldo)))),
    lista);
}
