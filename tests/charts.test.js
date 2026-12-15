import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barrasHorizontais, barrasVerticais } from '../js/core/charts.js';

const larguras = (svg) => [...svg.matchAll(/class="bar[^"]*"[^>]*width="([\d.]+)"/g)].map((m) => Number(m[1]));

test('barrasHorizontais devolve svg com valor formatado', () => {
  const svg = barrasHorizontais([{ rotulo: 'Delivery demais', valor: 3500 }, { rotulo: 'Impulso', valor: 1000 }]);
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('R$ 35,00'));
  assert.ok(svg.includes('Delivery demais'));
});
test('maior barra horizontal tem a largura máxima', () => {
  const [a, b] = larguras(barrasHorizontais([{ rotulo: 'A', valor: 3500 }, { rotulo: 'B', valor: 1000 }]));
  assert.ok(a > b);
  assert.ok(Math.abs(b / a - 1000 / 3500) < 0.02);
});
test('tudo zero mostra mensagem de parabéns', () =>
  assert.ok(barrasHorizontais([{ rotulo: 'A', valor: 0 }]).includes('Nenhum erro')));
test('rótulos são escapados', () => {
  const svg = barrasHorizontais([{ rotulo: '<b>&"', valor: 100 }]);
  assert.ok(!svg.includes('<b>'));
  assert.ok(svg.includes('&lt;b&gt;&amp;&quot;'));
});
test('barrasVerticais destaca o último e rotula o último', () => {
  const svg = barrasVerticais([{ rotulo: 'jul', valor: 1000 }, { rotulo: 'ago', valor: 2500 }]);
  assert.ok(svg.startsWith('<svg'));
  assert.equal((svg.match(/bar destaque/g) || []).length, 1);
  assert.ok(svg.includes('R$ 25,00'));
  assert.ok(svg.includes('jul') && svg.includes('ago'));
});
test('barrasVerticais com zeros não quebra (sem NaN)', () =>
  assert.ok(!barrasVerticais([{ rotulo: 'a', valor: 0 }, { rotulo: 'b', valor: 0 }]).includes('NaN')));
