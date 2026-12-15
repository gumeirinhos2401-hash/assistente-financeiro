// Conquistas (medalhas) desbloqueadas por comportamento.
import { monthKey, prevMonth, addDays, daysBetween } from './dates.js';
import { resumoMes } from './stats.js';

export const CONQUISTAS = [
  { id: 'primeiro-lancamento', emoji: '✍️', nome: 'Primeiro passo', descricao: 'Fez o primeiro lançamento.' },
  { id: 'primeira-meta', emoji: '🎯', nome: 'Sonhador', descricao: 'Criou a primeira meta.' },
  { id: 'meta-concluida', emoji: '🏆', nome: 'Meta batida', descricao: 'Concluiu uma meta.' },
  { id: 'semana-sem-erro', emoji: '🛡️', nome: 'Semana limpa', descricao: '7 dias seguidos sem nenhum erro.' },
  { id: 'mes-melhor', emoji: '📉', nome: 'Evoluindo', descricao: 'Fechou um mês com menos erros que o anterior.' },
  { id: 'tres-metas', emoji: '👑', nome: 'Imparável', descricao: 'Concluiu 3 metas.' },
];

const REGRAS = {
  'primeiro-lancamento': (s) => s.transacoes.length > 0,
  'primeira-meta': (s) => s.metas.length > 0,
  'meta-concluida': (s) => s.metas.some((m) => m.concluidaEm),
  'tres-metas': (s) => s.metas.filter((m) => m.concluidaEm).length >= 3,
  'semana-sem-erro': (s, hoje) => {
    if (!s.transacoes.length) return false;
    const primeira = s.transacoes.reduce((min, t) => (t.data < min ? t.data : min), s.transacoes[0].data);
    if (daysBetween(primeira, hoje) < 7) return false;
    const inicio = addDays(hoje, -6);
    const semana = s.transacoes.filter((t) => t.data >= inicio && t.data <= hoje);
    return semana.length > 0 && !semana.some((t) => t.tipo === 'gasto' && t.erro);
  },
  'mes-melhor': (s, hoje) => {
    const fechado = prevMonth(monthKey(hoje));
    const retrasado = prevMonth(fechado);
    const usouNoMes = s.transacoes.some((t) => monthKey(t.data) === fechado);
    const antes = resumoMes(s, retrasado).erros;
    return usouNoMes && antes > 0 && resumoMes(s, fechado).erros < antes;
  },
};

/** Ids das conquistas que acabaram de ser desbloqueadas. */
export const avaliarConquistas = (state, hoje) =>
  CONQUISTAS.map((c) => c.id).filter((id) => !state.conquistas[id] && REGRAS[id](state, hoje));
