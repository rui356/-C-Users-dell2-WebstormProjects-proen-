/**
 * フロントエンドの状態ストア。
 * カタログ（図鑑データ）と進捗（DBから取得）を保持し、
 * 画面遷移しても同じ state を参照します。
 */

const listeners = new Set();

export const store = {
  catalog: null,
  state: null,
  ui: {
    view: 'home',
    focusedNode: null,
    focusedCompound: null,
    collectionFilter: 'all',
    scanExhibitId: null,
    reactionTab: 'lab'
  },
  ready: false,

  setBootstrap(data) {
    this.catalog = data.catalog;
    this.state = data.state;
    this.ready = true;
    this.notify();
  },

  setState(state) {
    this.state = state;
    this.notify();
  },

  setView(view) {
    this.ui.view = view;
    this.notify();
  },

  setFocus(nodeKey) {
    this.ui.focusedNode = nodeKey;
  },

  setCompoundFocus(nodeKey) {
    this.ui.focusedCompound = nodeKey;
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  notify() {
    for (const listener of listeners) listener(this);
  }
};

export function elementOf(code) {
  return store.catalog?.elements.find((item) => item.code === code) || null;
}

export function exhibitOf(id) {
  return store.catalog?.exhibits.find((item) => item.id === id) || null;
}

export function planetOf(id) {
  return store.catalog?.planets.find((item) => item.id === id) || null;
}

export function reactionOf(id) {
  return store.catalog?.reactions.find((item) => item.id === id) || null;
}

export function problemOf(id) {
  return store.catalog?.problems.find((item) => item.id === id) || null;
}

export function compoundOf(id) {
  return store.catalog?.compounds.find((item) => item.id === id) || null;
}

export function isCompoundUnlocked(compound) {
  const item = typeof compound === 'string' ? compoundOf(compound) : compound;
  if (!item || !Array.isArray(item.elements)) return false;
  return item.elements.every((link) => isElementFound(link.code));
}

export function unlockedCompoundCount() {
  return (store.catalog?.compounds || []).filter((item) => isCompoundUnlocked(item)).length;
}

export function compoundMissingCount(compound) {
  const item = typeof compound === 'string' ? compoundOf(compound) : compound;
  if (!item) return 0;
  return item.elements.filter((link) => !isElementFound(link.code)).length;
}

export function isElementFound(code) {
  return Boolean(store.state?.foundElements.includes(code));
}

export function isExhibitVisited(id) {
  return Boolean(store.state?.visitedExhibits.includes(id));
}

export function isPlanetSurveyed(id) {
  return Boolean(store.state?.surveyedPlanets.includes(id));
}

export function isReactionCompleted(id) {
  return Boolean(store.state?.completedReactions.includes(id));
}

export function isProblemSolved(id) {
  return Boolean(store.state?.solvedProblems.includes(id));
}

export function foundRelatedCount(codes) {
  return codes.filter((code) => isElementFound(code)).length;
}

export function overallStats() {
  const catalog = store.catalog;
  const state = store.state;
  const total =
    (catalog?.elements.length || 0) +
    (catalog?.planets.length || 0) +
    (catalog?.reactions.length || 0) +
    (catalog?.problems.length || 0);
  const done =
    (state?.foundElements.length || 0) +
    (state?.surveyedPlanets.length || 0) +
    (state?.completedReactions.length || 0) +
    (state?.solvedProblems.length || 0);
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}
