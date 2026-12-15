// Dinheiro sempre em centavos inteiros.

/** Converte texto digitado ("35,50", "1.234,56", "R$ 35", "35.5") em centavos. Inválido → null. */
export function parseValor(str) {
  if (typeof str !== 'string' && typeof str !== 'number') return null;
  let s = String(str).trim().replace(/^r\$\s*/i, '').replace(/\s+/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return null;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const cents = Math.round(parseFloat(s) * 100);
  return cents > 0 ? cents : null;
}

/** 123456 → "R$ 1.234,56" */
export function formatBRL(cents) {
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const reais = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cent = String(abs % 100).padStart(2, '0');
  return `${neg ? '-' : ''}R$ ${reais},${cent}`;
}
