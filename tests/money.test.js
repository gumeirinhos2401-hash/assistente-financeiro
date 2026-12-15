import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseValor, formatBRL } from '../js/core/money.js';

test('parseValor aceita vírgula decimal', () => assert.equal(parseValor('35,50'), 3550));
test('parseValor aceita milhar com ponto e decimal com vírgula', () => assert.equal(parseValor('1.234,56'), 123456));
test('parseValor aceita prefixo R$', () => assert.equal(parseValor('R$ 35'), 3500));
test('parseValor aceita ponto decimal', () => assert.equal(parseValor('35.5'), 3550));
test('parseValor trata ponto + 3 dígitos como milhar', () => assert.equal(parseValor('1.234'), 123400));
test('parseValor rejeita vazio, texto e negativo', () => {
  assert.equal(parseValor(''), null);
  assert.equal(parseValor('abc'), null);
  assert.equal(parseValor('-5'), null);
  assert.equal(parseValor('0'), null);
});
test('formatBRL formata com milhar e centavos', () => {
  assert.equal(formatBRL(123456), 'R$ 1.234,56');
  assert.equal(formatBRL(5), 'R$ 0,05');
  assert.equal(formatBRL(-3500), '-R$ 35,00');
});
