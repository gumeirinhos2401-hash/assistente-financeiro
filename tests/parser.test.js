import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFrase } from '../js/core/parser.js';

const pick = (r) => r && { tipo: r.tipo, valor: r.valor, categoria: r.categoria, erro: r.erro };

test('gasto no ifood vira delivery', () =>
  assert.deepEqual(pick(parseFrase('gastei 35 no ifood')), { tipo: 'gasto', valor: 3500, categoria: 'Alimentação', erro: 'delivery' }));
test('salário vira receita', () =>
  assert.deepEqual(pick(parseFrase('recebi 1500 de salário')), { tipo: 'receita', valor: 150000, categoria: 'Salário', erro: null }));
test('juros do cartão vira erro juros', () =>
  assert.deepEqual(pick(parseFrase('paguei 12,90 de juros do cartão')), { tipo: 'gasto', valor: 1290, categoria: 'Contas', erro: 'juros' }));
test('compra por impulso', () =>
  assert.deepEqual(pick(parseFrase('comprei tênis 300 por impulso')), { tipo: 'gasto', valor: 30000, categoria: 'Compras', erro: 'impulso' }));
test('uber sem erro', () =>
  assert.deepEqual(pick(parseFrase('uber 22')), { tipo: 'gasto', valor: 2200, categoria: 'Transporte', erro: null }));
test('frase sem valor devolve null', () => assert.equal(parseFrase('oi tudo bem'), null));
test('aceita R$ e "reais"', () => {
  assert.equal(parseFrase('mercado R$ 1.200,50').valor, 120050);
  assert.equal(parseFrase('gastei 20 reais na farmácia').categoria, 'Saúde');
});
test('pizza é alimentação mas não é erro', () =>
  assert.deepEqual(pick(parseFrase('pizza 60')), { tipo: 'gasto', valor: 6000, categoria: 'Alimentação', erro: null }));
test('99 como app de transporte não vira valor', () =>
  assert.deepEqual(pick(parseFrase('corrida 99 18,50')), { tipo: 'gasto', valor: 1850, categoria: 'Transporte', erro: null }));
test('sem palavra-chave vai para Outros e guarda descrição', () => {
  const r = parseFrase('  presente 80  ');
  assert.equal(r.categoria, 'Outros');
  assert.equal(r.descricao, 'presente 80');
});
test('mercado livre é Compras, não Alimentação', () =>
  assert.equal(parseFrase('mercado livre 89,90').categoria, 'Compras'));
