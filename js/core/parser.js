// Entende frases simples tipo "gastei 35 no ifood" sem IA, por palavras-chave.
import { parseValor } from './money.js';

const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const tem = (txt, palavras) => palavras.some((p) => new RegExp(`(^|[^a-z0-9])${p}([^a-z0-9]|$)`).test(txt));

const NUM = /(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/g;

const RECEITA = ['recebi', 'ganhei', 'salario', 'entrou', 'pix recebido'];

// [palavras, categoria, erro] — primeira regra que casar define a categoria.
const REGRAS = [
  [['juros', 'multa', 'atraso', 'rotativo'], 'Contas', 'juros'],
  [['ifood', 'rappi', 'delivery'], 'Alimentação', 'delivery'],
  [['mercado livre'], 'Compras', null],
  [['lanche', 'pizza', 'mercado', 'restaurante', 'almoco', 'jantar', 'padaria', 'cafe'], 'Alimentação', null],
  [['uber', '99', 'corrida', 'onibus', 'gasolina', 'combustivel', 'metro'], 'Transporte', null],
  [['aluguel', 'luz', 'agua', 'internet', 'condominio'], 'Moradia', null],
  [['netflix', 'spotify', 'assinatura', 'prime', 'disney', 'hbo', 'youtube'], 'Contas', null],
  [['cinema', 'bar', 'show', 'jogo', 'balada'], 'Lazer', null],
  [['farmacia', 'remedio', 'medico', 'dentista'], 'Saúde', null],
  [['roupa', 'tenis', 'shopee', 'amazon', 'shein', 'mercado livre'], 'Compras', null],
];

const IMPULSO = ['impulso', 'sem precisar', 'nem precisava', 'por impulso'];

/** → {tipo, valor, categoria, descricao, erro} ou null se não houver valor. */
export function parseFrase(texto) {
  const descricao = String(texto ?? '').trim();
  const norm = semAcento(descricao);
  const nums = [...norm.matchAll(NUM)];
  if (!nums.length) return null;
  // "99" é app de transporte quando há outro número na frase
  const escolhido = nums.length > 1 ? (nums.find((m) => m[1] !== '99') ?? nums[0]) : nums[0];
  const valor = parseValor(escolhido[1]);
  if (!valor) return null;
  const resto = norm.slice(0, escolhido.index) + ' ' + norm.slice(escolhido.index + escolhido[0].length);

  if (tem(resto, RECEITA)) {
    return { tipo: 'receita', valor, categoria: tem(resto, ['salario']) ? 'Salário' : 'Outros', descricao, erro: null };
  }
  let categoria = 'Outros';
  let erro = null;
  const regra = REGRAS.find(([palavras]) => tem(resto, palavras));
  if (regra) [, categoria, erro] = regra;
  if (!erro && tem(resto, IMPULSO)) erro = 'impulso';
  return { tipo: 'gasto', valor, categoria, descricao, erro };
}
