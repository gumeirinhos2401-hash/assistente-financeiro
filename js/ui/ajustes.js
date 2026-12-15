import { h, sheet, campo, confirmar, toast, anexar } from './dom.js';
import { formatBRL, parseValor } from '../core/money.js';
import { monthKey } from '../core/dates.js';
import { CATEGORIAS } from '../core/categorias.js';
import { exportState, importState, defaultState, uid } from '../store.js';

const valorCampo = (c) => (c ? (c / 100).toFixed(2).replace('.', ',') : '');

function formConta(ctx, conta) {
  const nome = h('input', { type: 'text', value: conta?.nome ?? '', placeholder: 'Ex.: Netflix, aluguel, luz', maxlength: 40 });
  const valor = h('input', { type: 'text', inputmode: 'decimal', value: valorCampo(conta?.valor), placeholder: '0,00' });
  const dia = h('input', { type: 'number', inputmode: 'numeric', min: 1, max: 31, value: conta?.dia ?? '', placeholder: '1 a 31' });
  const assinatura = h('input', { type: 'checkbox', checked: !!conta?.assinatura, role: 'switch' });
  const aviso = h('p', { class: 'form-erro', role: 'alert' });
  const salvar = (e) => {
    e.preventDefault();
    const v = parseValor(valor.value);
    const d = Number(dia.value);
    if (!nome.value.trim()) { aviso.textContent = 'Dê um nome para a conta.'; return; }
    if (!v) { aviso.textContent = 'Digite o valor da conta.'; return; }
    if (!Number.isInteger(d) || d < 1 || d > 31) { aviso.textContent = 'O dia do vencimento vai de 1 a 31.'; return; }
    const dados = { nome: nome.value.trim(), valor: v, dia: d, assinatura: assinatura.checked };
    if (conta) Object.assign(conta, dados); else ctx.state.contas.push({ id: uid(), pagas: [], ...dados });
    s.fechar();
    ctx.save(conta ? 'Conta atualizada' : 'Conta adicionada');
  };
  const excluir = async () => {
    if (!(await confirmar('Excluir conta?', `${conta.nome} sai da lista e para de gerar avisos.`, 'Excluir', true))) return;
    ctx.state.contas = ctx.state.contas.filter((c) => c.id !== conta.id);
    s.fechar();
    ctx.save('Conta excluída');
  };
  const s = sheet(conta ? 'Editar conta' : 'Nova conta ou assinatura', h('form', { class: 'pilha', onsubmit: salvar, novalidate: true },
    campo('Nome', nome),
    h('div', { class: 'duas-col' }, campo('Valor (R$)', valor), campo('Vence no dia', dia, 'Se o mês for mais curto, conta o último dia.')),
    h('label', { class: 'linha-toggle' }, h('span', {}, 'É uma assinatura', h('small', {}, 'Streaming, apps, academia…')), assinatura),
    aviso,
    h('button', { type: 'submit', class: 'btn btn-primario' }, conta ? 'Salvar alterações' : 'Adicionar conta'),
    conta && h('button', { type: 'button', class: 'btn btn-fantasma perigo', onclick: excluir }, 'Excluir conta')));
}

function baixar(arquivo) {
  const url = URL.createObjectURL(arquivo);
  const a = h('a', { href: url, download: arquivo.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportar(ctx) {
  const arquivo = new File([exportState(ctx.state)], `assistente-financeiro-${ctx.hoje}.json`, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo], title: 'Backup do Assistente Financeiro' });
      } catch (e) {
        if (e?.name === 'AbortError') return; // a pessoa cancelou
        baixar(arquivo);
      }
    } else {
      baixar(arquivo);
    }
    ctx.state.ultimoBackup = ctx.hoje;
    ctx.save('Backup exportado. Guarde o arquivo em Arquivos ou no iCloud.');
  } catch {
    toast('Não consegui exportar. Tente de novo.', 'erro');
  }
}

function importar(ctx) {
  const input = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  input.addEventListener('change', async () => {
    const f = input.files?.[0];
    input.remove();
    if (!f) return;
    const r = importState(await f.text());
    if (!r.ok) { toast(r.erro, 'erro'); return; }
    const ok = await confirmar('Importar backup?', `O arquivo tem ${r.state.transacoes.length} lançamentos e ${r.state.metas.length} metas. Os dados atuais deste aparelho serão substituídos.`, 'Substituir dados', true);
    if (!ok) return;
    ctx.state = r.state;
    ctx.save('Backup importado');
  });
  document.body.append(input);
  input.click();
}

