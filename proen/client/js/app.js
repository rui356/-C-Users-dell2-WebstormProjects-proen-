/** アプリの起動・画面遷移・共通UIの更新。 */
import { api } from './api.js';
import {
  store,
  overallStats,
  isElementFound,
  unlockedCompoundCount
} from './store.js';
import { initModal, showToast, scrollToStage } from './ui.js';
import {
  renderHome,
  renderMuseum,
  renderScan,
  renderPlanets,
  renderReactions,
  renderRoadmap,
  renderCollection,
  renderCompounds
} from './views.js';
import { initRoadmap, bindRoadmapResize } from './roadmap.js';
import { initCompoundMap, bindCompoundResize } from './compounds.js';
import { handleAction, initFlows, leaveScanView } from './flows.js';
import {
  initTextMode,
  getTextMode,
  toggleTextMode,
  applyTextMode
} from './text.js';
import { maybeShowTutorial } from './tutorial.js';

const VIEWS = {
  home: { render: renderHome, title: 'ホーム' },
  museum: { render: renderMuseum, title: '館内マップ' },
  scan: { render: renderScan, title: 'QR読み取り' },
  roadmap: { render: renderRoadmap, title: '発見ロードマップ' },
  planets: { render: renderPlanets, title: '惑星図鑑' },
  reactions: { render: renderReactions, title: '反応ラボ' },
  collection: { render: renderCollection, title: '元素カード帳' },
  compounds: { render: renderCompounds, title: '化合物マップ' }
};

function viewFromHash() {
  const hash = window.location.hash.replace('#', '');
  return Object.hasOwn(VIEWS, hash) ? hash : 'home';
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
  setText('pill-compounds', unlockedCompoundCount());
  setText('pill-compounds-total', `/ ${catalog.compounds.length}`);
  setText('mobile-percent', `${overall.percent}%`);

  document.querySelectorAll('[data-nav]').forEach((button) => {
    const active = button.dataset.nav === ui.view;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  const modeButton = document.querySelector('[data-action="toggle-text-mode"]');
  if (modeButton) {
    const kana = getTextMode() === 'kana';
    modeButton.textContent = kana ? '漢' : 'あ';
    modeButton.setAttribute('aria-pressed', String(kana));
    modeButton.setAttribute('aria-label', kana ? 'ふつうの表記に切り替える' : 'ひらがな表記に切り替える');
    modeButton.setAttribute('title', kana ? 'ふつうの表記に切り替える' : 'ひらがな表記に切り替える');
  }

  document.querySelectorAll('[data-menu-mode]').forEach((button) => {
    const active = button.dataset.menuMode === getTextMode();
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

/* ==========================================================================
   ヘッダーのメニュー
   ========================================================================== */
const headerMenu = () => document.getElementById('headerMenu');
const menuToggle = () => document.querySelector('[data-action="toggle-menu"]');

function setMenuOpen(open) {
  const panel = headerMenu();
  const toggle = menuToggle();
  if (!panel || !toggle) return;
  panel.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.classList.toggle('is-active', open);
  if (open) {
    panel.querySelector('button')?.focus();
  } else {
    toggle.focus();
  }
}

function closeHeaderMenu({ restoreFocus = false } = {}) {
  const panel = headerMenu();
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  const toggle = menuToggle();
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.classList.remove('is-active');
  if (restoreFocus) toggle?.focus();
}

function toggleHeaderMenu() {
  const panel = headerMenu();
  if (!panel) return;
  if (panel.hidden) setMenuOpen(true);
  else closeHeaderMenu({ restoreFocus: true });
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
  const definition = VIEWS[view] || VIEWS.home;
  root.innerHTML = definition.render();
  document.title = `${definition.title}｜元素たんけん`;
  activeView = view;

  if (view === 'roadmap') {
    requestAnimationFrame(() => initRoadmap());
  }
  if (view === 'compounds') {
    requestAnimationFrame(() => initCompoundMap());
  }
  if (getTextMode() === 'kana') {
    applyTextMode(root);
  }
}

function renderAll() {
  renderChrome();
  renderView();
  // ひらがな表示をやめたときも、ヘッダーなど静的な文言を元に戻します。
  applyTextMode(document);
}

function navigate(view, { updateHash = true, scroll = true } = {}) {
  if (!Object.hasOwn(VIEWS, view)) return;
  if (store.ui.view !== view) {
    store.ui.view = view;
    store.notify();
  }
  if (updateHash) {
    const hash = view === 'home' ? window.location.pathname + window.location.search : `#${view}`;
    history.replaceState(null, '', hash);
  }
  if (scroll) {
    requestAnimationFrame(scrollToStage);
  }
}

function bindNavigation() {
  document.addEventListener('click', (event) => {
    const menuAction = event.target.closest('[data-action="toggle-menu"], [data-action="close-menu"]');
    if (menuAction) {
      event.preventDefault();
      if (menuAction.dataset.action === 'toggle-menu') toggleHeaderMenu();
      else closeHeaderMenu({ restoreFocus: true });
      return;
    }

    if (!event.target.closest('#headerMenu')) closeHeaderMenu();

    const viewButton = event.target.closest('[data-view]');
    if (viewButton) {
      event.preventDefault();
      if (viewButton.closest('#headerMenu')) closeHeaderMenu();
      navigate(viewButton.dataset.view);
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (actionButton) {
      event.preventDefault();
      if (actionButton.closest('#headerMenu')) closeHeaderMenu();
      Promise.resolve(handleAction(actionButton.dataset.action, actionButton)).catch((error) => {
        console.error(error);
        showToast(error.message || '操作に失敗しました。もう一度お試しください。', 'error');
      });
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!headerMenu() || headerMenu().hidden) return;
    event.preventDefault();
    closeHeaderMenu({ restoreFocus: true });
  });

  window.addEventListener('hashchange', () => {
    closeHeaderMenu();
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
  initTextMode();
  store.ui.view = viewFromHash();
  initModal();
  initFlows();
  bindNavigation();
  bindRoadmapResize();
  bindCompoundResize();
  store.subscribe(renderAll);

  try {
    const data = await api.bootstrap();
    store.setBootstrap(data);
    document.getElementById('app-loading')?.remove();
    if (store.ui.view !== 'home') {
      requestAnimationFrame(scrollToStage);
    }
    maybeShowTutorial();
  } catch (error) {
    console.error(error);
    showBootError(error);
  }
}

boot();
