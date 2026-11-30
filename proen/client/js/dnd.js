/**
 * 生成物カードのドラッグ＆ドロップ。
 * Pointer Events を使うため、PCのマウス・スマートフォンのタッチの両方で動きます。
 * ドラッグせずにタップした場合は「選択」として扱い、あとから枠をタップできます。
 */

let callbacks = { onSelect: () => {}, onDrop: () => {} };
let active = null;
let suppressClickUntil = 0;
let bound = false;

function clearDragVisuals() {
  document.querySelectorAll('.chem-slot.is-drop-hot').forEach((slot) => {
    slot.classList.remove('is-drop-hot');
  });
  document.querySelectorAll('.drag-card.is-dragging-source').forEach((element) => {
    element.classList.remove('is-dragging-source');
  });
  document.querySelector('.drag-ghost')?.remove();
  document.body.classList.remove('is-dragging-element');
}

function finishDrag(event, cancelled = false) {
  if (!active) return;
  const drag = active;
  active = null;
  clearDragVisuals();

  if (drag.dragging) {
    suppressClickUntil = performance.now() + 500;
    if (cancelled) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.chem-slot');
    if (target && target.dataset.slot !== undefined) {
      callbacks.onDrop(Number(target.dataset.slot), drag.code);
    }
    return;
  }

  if (!cancelled) {
    suppressClickUntil = performance.now() + 400;
    callbacks.onSelect(drag.code);
  }
}

function onPointerDown(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  const source = event.target.closest('.drag-card');
  if (!source || source.disabled) return;
  if (active) return;

  active = {
    code: source.dataset.product,
    ghostLabel: source.dataset.ghost || source.dataset.product,
    source,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    dragging: false,
    ghost: null
  };
}

function onPointerMove(event) {
  if (!active || event.pointerId !== active.pointerId) return;
  const distance = Math.hypot(event.clientX - active.startX, event.clientY - active.startY);

  if (!active.dragging && distance > 7) {
    active.dragging = true;
    active.source.classList.add('is-dragging-source');
    document.querySelectorAll('.chem-slot').forEach((slot) => slot.classList.add('is-drop-hot'));
    document.body.classList.add('is-dragging-element');

    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.textContent = active.ghostLabel;
    document.body.appendChild(ghost);
    active.ghost = ghost;
  }

  if (active.dragging) {
    event.preventDefault();
    if (active.ghost) {
      active.ghost.style.left = `${event.clientX}px`;
      active.ghost.style.top = `${event.clientY}px`;
    }
  }
}

function onPointerUp(event) {
  if (!active || event.pointerId !== active.pointerId) return;
  finishDrag(event);
}

function onPointerCancel(event) {
  if (!active || event.pointerId !== active.pointerId) return;
  finishDrag(event, true);
}

function onClick(event) {
  const source = event.target.closest('.drag-card');
  if (source && performance.now() < suppressClickUntil) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (!source || source.disabled) return;
  event.preventDefault();
  callbacks.onSelect(source.dataset.product);
}

export function initDnd(handlers) {
  callbacks = handlers;
  if (bound) return;
  bound = true;
  document.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  document.addEventListener('click', onClick);
}
