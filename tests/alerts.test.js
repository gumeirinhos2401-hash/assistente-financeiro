import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAlerts } from '../js/core/alerts.js';
import { tx, estado } from './helpers.js';

const HOJE = '2026-12-15';
const so = (alerts, re) => alerts.filter((a) => re.test(a.texto));

test('orçamento em 85% gera atenção', () => {
  const s = estado({ ultimoBackup: HOJE, orcamentos: { 'Alimentação': 50000 }, transacoes: [tx('2026-12-02', 42500, { categoria: 'Alimentação' })] });
  const [a] = so(buildAlerts(s, HOJE), /limite de Alimentação/);
  assert.equal(a.nivel, 'atencao');
  assert.match(a.texto, /85%.*R\$ 425,00 de R\$ 500,00/);
});
test('orçamento em 100% gera perigo', () => {
  const s = estado({ ultimoBackup: HOJE, orcamentos: { Lazer: 10000 }, transacoes: [tx('2026-12-02', 12000, { categoria: 'Lazer' })] });
  assert.equal(so(buildAlerts(s, HOJE), /Lazer/)[0].nivel, 'perigo');
});
test('conta vencendo em 2 dias gera aviso com ação de pagar', () => {
  const s = estado({ ultimoBackup: HOJE, contas: [{ id: 'c1', nome: 'Netflix', valor: 3990, dia: 17, assinatura: true, pagas: [] }] });
  const [a] = so(buildAlerts(s, HOJE), /Netflix/);
  assert.match(a.texto, /vence em 2 dias \(R\$ 39,90\)/);
  assert.deepEqual(a.acao, { tipo: 'pagar', contaId: 'c1' });
});
test('conta vencendo hoje é perigo', () => {
  const s = estado({ ultimoBackup: HOJE, contas: [{ id: 'c1', nome: 'Luz', valor: 100, dia: 15, assinatura: false, pagas: [] }] });
  const [a] = so(buildAlerts(s, HOJE), /Luz/);
  assert.equal(a.nivel, 'perigo');
  assert.match(a.texto, /vence hoje/);
});
test('conta já paga no mês não avisa', () => {
  const s = estado({ ultimoBackup: HOJE, contas: [{ id: 'c1', nome: 'Netflix', valor: 3990, dia: 17, assinatura: true, pagas: ['2026-12'] }] });
  assert.equal(so(buildAlerts(s, HOJE), /Netflix/).length, 0);
});
test('conta longe do vencimento não avisa', () => {
  const s = estado({ ultimoBackup: HOJE, contas: [{ id: 'c1', nome: 'Aluguel', valor: 100, dia: 28, assinatura: false, pagas: [] }] });
  assert.equal(so(buildAlerts(s, HOJE), /Aluguel/).length, 0);
});
test('erros de janeiro maiores que dezembro do ano anterior', () => {
  const s = estado({ ultimoBackup: '2027-01-10', transacoes: [
    tx('2026-12-05', 8000, { erro: 'delivery' }), tx('2027-01-05', 12000, { erro: 'impulso' }),
  ] });
  const [a] = so(buildAlerts(s, '2027-01-10'), /erros este mês/);
  assert.equal(a.nivel, 'atencao');
  assert.match(a.texto, /R\$ 120,00.*R\$ 80,00/);
});
test('categoria 40% maior que mês passado gera info', () => {
  const s = estado({ ultimoBackup: HOJE, transacoes: [
    tx('2026-11-05', 20000, { categoria: 'Alimentação' }), tx('2026-12-05', 28000, { categoria: 'Alimentação' }),
  ] });
  const [a] = so(buildAlerts(s, HOJE), /40% a mais em Alimentação/);
  assert.equal(a.nivel, 'info');
});
test('alta pequena (< R$ 50) não gera info', () => {
  const s = estado({ ultimoBackup: HOJE, transacoes: [
    tx('2026-11-05', 1000, { categoria: 'Lazer' }), tx('2026-12-05', 3000, { categoria: 'Lazer' }),
  ] });
  assert.equal(so(buildAlerts(s, HOJE), /a mais em Lazer/).length, 0);
});
test('lembrete de backup quando nunca fez e usa há 7+ dias', () => {
  const s = estado({ transacoes: [tx('2026-12-05', 100)] });
  const [a] = so(buildAlerts(s, HOJE), /backup/);
  assert.match(a.texto, /ainda não fez nenhum backup/);
});
test('sem lembrete de backup no começo do uso (menos de 7 dias)', () => {
  const s = estado({ transacoes: [tx('2026-12-14', 100)] });
  assert.equal(so(buildAlerts(s, HOJE), /backup/).length, 0);
});
test('sem lembrete de backup com backup recente ou estado vazio', () => {
  assert.equal(so(buildAlerts(estado(), HOJE), /backup/).length, 0);
  assert.equal(so(buildAlerts(estado({ ultimoBackup: '2026-12-01', transacoes: [tx('2026-12-05', 100)] }), HOJE), /backup/).length, 0);
  assert.equal(so(buildAlerts(estado({ ultimoBackup: '2026-11-01', transacoes: [tx('2026-12-05', 100)] }), HOJE), /backup/).length, 1);
});
