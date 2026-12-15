import { h, sheet, campo, confirmar } from './dom.js';
import { parseValor, formatBRL } from '../core/money.js';
import { TIPOS_ERRO, ROTULO_ERRO } from '../core/stats.js';
import { CATEGORIAS } from '../core/categorias.js';
import { uid } from '../store.js';

const valorParaCampo = (c) => (c ? (c / 100).toFixed(2).replace('.', ',') : '');

/** Abre o formulário de lançamento. `inicial` pode ser parcial (vindo do parser) ou uma transação existente. */
export function abrirFormTransacao(ctx, inicial = {}) {
  const existente = inicial.id && ctx.state.transacoes.find((t) => t.id === inicial.id);
  const t = { tipo: 'gasto', valor: 0, categoria: 'Outros', data: ctx.hoje, descricao: '', erro: null, ...inicial };

  let tipo = t.tipo;
  let erro = t.erro;
  const valor = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0,00', value: valorParaCampo(t.valor), autocomplete: 'off' });
  const categoria = h('select', {}, CATEGORIAS.map((c) => h('option', { value: c, selected: c === t.categoria }, c)));
  const data = h('input', { type: 'date', value: t.data, required: true });
  const descricao = h('input', { type: 'text', placeholder: 'Ex.: almoço com a turma', value: t.descricao, maxlength: 80 });
  const aviso = h('p', { class: 'form-erro', role: 'alert' });

  const chipsErro = h('div', { class: 'chips' });
  const blocoErro = h('div', { class: 'bloco-erro' });
  const toggle = h('input', { type: 'checkbox', checked: !!erro, role: 'switch' });

  const desenharErro = () => {
    blocoErro.hidden = tipo !== 'gasto';
    chipsErro.hidden = !toggle.checked;
    chipsErro.replaceChildren(...TIPOS_ERRO.map((id) =>
      h('button', { type: 'button', class: `chip${erro === id ? ' ativo' : ''}`, 'aria-pressed': String(erro === id),
        onclick: () => { erro = id; desenharErro(); } }, ROTULO_ERRO[id])));
  };
  toggle.addEventListener('change', () => { erro = toggle.checked ? (erro ?? 'impulso') : null; desenharErro(); });
  blocoErro.append(
    h('label', { class: 'linha-toggle' }, h('span', {}, 'Foi um erro?', h('small', {}, 'Gasto que você se arrepende ou que dava pra evitar')), toggle),
    chipsErro);

  const segmento = h('div', { class: 'segmento', role: 'radiogroup' });
  const desenharTipo = () => segmento.replaceChildren(...['gasto', 'receita'].map((op) =>
    h('button', { type: 'button', role: 'radio', 'aria-checked': String(tipo === op), class: tipo === op ? 'ativo' : '',
      onclick: () => { tipo = op; if (op === 'receita') { erro = null; toggle.checked = false; } desenharTipo(); desenharErro(); } },
    op === 'gasto' ? 'Gasto' : 'Entrada')));
  desenharTipo();
  desenharErro();

  const salvar = (e) => {
    e.preventDefault();
    const v = parseValor(valor.value);
    if (!v) { aviso.textContent = 'Digite um valor maior que zero, ex.: 35,90.'; valor.focus(); return; }
    if (!data.value) { aviso.textContent = 'Escolha a data.'; return; }
    const nova = { id: existente?.id ?? uid(), tipo, valor: v, categoria: categoria.value, data: data.value,
      descricao: descricao.value.trim(), erro: tipo === 'gasto' ? erro : null };
    if (existente) Object.assign(existente, nova); else ctx.state.transacoes.push(nova);
    s.fechar();
    inicial.depois?.(nova);
    ctx.save(existente ? 'Lançamento atualizado' : `${tipo === 'gasto' ? 'Gasto' : 'Entrada'} de ${formatBRL(v)} salvo`);
  };

  const excluir = async () => {
    if (!(await confirmar('Excluir lançamento?', `${formatBRL(existente.valor)} em ${existente.categoria} será apagado.`, 'Excluir', true))) return;
    ctx.state.transacoes = ctx.state.transacoes.filter((x) => x.id !== existente.id);
    s.fechar();
    ctx.save('Lançamento excluído');
  };

  const form = h('form', { class: 'pilha', onsubmit: salvar, novalidate: true },
    segmento,
    campo('Valor (R$)', valor),
    h('div', { class: 'duas-col' }, campo('Categoria', categoria), campo('Data', data)),
    campo('Descrição', descricao),
    blocoErro,
    aviso,
    h('button', { type: 'submit', class: 'btn btn-primario' }, existente ? 'Salvar alterações' : 'Salvar lançamento'),
    existente && h('button', { type: 'button', class: 'btn btn-fantasma perigo', onclick: excluir }, 'Excluir lançamento'));

  const s = sheet(existente ? 'Editar lançamento' : 'Novo lançamento', form);
}
