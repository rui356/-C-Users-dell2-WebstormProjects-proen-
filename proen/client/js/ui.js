/** 表示ユーティリティ：エスケープ・モーダル・トースト・紙吹雪 */
import { applyTextMode } from './text.js';

const modalBody = () => document.getElementById('gameModalBody');
const modalHeader = () => document.getElementById('gameModalHeader');
const modalElement = () => document.getElementById('gameModal');

let modalInstance = null;
const modalSizes = {
  sm: 'modal-sm',
  md: '',
  lg: 'modal-lg',
  xl: 'modal-xl'
};

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return '&#39;';
      default: return character;
    }
  });
}

export function formatDate(timestamp) {
  if (!timestamp) return '';
  try {
    return new Intl.DateTimeFormat('ja-JP', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

let escapeBound = false;

export function initModal() {
  const element = modalElement();
  if (!element) return;
  modalInstance = window.bootstrap?.Modal.getOrCreateInstance(element, {
    backdrop: true,
    keyboard: true
  });

  // クイズ回答後に中身を差し替えるとフォーカスが外れ、
  // Bootstrap 既定の Escape 処理が届かないことがあるため、全体で受け止めます。
  if (!escapeBound) {
    escapeBound = true;
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!modalElement()?.classList.contains('show')) return;
      event.preventDefault();
      closeModal();
    });
  }
}

export function openModal({ title, kicker = '', subtitle = '', body = '', size = 'lg', tone = '' }) {
  if (!modalInstance) initModal();
  setModalSize(size);
  setModalHeader({ title, kicker, subtitle, tone });
  setModalBody(body);
  modalInstance?.show();
}

export function setModalHeader({ title, kicker = '', subtitle = '', tone = '' }) {
  const header = modalHeader();
  if (!header) return;
  header.className = `modal-header${tone ? ` modal-header--${tone}` : ''}`;
  header.innerHTML = `
    <div class="dossier-heading">
      ${kicker ? `<span class="dossier-kicker">${esc(kicker)}</span>` : ''}
      <h2 class="dossier-title" id="gameModalTitle">${esc(title)}</h2>
      ${subtitle ? `<p class="dossier-sub">${esc(subtitle)}</p>` : ''}
    </div>
    <button class="dossier-close" type="button" data-bs-dismiss="modal" aria-label="閉じる">
      <span>とじる</span><b aria-hidden="true">×</b>
    </button>
  `;
  applyTextMode(header);
}

export function setModalBody(html) {
  const body = modalBody();
  if (body) {
    body.innerHTML = html;
    applyTextMode(body);
  }
}

export function setModalSize(size = 'lg') {
  const dialog = modalElement()?.querySelector('.modal-dialog');
  if (!dialog) return;
  dialog.className = `modal-dialog modal-dialog-centered modal-dialog-scrollable ${modalSizes[size] ?? ''}`.trim();
}

export function closeModal() {
  modalInstance?.hide();
}

export function showToast(message, type = 'info', duration = 3600) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const icons = {
    success: '○',
    error: '×',
    info: 'i'
  };
  const card = document.createElement('div');
  card.className = `toast-card toast-card--${type}`;
  card.setAttribute('role', type === 'error' ? 'alert' : 'status');
  card.innerHTML = `
    <span class="toast-card__icon" aria-hidden="true">${icons[type] || icons.info}</span>
    <span>${esc(message)}</span>
  `;
  stack.appendChild(card);

  const remove = () => {
    if (!card.isConnected) return;
    card.classList.add('is-leaving');
    window.setTimeout(() => card.remove(), 230);
  };
  const timer = window.setTimeout(remove, duration);
  card.addEventListener('click', () => {
    window.clearTimeout(timer);
    remove();
  });
}

export function confetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '3000'
  });
  document.body.appendChild(canvas);
  const context = canvas.getContext('2d');
  if (!context) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const colors = ['#ff4a2b', '#ede6d6', '#e0a63c', '#6fb9a8', '#8fb3cc', '#c9b9a0'];
  const pieces = Array.from({ length: 90 }, () => ({
    x: window.innerWidth * (0.25 + Math.random() * 0.5),
    y: window.innerHeight * (0.2 + Math.random() * 0.2),
    vx: (Math.random() - 0.5) * 9,
    vy: -Math.random() * 9 - 2,
    gravity: 0.22 + Math.random() * 0.12,
    size: 4 + Math.random() * 7,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.32,
    color: colors[Math.floor(Math.random() * colors.length)],
    round: Math.random() > 0.6
  }));

  const startedAt = performance.now();
  const duration = 2300;

  const frame = (now) => {
    const elapsed = now - startedAt;
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const alpha = Math.max(0, 1 - elapsed / duration);
    context.globalAlpha = alpha;
    for (const piece of pieces) {
      piece.vy += piece.gravity;
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.rotation += piece.spin;
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.rotation);
      context.fillStyle = piece.color;
      if (piece.round) {
        context.beginPath();
        context.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * 0.66);
      }
      context.restore();
    }
    if (elapsed < duration) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  };
  requestAnimationFrame(frame);
}

export function delay(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function scrollToStage() {
  const main = document.getElementById('main-content');
  if (!main) return;
  const top = main.getBoundingClientRect().top + window.scrollY - 80;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}
