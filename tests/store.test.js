import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, loadState, saveState, exportState, importState, uid } from '../js/store.js';

const memStorage = (init = {}) => {
  const data = { ...init };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
};

test('defaultState tem a forma esperada', () => {
  assert.deepEqual(defaultState(), {
    version: 1, transacoes: [], metas: [], orcamentos: {}, contas: [], conquistas: {}, ultimoBackup: null,
  });
});
test('loadState com storage vazio devolve padrão', () => assert.deepEqual(loadState(memStorage()), defaultState()));
test('loadState com JSON quebrado devolve padrão', () =>
  assert.deepEqual(loadState(memStorage({ 'af:state': '{lixo' })), defaultState()));
test('loadState com storage que lança devolve padrão', () =>
  assert.deepEqual(loadState({ getItem() { throw new Error('bloqueado'); } }), defaultState()));
test('saveState grava e loadState lê de volta', () => {
  const st = memStorage();
  const s = defaultState(); s.orcamentos.Lazer = 10000;
  assert.equal(saveState(st, s), true);
  assert.deepEqual(loadState(st), s);
});
test('saveState devolve false se o storage lança (cheio/privado)', () =>
  assert.equal(saveState({ setItem() { throw new Error('QuotaExceeded'); } }, defaultState()), false));
test('importState rejeita JSON inválido', () => {
  const r = importState('xx');
  assert.equal(r.ok, false);
  assert.match(r.erro, /inválido/i);
});
test('importState rejeita versão/forma errada', () => {
  assert.equal(importState('{"version":2}').ok, false);
  assert.equal(importState('{"version":1,"transacoes":"x"}').ok, false);
});
test('export → import é ida e volta', () => {
  const s = defaultState();
  s.transacoes.push({ id: 'a', tipo: 'gasto', valor: 100, categoria: 'Outros', data: '2026-12-15', descricao: '', erro: null });
  const r = importState(exportState(s));
  assert.equal(r.ok, true);
  assert.deepEqual(r.state, s);
});
test('uid gera ids diferentes', () => assert.notEqual(uid(), uid()));
