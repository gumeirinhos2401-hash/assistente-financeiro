export const CATEGORIAS = ['Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Saúde', 'Compras', 'Contas', 'Salário', 'Outros'];
export const EMOJI_CATEGORIA = {
  'Alimentação': '🍽️', Transporte: '🚌', Moradia: '🏠', Lazer: '🎬', 'Saúde': '💊',
  Compras: '🛍️', Contas: '🧾', 'Salário': '💼', Outros: '📦',
};
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeMes = (key) => { const [y, m] = key.split('-'); return `${MESES[m - 1]} de ${y}`; };
export const mesCurto = (key) => MESES[key.split('-')[1] - 1].slice(0, 3);
export const dataBR = (d) => d.split('-').reverse().join('/');
