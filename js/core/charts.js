// Gráficos SVG gerados como texto (sem biblioteca, funciona offline).
// Cores vêm do CSS (.chart .bar, .chart .rot, .chart .val) — texto nunca usa a cor da série.
import { formatBRL } from './money.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const W = 340;

/** Uma linha por item: rótulo em cima, barra embaixo, valor ao lado. Uma série → uma cor só. */
export function barrasHorizontais(itens) {
  const max = Math.max(0, ...itens.map((i) => i.valor));
  if (max === 0) {
    return `<svg class="chart" viewBox="0 0 ${W} 60" role="img" aria-label="Nenhum erro registrado">` +
      `<text class="vazio" x="${W / 2}" y="35" text-anchor="middle">Nenhum erro registrado 🎉</text></svg>`;
  }
  const linha = 46, barMax = W - 96;
  const corpo = itens.map((it, i) => {
    const y = i * linha;
    const w = Math.round((it.valor / max) * barMax * 10) / 10;
    const valor = formatBRL(it.valor);
    return `<g><title>${esc(it.rotulo)}: ${valor}</title>` +
      `<text class="rot" x="0" y="${y + 14}">${esc(it.rotulo)}</text>` +
      `<rect class="bar" x="0" y="${y + 22}" rx="3" height="14" width="${w}"/>` +
      `<text class="val" x="${w + 8}" y="${y + 34}">${valor}</text></g>`;
  }).join('');
  const h = itens.length * linha;
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="Erros por tipo">${corpo}</svg>`;
}

/** Colunas por mês; a última fica destacada e recebe o valor escrito (as outras têm title). */
export function barrasVerticais(itens, { destaqueUltimo = true } = {}) {
  const H = 170, base = 140, topo = 22;
  const max = Math.max(0, ...itens.map((i) => i.valor));
  const slot = W / itens.length, bw = Math.min(36, slot - 12);
  const corpo = itens.map((it, i) => {
    const ultimo = destaqueUltimo && i === itens.length - 1;
    const h = max ? Math.round(((it.valor / max) * (base - topo)) * 10) / 10 : 0;
    const x = Math.round((i * slot + (slot - bw) / 2) * 10) / 10;
    const cx = x + bw / 2;
    const valor = formatBRL(it.valor);
    return `<g><title>${esc(it.rotulo)}: ${valor}</title>` +
      `<rect class="hit" x="${i * slot}" y="0" width="${slot}" height="${H}" fill="transparent"/>` +
      `<rect class="bar${ultimo ? ' destaque' : ''}" x="${x}" y="${base - h}" rx="3" width="${bw}" height="${h}"/>` +
      (ultimo ? `<text class="val" x="${cx}" y="${base - h - 7}" text-anchor="middle">${valor}</text>` : '') +
      `<text class="rot" x="${cx}" y="${base + 20}" text-anchor="middle">${esc(it.rotulo)}</text></g>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Erros por mês">` +
    `<line class="eixo" x1="0" x2="${W}" y1="${base}" y2="${base}"/>${corpo}</svg>`;
}
