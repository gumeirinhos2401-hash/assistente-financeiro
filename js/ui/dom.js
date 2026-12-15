// Pequenos ajudantes de DOM. Texto sempre via textContent (sem HTML injetado).
export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v; // só para SVG gerado pelo próprio app
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) {
    if (f == null || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

let toastBox;
export function toast(msg, tipo = 'ok') {
  toastBox ??= document.body.appendChild(h('div', { class: 'toasts', 'aria-live': 'polite' }));
  const t = h('div', { class: `toast toast-${tipo}` }, msg);
  toastBox.append(t);
  setTimeout(() => t.classList.add('sai'), tipo === 'erro' ? 5000 : 2600);
  setTimeout(() => t.remove(), tipo === 'erro' ? 5400 : 3000);
}

/** Painel que sobe de baixo. Devolve { fechar }. */
export function sheet(titulo, conteudo) {
  const fundo = h('div', { class: 'sheet-fundo' });
  const painel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo },
    h('div', { class: 'sheet-topo' },
      h('h2', {}, titulo),
      h('button', { class: 'btn-icone', 'aria-label': 'Fechar', onclick: () => fechar() }, '✕')),
    conteudo);
  let fechado = false;
  // Depois de fechar, ignora toques/envios repetidos (evita salvar duas vezes).
  const trava = (e) => { if (fechado) { e.preventDefault(); e.stopImmediatePropagation(); } };
  painel.addEventListener('submit', trava, true);
  painel.addEventListener('click', trava, true);
  const fechar = () => { if (fechado) return; fechado = true; painel.inert = true; fundo.classList.add('sai'); setTimeout(() => fundo.remove(), 200); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') fechar(); };
  fundo.addEventListener('click', (e) => { if (e.target === fundo) fechar(); });
  document.addEventListener('keydown', esc);
  fundo.append(painel);
  document.body.append(fundo);
  setTimeout(() => painel.querySelector('input:not([type=hidden]),select,button.btn')?.focus({ preventScroll: true }), 50);
  return { fechar };
}

export function confirmar(titulo, texto, rotuloSim = 'Confirmar', perigo = false) {
  return new Promise((resolve) => {
    let s;
    const fim = (v) => { s.fechar(); resolve(v); };
    s = sheet(titulo, h('div', { class: 'pilha' },
      h('p', { class: 'muted' }, texto),
      h('button', { class: `btn ${perigo ? 'btn-perigo' : 'btn-primario'}`, onclick: () => fim(true) }, rotuloSim),
      h('button', { class: 'btn btn-fantasma', onclick: () => fim(false) }, 'Cancelar')));
  });
}

export const campo = (rotulo, input, dica) =>
  h('label', { class: 'campo' }, h('span', { class: 'campo-rotulo' }, rotulo), input, dica && h('span', { class: 'campo-dica' }, dica));

export function seletorMes(key, aoMudar, { prevMonth, nextMonth, nomeMes }) {
  return h('div', { class: 'seletor-mes' },
    h('button', { class: 'btn-icone', 'aria-label': 'Mês anterior', onclick: () => aoMudar(prevMonth(key)) }, '‹'),
    h('span', {}, nomeMes(key)),
    h('button', { class: 'btn-icone', 'aria-label': 'Próximo mês', onclick: () => aoMudar(nextMonth(key)) }, '›'));
}

/** Como root.append, mas aceita listas e ignora null/false (igual ao h()). */
export const anexar = (root, ...filhos) =>
  root.append(...filhos.flat(Infinity).filter((f) => f != null && f !== false));
