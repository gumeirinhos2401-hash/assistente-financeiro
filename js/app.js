import { loadState, saveState, criarStorage } from './store.js';
import { avaliarConquistas, CONQUISTAS } from './core/achievements.js';
import { todayStr } from './core/dates.js';
import { h, toast } from './ui/dom.js';
import * as inicio from './ui/inicio.js';
import * as lancamentos from './ui/lancamentos.js';
import * as metas from './ui/metas.js';
import * as erros from './ui/erros.js';
import * as ajustes from './ui/ajustes.js';

const TELAS = { inicio, lancamentos, metas, erros, ajustes };

// localStorage pode estar bloqueado; nesse caso usa memória e avisa sempre.
const { storage, persistente } = criarStorage(window);
if (!persistente) {
  document.body.prepend(h('div', { class: 'faixa-alerta', role: 'alert' },
    'Seus dados não estão sendo salvos neste aparelho. Abra pelo ícone da Tela de Início ou saia do modo privado.'));
}
navigator.storage?.persist?.().catch(() => {});

const main = document.getElementById('tela');
const abas = [...document.querySelectorAll('.abas button')];

const ctx = {
  state: loadState(storage),
  hoje: todayStr(),
  tela: 'inicio',
  conversa: [],
  render,
  go(tela) { ctx.tela = tela; render(); window.scrollTo(0, 0); },
  save(msg) {
    ctx.hoje = todayStr();
    const novas = avaliarConquistas(ctx.state, ctx.hoje);
    for (const id of novas) ctx.state.conquistas[id] = ctx.hoje;
    if (!saveState(storage, ctx.state)) toast('Não consegui salvar no aparelho. Exporte um backup em Ajustes.', 'erro');
    else if (msg) toast(msg);
    for (const id of novas) {
      const c = CONQUISTAS.find((x) => x.id === id);
      toast(`${c.emoji} Conquista desbloqueada: ${c.nome}`, 'conquista');
    }
    render();
  },
};

function render() {
  ctx.hoje = todayStr();
  main.replaceChildren();
  main.dataset.tela = ctx.tela;
  document.body.dataset.tela = ctx.tela;
  try {
    TELAS[ctx.tela].render(main, ctx);
  } catch (e) {
    console.error(e);
    main.replaceChildren(h('div', { class: 'vazio-tela' },
      h('p', {}, 'Algo deu errado ao mostrar esta tela. Seus dados continuam salvos.'),
      h('p', { class: 'pequeno' }, 'Tente outra aba ou exporte um backup em Ajustes.')));
  }
  for (const b of abas) b.setAttribute('aria-current', b.dataset.tela === ctx.tela ? 'page' : 'false');
}

for (const b of abas) b.addEventListener('click', () => ctx.go(b.dataset.tela));
document.addEventListener('visibilitychange', () => { if (!document.hidden && todayStr() !== ctx.hoje) render(); });

render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
