/** アプリの起動・画面遷移・共通UIの更新。 */
import { api } from './api.js';
import { store, isElementFound, overallStats } from './store.js';
import { initModal, showToast, scrollToStage } from './ui.js';
import {
  renderMuseum,
  renderScan,
  renderPlanets,
  renderReactions,
  renderRoadmap,
  renderCollection
} from './views.js';
import { initRoadmap, bindRoadmapResize } from './roadmap.js';
import { handleAction, initFlows, leaveScanView } from './flows.js';

const VIEWS = {
  museum: { render: renderMuseum, title: '館内で元素を集める' },
  scan: { render: renderScan, title: 'QR読み取り所' },
  roadmap: { render: renderRoadmap, title: '発見ロードマップ' },
  planets: { render: renderPlanets, title: '惑星図鑑' },
  reactions: { render: renderReactions, title: '反応ラボ' },
  collection: { render: renderCollection, title: '元素カード帳' }
};

function viewFromHash() {
  const hash = window.location.hash.replace('#', '');
  return Object.hasOwn(VIEWS, hash) ? hash : 'museum';
}

function miniInventoryMarkup() {
  return store.catalog.elements.map((element) => {
    const found = isElementFound(element.code);
    return `
      <button class="mini-el ${found ? 'is-found' : ''}" type="button" style="--el-color:${element.color}"
        data-action="open-element" data-code="${element.code}"
        aria-label="${element.code} ${found ? element.name : '未発見'}。カードを開く">
        <b>${element.code}</b>
        <small>${found ? element.name : '？？？'}</small>
      </button>
    `;
  }).join('');
}

function renderChrome() {
  const { state, catalog, ui } = store;
  if (!state || !catalog) return;
  const overall = overallStats();

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = String(value);
  };

  setText('pill-elements', state.foundElements.length);
  setText('pill-planets', state.surveyedPlanets.length);
  setText('pill-reactions', state.completedReactions.length + state.solvedProblems.length);
  setText('pill-reactions-total', `/ ${catalog.reactions.length + catalog.problems.length}`);
  setText('mobile-percent', `${overall.percent}%`);

  const inventory = miniInventoryMarkup();
  const mini = document.getElementById('mini-inventory');
  const mobileMini = document.getElementById('mobile-inventory');
  if (mini) mini.innerHTML = inventory;
  if (mobileMini) mobileMini.innerHTML = inventory;

  setText('side-element-count', `${state.foundElements.length} / ${catalog.elements.length}`);
  setText('mobile-element-count', `${state.foundElements.length} / ${catalog.elements.length}`);
  const fill = document.getElementById('side-progress-fill');
  if (fill) fill.style.width = `${overall.percent}%`;
  const bar = document.getElementById('side-progress-bar');
  if (bar) bar.setAttribute('aria-valuenow', String(overall.percent));

  document.querySelectorAll('.game-nav__item[data-view]').forEach((button) => {
    const active = button.dataset.view === ui.view;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  document.querySelectorAll('.mobile-nav button[data-view]').forEach((button) => {
    const active = button.dataset.view === ui.view;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}

let activeView = null;

function renderView() {
  if (!store.catalog || !store.state) return;
  const view = store.ui.view;
  const root = document.getElementById('view-root');
  if (!root) return;
  if (activeView && activeView !== view && activeView === 'scan') {
    leaveScanView();
  }
  const definition = VIEWS[view] || VIEWS.museum;
  root.innerHTML = definition.render();
  document.title = `${definition.title}｜元素たんけん`;
  activeView = view;

  if (view === 'roadmap') {
    requestAnimationFrame(() => initRoadmap());
  }
}

function renderAll() {
  renderChrome();
  renderView();
}

function hideOffcanvas() {
  const offcanvas = document.getElementById('mobileMenu');
  if (!offcanvas) return;
  window.bootstrap?.Offcanvas.getInstance(offcanvas)?.hide();
}

function navigate(view, { updateHash = true, scroll = true } = {}) {
  if (!Object.hasOwn(VIEWS, view)) return;
  hideOffcanvas();
  if (store.ui.view !== view) {
    store.ui.view = view;
    store.notify();
  }
  if (updateHash) {
    const hash = view === 'museum' ? window.location.pathname + window.location.search : `#${view}`;
    history.replaceState(null, '', hash);
  }
  if (scroll) {
    requestAnimationFrame(scrollToStage);
  }
}

function bindNavigation() {
  document.addEventListener('click', (event) => {
    const viewButton = event.target.closest('[data-view]');
    if (viewButton) {
      event.preventDefault();
      navigate(viewButton.dataset.view);
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (actionButton) {
      event.preventDefault();
      hideOffcanvas();
      Promise.resolve(handleAction(actionButton.dataset.action, actionButton)).catch((error) => {
        console.error(error);
        showToast(error.message || '操作に失敗しました。もう一度お試しください。', 'error');
      });
    }
  });

  window.addEventListener('hashchange', () => {
    navigate(viewFromHash(), { updateHash: false, scroll: true });
  });
}

function showBootError(error) {
  const loading = document.getElementById('app-loading');
  if (!loading) return;
  loading.innerHTML = `
    <div class="empty-state" style="max-width:430px;margin:auto">
      <b>科学館に接続できませんでした</b>
      <p>${String(error?.message || 'サーバーが起動しているか確認してください。')}</p>
      <button class="btn-pop btn-pop--coral mt-2" type="button" id="bootRetry">もう一度読みこむ <span class="btn-pop__arrow" aria-hidden="true">→</span></button>
    </div>
  `;
  document.getElementById('bootRetry')?.addEventListener('click', () => window.location.reload());
}

async function boot() {
  store.ui.view = viewFromHash();
  initModal();
  initFlows();
  bindNavigation();
  bindRoadmapResize();
  store.subscribe(renderAll);

  try {
    const data = await api.bootstrap();
    store.setBootstrap(data);
    document.getElementById('app-loading')?.remove();
    if (store.ui.view !== 'museum') {
      requestAnimationFrame(scrollToStage);
    }
  } catch (error) {
    console.error(error);
    showBootError(error);
  }
}

boot();
