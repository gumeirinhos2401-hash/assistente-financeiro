import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumoMes, errosPorTipo, errosPorMes, gastosPorCategoria, vencimentoConta } from '../js/core/stats.js';
import { tx, estado } from './helpers.js';

const s = estado({ transacoes: [
  tx('2026-12-01', 200000, { tipo: 'receita', categoria: 'Salário' }),
  tx('2026-12-02', 5000, { categoria: 'Alimentação', erro: 'delivery' }),
  tx('2026-12-03', 3000, { categoria: 'Transporte' }),
  tx('2026-11-10', 1000, { erro: 'juros' }),
] });

test('resumoMes soma receitas, gastos, saldo e erros do mês', () =>
  assert.deepEqual(resumoMes(s, '2026-12'), { receitas: 200000, gastos: 8000, saldo: 192000, erros: 5000 }));
test('errosPorTipo zera tipos sem erro', () =>
  assert.deepEqual(errosPorTipo(s, '2026-12'), { impulso: 0, juros: 0, delivery: 5000, assinatura: 0, outro: 0 }));
test('errosPorMes devolve 6 meses', () => {
  const r = errosPorMes(s, '2026-12');
  assert.equal(r.length, 6);
  assert.deepEqual(r.slice(-2), [{ mes: '2026-11', total: 1000 }, { mes: '2026-12', total: 5000 }]);
});
test('gastosPorCategoria ignora receitas', () =>
  assert.deepEqual(gastosPorCategoria(s, '2026-12'), { 'Alimentação': 5000, Transporte: 3000 }));
test('vencimentoConta limita ao último dia do mês', () => {
  assert.equal(vencimentoConta({ dia: 31 }, '2026-02'), '2026-02-28');
  assert.equal(vencimentoConta({ dia: 5 }, '2026-12'), '2026-12-05');
});
