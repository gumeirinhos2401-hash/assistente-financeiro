import { h, seletorMes, anexar } from './dom.js';
import { formatBRL } from '../core/money.js';
import { monthKey, prevMonth, nextMonth } from '../core/dates.js';
import { resumoMes, errosPorTipo, errosPorMes, TIPOS_ERRO, ROTULO_ERRO } from '../core/stats.js';
import { barrasHorizontais, barrasVerticais } from '../core/charts.js';
import { nomeMes, mesCurto, dataBR, MESES } from '../core/categorias.js';

const DICAS = {
  delivery: 'Delivery é o seu maior vazamento. Cozinhar dois dias a mais por semana já faz diferença.',
  impulso: 'Compras por impulso lideram. Antes de comprar algo fora do plano, espere 24 horas.',
  juros: 'Juros e multas são dinheiro que some sem troco. Priorize pagar a fatura inteira e em dia.',
  assinatura: 'Assinaturas esquecidas pesam. Revise a lista em Ajustes e cancele o que você não usa.',
  outro: 'Anote na descrição o porquê de cada erro. Assim fica mais fácil achar o padrão.',
};

export function render(root, ctx) {
  ctx.mesErros ??= monthKey(ctx.hoje);
  const mes = ctx.mesErros;
  const anterior = prevMonth(mes);
  const total = resumoMes(ctx.state, mes).erros;
  const totalAntes = resumoMes(ctx.state, anterior).erros;
  const porTipo = errosPorTipo(ctx.state, mes);
  const itens = TIPOS_ERRO.map((id) => ({ id, rotulo: ROTULO_ERRO[id], valor: porTipo[id] })).sort((a, b) => b.valor - a.valor);
  const meses = errosPorMes(ctx.state, mes, 6).map((m) => ({ rotulo: mesCurto(m.mes), valor: m.total }));

  const diff = total - totalAntes;
  const nomeAnt = MESES[anterior.split('-')[1] - 1];
  const comparacao = totalAntes === 0 && total === 0 ? 'Nenhum erro neste mês nem no anterior.'
    : totalAntes === 0 ? `Em ${nomeAnt} não houve erros registrados.`
    : diff > 0 ? `${formatBRL(diff)} a mais que em ${nomeAnt}.`
    : diff < 0 ? `${formatBRL(-diff)} a menos que em ${nomeAnt}. Boa!`
    : `Igual a ${nomeAnt}.`;

  const lista = ctx.state.transacoes.filter((t) => t.tipo === 'gasto' && t.erro && monthKey(t.data) === mes)
    .sort((a, b) => b.valor - a.valor);

  anexar(root, 
    h('header', { class: 'tela-topo' }, h('h1', {}, 'Meus erros')),
    seletorMes(mes, (k) => { ctx.mesErros = k; ctx.render(); }, { prevMonth, nextMonth, nomeMes }),
    h('section', { class: 'cartao destaque-erro' },
      h('p', { class: 'muted' }, 'Dinheiro perdido em erros'),
      h('p', { class: 'grande num' }, formatBRL(total)),
      h('p', { class: `pequeno ${diff > 0 && totalAntes > 0 ? 'cor-erro' : diff < 0 ? 'positivo' : 'muted'}` }, comparacao)),
    total > 0 && h('p', { class: 'dica' }, '💡 ', DICAS[itens[0].id]),
    h('section', { class: 'cartao' }, h('h2', {}, 'Por tipo'), h('div', { class: 'grafico', html: barrasHorizontais(itens) })),
    h('section', { class: 'cartao' }, h('h2', {}, 'Últimos 6 meses'), h('div', { class: 'grafico', html: barrasVerticais(meses) })),
    h('section', { class: 'cartao' },
      h('h2', {}, `Erros de ${nomeMes(mes)}`),
      lista.length ? h('table', { class: 'tabela' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Data'), h('th', {}, 'Tipo'), h('th', { class: 'dir' }, 'Valor'))),
        h('tbody', {}, lista.map((t) => h('tr', {},
          h('td', {}, dataBR(t.data).slice(0, 5)),
          h('td', {}, ROTULO_ERRO[t.erro], t.descricao && h('small', {}, t.descricao)),
          h('td', { class: 'dir num' }, formatBRL(t.valor))))))
        : h('p', { class: 'muted' }, 'Nada por aqui. Quando um gasto for um erro, marque “Foi um erro?” ao lançar.')));
}
