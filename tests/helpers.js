import { defaultState } from '../js/store.js';
let n = 0;
export const tx = (data, valor, extra = {}) => ({
  id: 't' + n++, tipo: 'gasto', valor, categoria: 'Outros', data, descricao: '', erro: null, ...extra,
});
export const estado = (over = {}) => ({ ...defaultState(), ...over });
