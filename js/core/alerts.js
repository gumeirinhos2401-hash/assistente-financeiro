// Avisos do assistente, em ordem de gravidade.
import { formatBRL } from './money.js';
import { monthKey, prevMonth, nextMonth, daysBetween } from './dates.js';
import { resumoMes, gastosPorCategoria, vencimentoConta } from './stats.js';

const ORDEM = { perigo: 0, atencao: 1, info: 2 };

export function buildAlerts(state, hoje) {
  const mes = monthKey(hoje);
  const anterior = prevMonth(mes);
  const out = [];

  const gastos = gastosPorCategoria(state, mes);
  for (const [cat, limite] of Object.entries(state.orcamentos)) {
    if (!limite) continue;
    const usado = gastos[cat] ?? 0;
    const pct = Math.floor((usado / limite) * 100);
    if (usado >= limite) {
      out.push({ nivel: 'perigo', texto: `Você estourou o limite de ${cat}: ${formatBRL(usado)} de ${formatBRL(limite)}.` });
    } else if (usado * 100 >= limite * 80) {
      out.push({ nivel: 'atencao', texto: `Você já usou ${pct}% do limite de ${cat} (${formatBRL(usado)} de ${formatBRL(limite)}).` });
    }
  }

  for (const c of state.contas) {
    const pagas = c.pagas ?? [];
    const diasAtual = daysBetween(hoje, vencimentoConta(c, mes));
    // Vencimento deste mês ainda pendente (inclusive atrasado) ou, se já passou, o do mês que vem.
    const alvo = !pagas.includes(mes) ? mes : null;
    const proximo = nextMonth(mes);
    let mesConta = null, dias = null;
    if (alvo && diasAtual >= -7 && diasAtual <= 3) { mesConta = mes; dias = diasAtual; }
    else if (diasAtual < 0 && !pagas.includes(proximo)) {
      const d = daysBetween(hoje, vencimentoConta(c, proximo));
      if (d <= 3) { mesConta = proximo; dias = d; }
    }
    if (mesConta == null) continue;
    const quando = dias < 0 ? `venceu há ${-dias} ${dias === -1 ? 'dia' : 'dias'}`
      : dias === 0 ? 'vence hoje' : dias === 1 ? 'vence amanhã' : `vence em ${dias} dias`;
    out.push({
      nivel: dias <= 0 ? 'perigo' : 'atencao',
      texto: `A conta ${c.nome} ${quando} (${formatBRL(c.valor)}).`,
      acao: { tipo: 'pagar', contaId: c.id, mes: mesConta },
    });
  }

  const errosAgora = resumoMes(state, mes).erros;
  const errosAntes = resumoMes(state, anterior).erros;
  if (errosAntes > 0 && errosAgora > errosAntes) {
    out.push({ nivel: 'atencao', texto: `Seus erros este mês (${formatBRL(errosAgora)}) já passaram os do mês passado (${formatBRL(errosAntes)}).` });
  }

  const gastosAntes = gastosPorCategoria(state, anterior);
  for (const [cat, agora] of Object.entries(gastos)) {
    const antes = gastosAntes[cat] ?? 0;
    if (antes > 0 && agora - antes >= 5000 && agora >= antes * 1.3) {
      const pct = Math.round(((agora - antes) / antes) * 100);
      out.push({ nivel: 'info', texto: `Você gastou ${pct}% a mais em ${cat} que no mês passado.` });
    }
  }

  if (state.transacoes.length) {
    const primeira = state.transacoes.reduce((min, t) => (t.data < min ? t.data : min), state.transacoes[0].data);
    if (!state.ultimoBackup && daysBetween(primeira, hoje) >= 7) {
      out.push({ nivel: 'info', texto: 'Você ainda não fez nenhum backup. Vá em Ajustes > Exportar para não perder seus dados.' });
    } else if (state.ultimoBackup && daysBetween(state.ultimoBackup, hoje) > 30) {
      out.push({ nivel: 'info', texto: 'Faz tempo que você não faz backup. Vá em Ajustes > Exportar.' });
    }
  }

  return out.sort((a, b) => ORDEM[a.nivel] - ORDEM[b.nivel]);
}