async function apagarTudo(ctx) {
  if (!(await confirmar('Apagar todos os dados?', 'Lançamentos, metas, contas e conquistas serão apagados deste aparelho.', 'Continuar', true))) return;
  if (!(await confirmar('Tem certeza mesmo?', 'Não dá para desfazer. Se quiser guardar uma cópia, exporte um backup antes.', 'Apagar tudo', true))) return;
  ctx.state = defaultState();
  ctx.conversa.length = 0;
  ctx.save('Todos os dados foram apagados');
}

export function render(root, ctx) {
  const mes = monthKey(ctx.hoje);
  const limites = h('ul', { class: 'lista limites' }, CATEGORIAS.filter((c) => c !== 'Salário').map((cat) => {
    const input = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Sem limite', value: valorCampo(ctx.state.orcamentos[cat]), 'aria-label': `Limite mensal de ${cat}` });
    input.addEventListener('change', () => {
      const txt = input.value.trim();
      if (!txt) { delete ctx.state.orcamentos[cat]; ctx.save(`Limite de ${cat} removido`); return; }
      const v = parseValor(txt);
      if (!v) { toast('Valor inválido. Use algo como 500 ou 500,00.', 'erro'); input.value = valorCampo(ctx.state.orcamentos[cat]); return; }
      ctx.state.orcamentos[cat] = v;
      ctx.save(`Limite de ${cat}: ${formatBRL(v)} por mês`);
    });
    return h('li', { class: 'linha-limite' }, h('span', {}, cat), input);
  }));

  const contas = [...ctx.state.contas].sort((a, b) => a.dia - b.dia);
  const listaContas = contas.length ? h('ul', { class: 'lista' }, contas.map((c) => {
    const paga = c.pagas?.includes(mes);
    return h('li', {}, h('div', { class: 'item' },
      h('button', { class: 'item-texto link', onclick: () => formConta(ctx, c) },
        h('strong', {}, c.nome, c.assinatura && h('span', { class: 'tag' }, 'assinatura')),
        h('small', {}, `Dia ${c.dia} • ${formatBRL(c.valor)}`)),
      h('button', { class: `btn-mini ${paga ? 'feito' : ''}`, 'aria-pressed': String(!!paga), onclick: () => {
        c.pagas = paga ? c.pagas.filter((m) => m !== mes) : [...(c.pagas ?? []), mes];
        ctx.save(paga ? `${c.nome}: marcada como não paga` : `${c.nome}: paga este mês`);
      } }, paga ? '✓ Paga' : 'Marcar paga')));
  })) : h('p', { class: 'muted' }, 'Cadastre contas fixas e assinaturas para receber aviso 3 dias antes do vencimento.');

  const totalAss = ctx.state.contas.filter((c) => c.assinatura).reduce((s, c) => s + c.valor, 0);

  anexar(root, 
    h('header', { class: 'tela-topo' }, h('h1', {}, 'Ajustes')),
    h('section', { class: 'cartao' },
      h('h2', {}, 'Contas e assinaturas'),
      totalAss > 0 && h('p', { class: 'muted pequeno' }, `Suas assinaturas somam ${formatBRL(totalAss)} por mês.`),
      listaContas,
      h('button', { class: 'btn btn-secundario', onclick: () => formConta(ctx) }, 'Adicionar conta ou assinatura')),
    h('section', { class: 'cartao' },
      h('h2', {}, 'Limite mensal por categoria'),
      h('p', { class: 'muted pequeno' }, 'Aviso quando chegar a 80% e quando estourar.'),
      limites),
    h('section', { class: 'cartao' },
      h('h2', {}, 'Backup'),
      h('p', { class: 'muted pequeno' }, ctx.state.ultimoBackup
        ? `Último backup em ${ctx.state.ultimoBackup.split('-').reverse().join('/')}.`
        : 'Seus dados ficam só neste iPhone. Faça backup de vez em quando.'),
      h('div', { class: 'duas-col' },
        h('button', { class: 'btn btn-secundario', onclick: () => exportar(ctx) }, 'Exportar'),
        h('button', { class: 'btn btn-secundario', onclick: () => importar(ctx) }, 'Importar'))),
    h('section', { class: 'cartao' },
      h('h2', {}, 'Zona de perigo'),
      h('button', { class: 'btn btn-fantasma perigo', onclick: () => apagarTudo(ctx) }, 'Apagar todos os dados')));
}
