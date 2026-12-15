// Estado do app, salvo no localStorage do aparelho.
export const STORAGE_KEY = 'af:state';

export function defaultState() {
  return { version: 1, transacoes: [], metas: [], orcamentos: {}, contas: [], conquistas: {}, ultimoBackup: null };
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const ERROS = [null, 'impulso', 'juros', 'delivery', 'assinatura', 'outro'];
const centavos = (v) => Number.isInteger(v) && v >= 0;
const texto = (v) => typeof v === 'string';
const transacaoOk = (t) => t && texto(t.id) && ['gasto', 'receita'].includes(t.tipo) && centavos(t.valor) && t.valor > 0 &&
  texto(t.categoria) && texto(t.data) && DATA.test(t.data) && (t.descricao == null || texto(t.descricao)) && ERROS.includes(t.erro ?? null);
const metaOk = (m) => m && texto(m.id) && texto(m.nome) && centavos(m.alvo) && m.alvo > 0 && centavos(m.guardado) &&
  (m.prazo == null || DATA.test(m.prazo)) && (m.concluidaEm == null || DATA.test(m.concluidaEm));
const contaOk = (c) => c && texto(c.id) && texto(c.nome) && centavos(c.valor) && Number.isInteger(c.dia) && c.dia >= 1 && c.dia <= 31 &&
  (c.pagas == null || Array.isArray(c.pagas));

function isValid(s) {
  return !!s && typeof s === 'object' && s.version === 1 &&
    Array.isArray(s.transacoes) && Array.isArray(s.metas) && Array.isArray(s.contas) &&
    !!s.orcamentos && typeof s.orcamentos === 'object' && !Array.isArray(s.orcamentos) &&
    !!s.conquistas && typeof s.conquistas === 'object' && !Array.isArray(s.conquistas) &&
    s.transacoes.every(transacaoOk) && s.metas.every(metaOk) && s.contas.every(contaOk) &&
    Object.values(s.orcamentos).every(centavos);
}

export function loadState(storage) {
  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    if (isValid(s)) return { ...defaultState(), ...s };
  } catch { /* cai abaixo */ }
  // Dados ilegíveis: guarda uma cópia antes que o próximo save sobrescreva.
  if (raw) { try { storage.setItem(STORAGE_KEY + ':invalido', raw); } catch { /* sem espaço */ } }
  return defaultState();
}

/** Usa o localStorage do navegador; se estiver bloqueado, usa memória e avisa (persistente: false). */
export function criarStorage(win) {
  try {
    const s = win.localStorage;
    s.setItem('af:teste', '1');
    s.removeItem?.('af:teste');
    return { storage: s, persistente: true };
  } catch {
    const m = {};
    return { storage: { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }, persistente: false };
  }
}

export function saveState(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const exportState = (state) => JSON.stringify(state, null, 2);

export function importState(json) {
  let s;
  try { s = JSON.parse(json); } catch { return { ok: false, erro: 'Arquivo inválido: não é um backup do app.' }; }
  if (!isValid(s)) return { ok: false, erro: 'Arquivo inválido: formato de backup não reconhecido.' };
  return { ok: true, state: { ...defaultState(), ...s } };
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
