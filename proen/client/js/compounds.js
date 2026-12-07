/** 化合物マップのノード配置・SVG配線・詳細パネル。 */
import {
  store,
  elementOf,
  compoundOf,
  isElementFound,
  isCompoundUnlocked,
  compoundMissingCount
} from './store.js';
import { esc } from './ui.js';
import { applyTextMode } from './text.js';

export const COMPOUND_GEOMETRY = {
  width: 900,
  height: 790,
  element: { x: 20, y: 112, step: 66, w: 180, h: 52 },
  compound: { x: 630, y: 106, step: 66, w: 240, h: 52 }
};

export function compoundNodePosition(type, index) {
  const geometry = type === 'e' ? COMPOUND_GEOMETRY.element : COMPOUND_GEOMETRY.compound;
  return { x: geometry.x, y: geometry.y + geometry.step * index };
}

function elementChip(link) {
  const element = elementOf(link.code);
  const found = isElementFound(link.code);
  return `
    <button class="compound-chip ${found ? '' : 'is-locked'}" type="button"
      style="--el-color:${esc(element?.color || '#8f8676')}"
      data-action="open-element" data-code="${esc(link.code)}"
      aria-label="${esc(link.code)} ${found ? esc(element?.name || '') : '未発見'}。元素カードを開く">
      <b>${esc(link.code)}</b>
      <span>${found ? esc(element?.name || '') : '未発見'}</span>
      <em>×${Number(link.quantity) || 1}</em>
    </button>
  `;
}

function elementInfo(code) {
  const element = elementOf(code);
  if (!element) return '';
  const found = isElementFound(code);
  const related = (store.catalog?.compounds || []).filter((item) =>
    item.elements.some((link) => link.code === code)
  );
  return `
    <div class="compound-info__copy">
      <span class="compound-info__kicker">元素</span>
      <b>${esc(element.code)}｜${found ? esc(element.name) : '未発見の元素'}</b>
      <p>${found ? esc(element.summary) : 'この元素はまだ発見していません。館内の展示でQRコードを読み取ってみましょう。'}</p>
      <div class="compound-info__chips">
        ${related.map((item) => {
          const unlocked = isCompoundUnlocked(item);
          return `
            <button class="compound-link ${unlocked ? '' : 'is-locked'}" type="button"
              data-action="focus-compound-node" data-key="c:${esc(item.id)}">
              ${unlocked ? `${esc(item.name)} <em>${esc(item.formula)}</em>` : '？？？'}
            </button>
          `;
        }).join('') || '<span class="compound-info__empty">この元素を含む化合物はありません。</span>'}
      </div>
    </div>
  `;
}

function compoundInfo(id) {
  const compound = compoundOf(id);
  if (!compound) return '';
  const unlocked = isCompoundUnlocked(compound);
  const missing = compoundMissingCount(compound);
  const foundElements = compound.elements.filter((link) => isElementFound(link.code));

  if (!unlocked) {
    return `
      <div class="compound-info__copy">
        <span class="compound-info__kicker">まだ解禁されていません</span>
        <b>？？？</b>
        <p>この化合物は、構成する元素をすべて発見すると読めるようになります。あと <strong>${missing}</strong> こ元素を見つけよう。</p>
        <div class="compound-info__chips">
          ${foundElements.length
            ? foundElements.map(elementChip).join('')
            : '<span class="compound-info__empty">発見済みの構成元素はまだありません。</span>'}
        </div>
      </div>
      <div class="compound-info__action">
        <button class="btn-pop btn-pop--coral btn-pop--sm" type="button" data-view="scan">
          元素を探しにいく <span class="btn-pop__arrow" aria-hidden="true">→</span>
        </button>
      </div>
    `;
  }

  return `
    <div class="compound-info__copy">
      <span class="compound-info__kicker">化合物</span>
      <b>${esc(compound.name)} <em class="compound-info__formula">${esc(compound.formula)}</em></b>
      <p>${esc(compound.description)}</p>
      <dl class="compound-facts">
        <div><dt>身近な使用例</dt><dd>${esc(compound.uses)}</dd></div>
        <div><dt>豆知識</dt><dd>${esc(compound.trivia)}</dd></div>
      </dl>
      <div class="compound-info__chips">${compound.elements.map(elementChip).join('')}</div>
    </div>
    <div class="compound-info__action">
      <button class="btn-pop btn-pop--ghost btn-pop--sm" type="button" data-view="roadmap">
        元素のつながりを見る <span class="btn-pop__arrow" aria-hidden="true">→</span>
      </button>
    </div>
  `;
}

