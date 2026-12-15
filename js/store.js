// Estado do app, salvo no localStorage do aparelho.
export const STORAGE_KEY = 'af:state';

export function defaultState() {
  return { version: 1, transacoes: [], metas: [], orcamentos: {}, contas: [], conquistas: {}, ultimoBackup: null };
}

function isValid(s) {
  return !!s && typeof s === 'object' && s.version === 1 &&
    Array.isArray(s.transacoes) && Array.isArray(s.metas) && Array.isArray(s.contas) &&
    !!s.orcamentos && typeof s.orcamentos === 'object' && !Array.isArray(s.orcamentos) &&
    !!s.conquistas && typeof s.conquistas === 'object' && !Array.isArray(s.conquistas);
}

export function loadState(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    return isValid(s) ? { ...defaultState(), ...s } : defaultState();
  } catch {
    return defaultState();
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
