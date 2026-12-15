import { monthKey, lastMonths, daysInMonth } from './dates.js';

export const TIPOS_ERRO = ['impulso', 'juros', 'delivery', 'assinatura', 'outro'];
export const ROTULO_ERRO = {
  impulso: 'Impulso', juros: 'Juros/multa', delivery: 'Delivery demais', assinatura: 'Assinatura esquecida', outro: 'Outro',
};

const doMes = (state, key) => state.transacoes.filter((t) => monthKey(t.data) === key);

export function resumoMes(state, key) {
  let receitas = 0, gastos = 0, erros = 0;
  for (const t of doMes(state, key)) {
    if (t.tipo === 'receita') receitas += t.valor;
    else { gastos += t.valor; if (t.erro) erros += t.valor; }
  }
  return { receitas, gastos, saldo: receitas - gastos, erros };
}

export function errosPorTipo(state, key) {
  const out = Object.fromEntries(TIPOS_ERRO.map((t) => [t, 0]));
  for (const t of doMes(state, key)) {
    if (t.tipo === 'gasto' && t.erro) out[t.erro in out ? t.erro : 'outro'] += t.valor;
  }
  return out;
}

export const errosPorMes = (state, key, n = 6) =>
  lastMonths(key, n).map((mes) => ({ mes, total: resumoMes(state, mes).erros }));

export function gastosPorCategoria(state, key) {
  const out = {};
  for (const t of doMes(state, key)) {
    if (t.tipo === 'gasto') out[t.categoria] = (out[t.categoria] ?? 0) + t.valor;
  }
  return out;
}

export function vencimentoConta(conta, key) {
  const dia = Math.min(Math.max(1, conta.dia), daysInMonth(key));
  return `${key}-${String(dia).padStart(2, '0')}`;
}