export function compoundInfoMarkup(key = store.ui.focusedCompound) {
  if (!key) {
    return `
      <div class="compound-info__copy">
        <span class="compound-info__kicker">化合物マップ</span>
        <b>元素を選んでみよう</b>
        <p>元素と化合物のノードをタップすると、ここに化学式や身近な使用例が表示されます。</p>
      </div>
    `;
  }
  const [type, id] = String(key).split(':');
  if (type === 'e') return elementInfo(id);
  if (type === 'c') return compoundInfo(id);
  return '';
}

function applyCompoundFocus() {
  const board = document.getElementById('compoundBoard');
  if (!board) return;
  const focus = store.ui.focusedCompound;
  board.querySelectorAll('[data-key]').forEach((node) => {
    node.classList.toggle('is-focused', node.dataset.key === focus);
  });
}

export function renderCompoundInfo() {
  const info = document.getElementById('compoundInfo');
  if (!info) return;
  info.innerHTML = compoundInfoMarkup();
  info.classList.toggle('is-empty', !store.ui.focusedCompound);
  applyTextMode(info);
}

export function drawCompoundWires() {
  const board = document.getElementById('compoundBoard');
  const svg = document.getElementById('compoundWires');
  if (!board || !svg) return;

  const nodes = new Map();
  board.querySelectorAll('[data-key]').forEach((node) => nodes.set(node.dataset.key, node));

  const focus = store.ui.focusedCompound;
  const paths = [];
  for (const compound of store.catalog?.compounds || []) {
    const unlocked = isCompoundUnlocked(compound);
    const compoundNode = nodes.get(`c:${compound.id}`);
    if (!compoundNode) continue;
    for (const link of compound.elements) {
      const elementNode = nodes.get(`e:${link.code}`);
      if (!elementNode) continue;
      const x1 = elementNode.offsetLeft + elementNode.offsetWidth;
      const y1 = elementNode.offsetTop + elementNode.offsetHeight / 2;
      const x2 = compoundNode.offsetLeft;
      const y2 = compoundNode.offsetTop + compoundNode.offsetHeight / 2;
      const dx = Math.max(50, (x2 - x1) * 0.42);
      const lit = focus === `c:${compound.id}` || focus === `e:${link.code}`;
      const classes = [
        'compound-wire',
        unlocked ? 'is-unlocked' : 'is-locked',
        lit ? 'is-lit' : ''
      ].join(' ');
      paths.push(`<path class="${classes}" d="M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}" />`);
    }
  }

  svg.setAttribute('viewBox', `0 0 ${COMPOUND_GEOMETRY.width} ${COMPOUND_GEOMETRY.height}`);
  svg.innerHTML = paths.join('');
}

export function focusCompoundNode(key) {
  store.setCompoundFocus(store.ui.focusedCompound === key ? null : key);
  applyCompoundFocus();
  drawCompoundWires();
  renderCompoundInfo();
}

export function initCompoundMap() {
  const board = document.getElementById('compoundBoard');
  if (!board) return;
  if (
    store.ui.focusedCompound &&
    !board.querySelector(`[data-key="${CSS.escape(store.ui.focusedCompound)}"]`)
  ) {
    store.ui.focusedCompound = null;
  }
  applyCompoundFocus();
  drawCompoundWires();
  renderCompoundInfo();
  requestAnimationFrame(drawCompoundWires);
}

let resizeBound = false;
export function bindCompoundResize() {
  if (resizeBound) return;
  resizeBound = true;
  let timer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (document.getElementById('compoundBoard')) drawCompoundWires();
    }, 120);
  });
}
