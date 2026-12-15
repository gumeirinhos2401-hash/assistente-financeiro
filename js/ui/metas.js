import { h, sheet, campo, confirmar, anexar } from './dom.js';
import { formatBRL, parseValor } from '../core/money.js';
import { daysBetween } from '../core/dates.js';
import { CONQUISTAS } from '../core/achievements.js';
import { dataBR } from '../core/categorias.js';
import { uid } from '../store.js';

const valorCampo = (c) => (c ? (c / 100).toFixed(2).replace('.', ',') : '');

function formMeta(ctx, meta) {
  const nome = h('input', { type: 'text', value: meta?.nome ?? '', placeholder: 'Ex.: Viagem, notebook, reserva', maxlength: 40 });
  const alvo = h('input', { type: 'text', inputmode: 'decimal', value: valorCampo(meta?.alvo), placeholder: '0,00' });
  const prazo = h('input', { type: 'date', value: meta?.prazo ?? '' });
  const aviso = h('p', { class: 'form-erro', role: 'alert' });
  const salvar = (e) => {
    e.preventDefault();
    const v = parseValor(alvo.value);
    if (!nome.value.trim()) { aviso.textContent = 'Dê um nome para a meta.'; nome.focus(); return; }
    if (!v) { aviso.textContent = 'Digite quanto quer juntar, ex.: 1.500,00.'; alvo.focus(); return; }
    if (meta) {
      Object.assign(meta, { nome: nome.value.trim(), alvo: v, prazo: prazo.value || null });
      if (meta.guardado >= meta.alvo && !meta.concluidaEm) meta.concluidaEm = ctx.hoje;
    } else {
      ctx.state.metas.push({ id: uid(), nome: nome.value.trim(), alvo: v, guardado: 0, prazo: prazo.value || null, criadaEm: ctx.hoje, concluidaEm: null });
    }
    s.fechar();
    ctx.save(meta ? 'Meta atualizada' : 'Meta criada');
  };
  const excluir = async () => {
    if (!(await confirmar('Excluir meta?', `A meta ${meta.nome} e o progresso dela serão apagados.`, 'Excluir', true))) return;
    ctx.state.metas = ctx.state.metas.filter((m) => m.id !== meta.id);
    s.fechar();
    ctx.save('Meta excluída');
  };
  const s = sheet(meta ? 'Editar meta' : 'Nova meta', h('form', { class: 'pilha', onsubmit: salvar, novalidate: true },
    campo('Nome', nome), campo('Quanto quer juntar (R$)', alvo), campo('Prazo (opcional)', prazo),
    aviso,
    h('button', { type: 'submit', class: 'btn btn-primario' }, meta ? 'Salvar alterações' : 'Criar meta'),
    meta && h('button', { type: 'button', class: 'btn btn-fantasma perigo', onclick: excluir }, 'Excluir meta')));
}

function movimentar(ctx, meta, sinal) {
  const valor = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0,00' });
  const aviso = h('p', { class: 'form-erro', role: 'alert' });
  const ok = (e) => {
    e.preventDefault();
    const v = parseValor(valor.value);
    if (!v) { aviso.textContent = 'Digite um valor maior que zero.'; return; }
    if (sinal < 0 && v > meta.guardado) { aviso.textContent = `Você só tem ${formatBRL(meta.guardado)} nessa meta.`; return; }
    meta.guardado += sinal * v;
    let msg = sinal > 0 ? `${formatBRL(v)} guardado em ${meta.nome}` : `${formatBRL(v)} retirado de ${meta.nome}`;
    if (meta.guardado >= meta.alvo && !meta.concluidaEm) { meta.concluidaEm = ctx.hoje; msg = `🎉 Meta ${meta.nome} concluída!`; }
    s.fechar();
    ctx.save(msg);
  };
  const s = sheet(sinal > 0 ? `Guardar em ${meta.nome}` : `Retirar de ${meta.nome}`, h('form', { class: 'pilha', onsubmit: ok, novalidate: true },
    campo('Valor (R$)', valor), aviso,
    h('button', { type: 'submit', class: 'btn btn-primario' }, sinal > 0 ? 'Guardar' : 'Retirar')));
}

function cartaoMeta(ctx, m) {
  const pct = Math.min(100, Math.round((m.guardado / m.alvo) * 100));
  const falta = Math.max(0, m.alvo - m.guardado);
  let ritmo = null;
  if (!m.concluidaEm && m.prazo && falta > 0) {
    const dias = daysBetween(ctx.hoje, m.prazo);
    ritmo = dias <= 0 ? 'O prazo já passou. Que tal ajustar?'
      : `Guarde ${formatBRL(Math.ceil(falta / Math.max(1, dias / 30)))} por mês para chegar até ${dataBR(m.prazo)}.`;
  }
  return h('article', { class: `meta${m.concluidaEm ? ' concluida' : ''}` },
    h('div', { class: 'meta-topo' },
      h('h3', {}, m.concluidaEm ? '🏆 ' : '', m.nome),
      h('button', { class: 'btn-icone', 'aria-label': `Editar meta ${m.nome}`, onclick: () => formMeta(ctx, m) }, '✎')),
    h('p', { class: 'meta-valores' }, h('strong', { class: 'num' }, formatBRL(m.guardado)), h('span', { class: 'muted' }, ` de ${formatBRL(m.alvo)}`), h('span', { class: 'pct num' }, `${pct}%`)),
    h('div', { class: 'progresso', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': `Progresso de ${m.nome}` },
      h('div', { style: `width:${pct}%` })),
    m.concluidaEm ? h('p', { class: 'muted pequeno' }, `Concluída em ${dataBR(m.concluidaEm)}.`) : ritmo && h('p', { class: 'muted pequeno' }, ritmo),
    h('div', { class: 'acoes' },
      h('button', { class: 'btn-mini primario', onclick: () => movimentar(ctx, m, 1) }, 'Guardar'),
      m.guardado > 0 && h('button', { class: 'btn-mini', onclick: () => movimentar(ctx, m, -1) }, 'Retirar')));
}

export function render(root, ctx) {
  const metas = [...ctx.state.metas].sort((a, b) => (!!a.concluidaEm - !!b.concluidaEm));
  anexar(root, 
    h('header', { class: 'tela-topo' }, h('h1', {}, 'Metas'),
      h('button', { class: 'btn-redondo', 'aria-label': 'Nova meta', onclick: () => formMeta(ctx) }, '+')),
    metas.length ? h('div', { class: 'pilha' }, metas.map((m) => cartaoMeta(ctx, m)))
      : h('div', { class: 'vazio-tela' },
          h('p', {}, 'Para que você está juntando dinheiro? Crie uma meta e acompanhe cada real guardado.'),
          h('button', { class: 'btn btn-primario', onclick: () => formMeta(ctx) }, 'Criar primeira meta')),
    h('h2', { class: 'secao' }, 'Conquistas'),
    h('ul', { class: 'conquistas' }, CONQUISTAS.map((c) => {
      const quando = ctx.state.conquistas[c.id];
      return h('li', { class: quando ? 'ganha' : 'bloqueada' },
        h('span', { class: 'medalha', 'aria-hidden': 'true' }, quando ? c.emoji : '🔒'),
        h('strong', {}, c.nome),
        h('small', {}, quando ? `Ganha em ${dataBR(quando)}` : c.descricao));
    })));
}
