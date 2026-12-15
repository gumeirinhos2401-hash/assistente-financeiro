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
import { criarStorage } from '../js/store.js';

test('importState rejeita itens quebrados e não deixa passar', () => {
  const base = { version: 1, transacoes: [], metas: [], orcamentos: {}, contas: [], conquistas: {}, ultimoBackup: null };
  assert.equal(importState(JSON.stringify({ ...base, transacoes: [{ tipo: 'gasto', valor: 100 }] })).ok, false);
  assert.equal(importState(JSON.stringify({ ...base, transacoes: [{ id: 'a', tipo: 'x', valor: 100, categoria: 'Outros', data: '2026-12-01', descricao: '', erro: null }] })).ok, false);
  assert.equal(importState(JSON.stringify({ ...base, metas: [{ nome: 'x' }] })).ok, false);
  assert.equal(importState(JSON.stringify({ ...base, contas: [{ nome: 'x', valor: 10, dia: 40 }] })).ok, false);
});
test('loadState com itens quebrados guarda cópia e devolve padrão', () => {
  const st = memStorage({ 'af:state': JSON.stringify({ version: 1, transacoes: [{ x: 1 }], metas: [], orcamentos: {}, contas: [], conquistas: {} }) });
  assert.deepEqual(loadState(st), defaultState());
  assert.ok(st.data['af:state:invalido']);
});
test('criarStorage avisa quando localStorage não funciona', () => {
  const r = criarStorage({ get localStorage() { throw new Error('bloqueado'); } });
  assert.equal(r.persistente, false);
  r.storage.setItem('k', 'v');
  assert.equal(r.storage.getItem('k'), 'v');
  const ok = criarStorage({ localStorage: memStorage() });
  assert.equal(ok.persistente, true);
});
