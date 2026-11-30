/** 発見ロードマップのSVG描画とフォーカス制御。 */
import {
  store,
  planetOf,
  elementOf,
  isElementFound,
  isPlanetSurveyed
} from './store.js';
import { esc } from './ui.js';

export const ROADMAP_GEOMETRY = {
  width: 560,
  height: 880,
  planet: { x: 8, y: 92, step: 92, w: 160, h: 74 },
  element: { x: 300, y: 108, step: 70, w: 180, h: 74 }
};

export function nodePosition(type, index) {
  const geometry = type === 'p' ? ROADMAP_GEOMETRY.planet : ROADMAP_GEOMETRY.element;
  return { x: geometry.x, y: geometry.y + geometry.step * index };
}

function nodeKey(type, item) {
  return `${type}:${item.id || item.code}`;
}

function edges() {
  const result = [];
  for (const planet of store.catalog.planets) {
    for (const code of planet.elements) {
      result.push({
        from: nodeKey('p', planet),
        to: nodeKey('e', { code }),
        done: isPlanetSurveyed(planet.id) && isElementFound(code)
      });
    }
  }
  return result;
}

export function drawWires() {
  const board = document.getElementById('roadmapBoard');
  const svg = document.getElementById('roadWires');
  if (!board || !svg) return;

  const nodeElements = new Map();
  board.querySelectorAll('[data-key]').forEach((element) => {
    nodeElements.set(element.dataset.key, element);
  });

  const focus = store.ui.focusedNode;
  const paths = [];
  for (const edge of edges()) {
    const from = nodeElements.get(edge.from);
    const to = nodeElements.get(edge.to);
    if (!from || !to) continue;
    const x1 = from.offsetLeft + from.offsetWidth;
    const y1 = from.offsetTop + from.offsetHeight / 2;
    const x2 = to.offsetLeft;
    const y2 = to.offsetTop + to.offsetHeight / 2;
    const dx = Math.max(40, (x2 - x1) * 0.48);
    const lit = focus === edge.from || focus === edge.to;
    const classes = ['wire', edge.done ? 'is-done' : '', lit ? 'is-lit' : ''].filter(Boolean).join(' ');
    paths.push(`<path class="${classes}" d="M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}" />`);
  }

  svg.setAttribute('viewBox', `0 0 ${ROADMAP_GEOMETRY.width} ${ROADMAP_GEOMETRY.height}`);
  svg.innerHTML = paths.join('');
}

function chip(code) {
  const element = elementOf(code);
  const found = isElementFound(code);
  return `
    <span class="el-chip ${found ? '' : 'is-locked'}" style="--el-color:${esc(element?.color || '#8f8676')}">
      <b>${esc(code)}</b><span>${found ? esc(element?.name || '') : '未発見'}</span>
    </span>
  `;
}

function infoMarkup(key) {
  if (!key) return null;
  const [type, id] = key.split(':');
  if (type === 'p') {
    const planet = planetOf(id);
    if (!planet) return null;
    const done = isPlanetSurveyed(id);
    return {
      kicker: 'PLANET NODE',
      title: `${planet.name}｜${done ? '調査済み' : '惑星を調査'}`,
      description: planet.description,
      meta: planet.elements.map(chip).join(''),
      action: `<button class="btn-pop ${done ? 'btn-pop--ghost' : 'btn-pop--coral'} btn-pop--sm" type="button" data-action="open-planet" data-id="${esc(id)}">${done ? 'ノートを見る' : '調査する'} <span class="btn-pop__arrow" aria-hidden="true">→</span></button>`
    };
  }
  if (type === 'e') {
    const element = elementOf(id);
    if (!element) return null;
    const found = isElementFound(id);
    return {
      kicker: 'ELEMENT NODE',
      title: `${element.code}｜${element.name}`,
      description: found ? element.summary : 'まだ発見していない元素カードです。館内の展示でQRを読み取ると、詳しい情報が読めます。',
      meta: `<span class="status-badge ${found ? 'is-done' : ''}">${found ? '発見済み' : '未発見'}</span>`,
      action: `<button class="btn-pop ${found ? 'btn-pop--ghost' : 'btn-pop--coral'} btn-pop--sm" type="button" data-action="open-element" data-code="${esc(id)}">${found ? 'カードを見る' : '探しにいく'} <span class="btn-pop__arrow" aria-hidden="true">→</span></button>`
    };
  }
  return null;
}

export function renderRoadmapInfo() {
  const info = document.getElementById('roadmapInfo');
  if (!info) return;
  const data = infoMarkup(store.ui.focusedNode);
  if (!data) {
    info.className = 'roadmap-info is-empty';
    info.innerHTML = `
      <div class="roadmap-info__copy">
        <span class="roadmap-info__kicker">READOUT</span>
        <b>ノードを選んでみよう</b>
        <p>惑星・元素のカードをタップすると、ここに説明と次のアクションが表示されます。</p>
      </div>
    `;
    return;
  }

  info.className = 'roadmap-info';
  info.innerHTML = `
    <div class="roadmap-info__copy">
      <span class="roadmap-info__kicker">${esc(data.kicker)}</span>
      <b>${esc(data.title)}</b>
      <p>${esc(data.description)}</p>
      <div class="roadmap-info__chips">${data.meta}</div>
    </div>
    <div class="roadmap-info__action">${data.action}</div>
  `;
}

function applyFocus() {
  const board = document.getElementById('roadmapBoard');
  if (!board) return;
  const focus = store.ui.focusedNode;
  board.querySelectorAll('[data-key]').forEach((node) => {
    node.classList.toggle('is-focused', node.dataset.key === focus);
  });
}

export function focusNode(key) {
  store.setFocus(key);
  applyFocus();
  drawWires();
  renderRoadmapInfo();
}

export function initRoadmap() {
  const board = document.getElementById('roadmapBoard');
  if (!board) return;
  if (store.ui.focusedNode && !board.querySelector(`[data-key="${CSS.escape(store.ui.focusedNode)}"]`)) {
    store.ui.focusedNode = null;
  }
  applyFocus();
  drawWires();
  renderRoadmapInfo();
  requestAnimationFrame(drawWires);
}

let resizeBound = false;
export function bindRoadmapResize() {
  if (resizeBound) return;
  resizeBound = true;
  let timer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (document.getElementById('roadmapBoard')) drawWires();
    }, 120);
  });
}
