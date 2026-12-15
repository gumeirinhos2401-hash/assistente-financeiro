import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONQUISTAS, avaliarConquistas } from '../js/core/achievements.js';
import { tx, estado } from './helpers.js';

const HOJE = '2026-12-15';
const meta = (over = {}) => ({ id: 'm' + Math.random(), nome: 'Viagem', alvo: 100000, guardado: 0, prazo: null, criadaEm: '2026-12-01', concluidaEm: null, ...over });

test('catálogo tem as 6 conquistas do spec', () =>
  assert.deepEqual(CONQUISTAS.map((c) => c.id),
    ['primeiro-lancamento', 'primeira-meta', 'meta-concluida', 'semana-sem-erro', 'mes-melhor', 'tres-metas']));
test('estado vazio não desbloqueia nada', () => assert.deepEqual(avaliarConquistas(estado(), HOJE), []));
test('primeiro lançamento', () =>
  assert.deepEqual(avaliarConquistas(estado({ transacoes: [tx(HOJE, 100)] }), HOJE), ['primeiro-lancamento']));
test('conquista já desbloqueada não volta', () =>
  assert.deepEqual(avaliarConquistas(estado({ transacoes: [tx(HOJE, 100)], conquistas: { 'primeiro-lancamento': HOJE } }), HOJE), []));
test('meta criada e concluída', () => {
  const r = avaliarConquistas(estado({ metas: [meta({ concluidaEm: HOJE })] }), HOJE);
  assert.ok(r.includes('primeira-meta'));
  assert.ok(r.includes('meta-concluida'));
  assert.ok(!r.includes('tres-metas'));
});
test('três metas concluídas', () => {
  const r = avaliarConquistas(estado({ metas: [1, 2, 3].map(() => meta({ concluidaEm: HOJE })) }), HOJE);
  assert.ok(r.includes('tres-metas'));
});
test('semana sem erro: usa há 7+ dias e nenhum erro nos últimos 7', () => {
  const s = estado({ transacoes: [tx('2026-12-01', 100, { erro: 'impulso' }), tx('2026-12-12', 100)] });
  assert.ok(avaliarConquistas(s, HOJE).includes('semana-sem-erro'));
});
test('semana sem erro: falha com erro recente', () => {
  const s = estado({ transacoes: [tx('2026-12-01', 100), tx('2026-12-14', 100, { erro: 'delivery' })] });
  assert.ok(!avaliarConquistas(s, HOJE).includes('semana-sem-erro'));
});
test('semana sem erro: falha se começou a usar há menos de 7 dias', () => {
  const s = estado({ transacoes: [tx('2026-12-12', 100)] });
  assert.ok(!avaliarConquistas(s, HOJE).includes('semana-sem-erro'));
});
test('mês melhor: mês fechado com menos erros que o anterior', () => {
  const s = estado({ transacoes: [tx('2026-10-05', 9000, { erro: 'juros' }), tx('2026-11-05', 3000, { erro: 'juros' })] });
  assert.ok(avaliarConquistas(s, HOJE).includes('mes-melhor'));
});
test('mês melhor: não conta se piorou', () => {
  const s = estado({ transacoes: [tx('2026-10-05', 3000, { erro: 'juros' }), tx('2026-11-05', 9000, { erro: 'juros' })] });
  assert.ok(!avaliarConquistas(s, HOJE).includes('mes-melhor'));
});
