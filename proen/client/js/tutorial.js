/** 初回起動時の使い方ガイド。自作SVGのイラストと画面モックで説明します。 */
import { esc } from './ui.js';

const DONE_KEY = 'elementTutorialDone';
let step = 0;
let overlay = null;
let lastFocus = null;

const STEPS = [
  {
    title: '元素カードを集めるゲームです',
    body: '館内の展示をめぐって、QRコードから元素カードを集めます。集めた元素は、惑星・反応・化合物の学習につながります。',
    points: ['むずかしい操作はありません', '自分のペースで館内を見てまわれます'],
    art: `
      <svg viewBox="0 0 640 320" role="img" aria-label="元素カードのイラスト">
        <rect width="640" height="320" fill="#F5F7FA"/>
        <path d="M40 270 H600" stroke="#DCE3EB" stroke-width="1"/>
        <g transform="rotate(-7 180 170)">
          <rect x="86" y="76" width="132" height="176" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <text x="152" y="116" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#5F7085">元素カード</text>
          <text x="152" y="186" text-anchor="middle" font-family="sans-serif" font-size="64" font-weight="700" fill="#243B53">H</text>
          <text x="152" y="220" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#243B53">水素</text>
        </g>
        <g transform="rotate(5 330 170)">
          <rect x="264" y="96" width="132" height="176" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <text x="330" y="136" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#5F7085">元素カード</text>
          <text x="330" y="206" text-anchor="middle" font-family="sans-serif" font-size="64" font-weight="700" fill="#243B53">O</text>
          <text x="330" y="240" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#243B53">酸素</text>
        </g>
        <g transform="rotate(-3 500 180)">
          <rect x="432" y="70" width="132" height="176" rx="4" fill="#EEF3F8" stroke="#3478B9" stroke-width="2"/>
          <text x="498" y="110" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#3478B9">まだ未発見</text>
          <text x="498" y="180" text-anchor="middle" font-family="sans-serif" font-size="56" font-weight="700" fill="#5F7085">？</text>
          <text x="498" y="214" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#5F7085">QRで見つけよう</text>
        </g>
        <circle cx="72" cy="64" r="4" fill="#3478B9"/>
        <text x="86" y="69" font-family="sans-serif" font-size="12" fill="#5F7085">館内をめぐって集める</text>
      </svg>
    `
  },
  {
    title: 'QRコードはヘッダーから',
    body: '画面上部のQRボタンは、どの画面からでも押せます。展示のそばにあるQRコードをカメラで読み取るか、コードを手入力します。',
    points: ['カメラが使えないときは手入力', '読み取ると展示クイズが始まります'],
    art: `
      <svg viewBox="0 0 640 320" role="img" aria-label="ヘッダーのQRボタンとQRコードのイラスト">
        <rect width="640" height="320" fill="#F5F7FA"/>
        <rect x="40" y="28" width="560" height="54" rx="3" fill="#FFFFFF" stroke="#DCE3EB"/>
        <text x="62" y="61" font-family="sans-serif" font-size="14" fill="#243B53">元素たんけん</text>
        <rect x="438" y="40" width="62" height="30" rx="2" fill="#3478B9"/>
        <text x="469" y="60" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">QR</text>
        <rect x="512" y="40" width="68" height="30" rx="2" fill="none" stroke="#3478B9"/>
        <text x="546" y="60" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#3478B9">メニュー</text>
        <path d="M469 74 V116" stroke="#3478B9" stroke-width="2" stroke-dasharray="5 5"/>
        <rect x="92" y="132" width="180" height="150" rx="6" fill="#FFFFFF" stroke="#DCE3EB"/>
        <g fill="#243B53">
          <rect x="116" y="156" width="38" height="38"/><rect x="210" y="156" width="38" height="38"/>
          <rect x="116" y="250" width="38" height="38"/>
        </g>
        <g fill="#FFFFFF">
          <rect x="124" y="164" width="22" height="22"/><rect x="218" y="164" width="22" height="22"/>
          <rect x="124" y="258" width="22" height="22"/>
        </g>
        <g fill="#243B53">
          <rect x="170" y="204" width="14" height="14"/><rect x="198" y="204" width="14" height="14"/>
          <rect x="170" y="232" width="14" height="14"/><rect x="226" y="232" width="14" height="14"/>
          <rect x="198" y="260" width="14" height="14"/><rect x="226" y="260" width="14" height="14"/>
        </g>
        <rect x="330" y="150" width="34" height="112" rx="8" fill="#FFFFFF" stroke="#5F7085"/>
        <rect x="338" y="164" width="18" height="72" rx="2" fill="#DCE3EB"/>
        <circle cx="347" cy="248" r="3" fill="#5F7085"/>
        <text x="404" y="190" font-family="sans-serif" font-size="15" fill="#243B53">展示のQRコードを読み取る</text>
        <text x="404" y="218" font-family="sans-serif" font-size="12" fill="#5F7085">カメラ、またはコード入力でOK</text>
        <path d="M378 206 H396" stroke="#3478B9" stroke-width="2"/>
        <path d="M390 200 L398 206 L390 212" fill="none" stroke="#3478B9" stroke-width="2"/>
      </svg>
    `
  },
  {
    title: 'クイズに答えてカードをゲット',
    body: 'QRコードを読み取ると、その展示についてのクイズが出ます。正解すると元素カードを発見できます。まちがえても、何度でも挑戦できます。',
    points: ['正解すると元素カードが手に入る', 'まちがえても大丈夫'],
    art: `
      <svg viewBox="0 0 640 320" role="img" aria-label="クイズと元素カードのイラスト">
        <rect width="640" height="320" fill="#F5F7FA"/>
        <rect x="48" y="38" width="330" height="244" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
        <text x="72" y="72" font-family="sans-serif" font-size="11" fill="#5F7085">展示クイズ</text>
        <text x="72" y="104" font-family="sans-serif" font-size="17" font-weight="700" fill="#243B53">この展示のテーマは？</text>
        <g font-family="sans-serif" font-size="13" fill="#243B53">
          <rect x="72" y="128" width="282" height="38" rx="2" fill="#EEF3F8"/>
          <text x="88" y="152">1. 大地と宇宙</text>
          <rect x="72" y="178" width="282" height="38" rx="2" fill="#3478B9"/>
          <text x="88" y="202" fill="#FFFFFF">2. 月と星 <tspan font-size="11">← 正解！</tspan></text>
          <rect x="72" y="228" width="282" height="38" rx="2" fill="#EEF3F8"/>
          <text x="88" y="252">3. 海と生き物</text>
        </g>
        <path d="M396 160 H436" stroke="#3478B9" stroke-width="2"/>
        <path d="M428 152 L438 160 L428 168" fill="none" stroke="#3478B9" stroke-width="2"/>
        <rect x="452" y="86" width="140" height="170" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
        <text x="522" y="124" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#5F7085">元素カード</text>
        <text x="522" y="194" text-anchor="middle" font-family="sans-serif" font-size="62" font-weight="700" fill="#243B53">O</text>
        <text x="522" y="228" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#243B53">酸素</text>
        <circle cx="612" cy="54" r="18" fill="#237A52"/>
        <text x="612" y="60" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">ゲット</text>
      </svg>
    `
  },
  {
    title: '惑星と反応で学びを広げる',
    body: '元素を集めると、惑星図鑑の調査がひらけます。反応ラボでは、電気分解の生成物を並べたり、反応クイズに答えたりできます。',
    points: ['惑星図鑑：8つの惑星を調査', '反応ラボ：電気分解と反応クイズ'],
    art: `
      <svg viewBox="0 0 640 320" role="img" aria-label="惑星・反応・化合物のイラスト">
        <rect width="640" height="320" fill="#F5F7FA"/>
        <g>
          <rect x="36" y="56" width="176" height="208" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <circle cx="124" cy="132" r="42" fill="#7dcfff"/>
          <ellipse cx="124" cy="132" rx="62" ry="12" fill="none" stroke="#2E6F95" stroke-width="2"/>
          <text x="124" y="212" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#243B53">惑星図鑑</text>
          <text x="124" y="236" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#5F7085">元素から調べる</text>
        </g>
        <g>
          <rect x="232" y="56" width="176" height="208" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <rect x="268" y="116" width="46" height="34" rx="3" fill="#FFFFFF" stroke="#DCE3EB"/>
          <rect x="326" y="116" width="46" height="34" rx="3" fill="#FFFFFF" stroke="#DCE3EB"/>
          <path d="M292 150 V176 H320" fill="none" stroke="#E88B35" stroke-width="2"/>
          <text x="320" y="206" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#243B53">反応ラボ</text>
          <text x="320" y="230" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#5F7085">生成物を組み立てる</text>
        </g>
        <g>
          <rect x="428" y="56" width="176" height="208" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <circle cx="472" cy="132" r="18" fill="#7fd8ff"/>
          <text x="472" y="137" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#243B53">H</text>
          <circle cx="516" cy="132" r="18" fill="#8fe3c0"/>
          <text x="516" y="137" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#243B53">O</text>
          <path d="M490 132 H498 M534 132 H542" stroke="#3478B9" stroke-width="2"/>
          <rect x="548" y="108" width="40" height="48" rx="3" fill="#3478B9"/>
          <text x="568" y="138" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#FFFFFF">H₂O</text>
          <text x="516" y="206" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#243B53">化合物マップ</text>
          <text x="516" y="230" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#5F7085">元素の組み合わせ</text>
        </g>
      </svg>
    `
  },
  {
    title: '化合物マップでつながりを見る',
    body: '化合物マップでは、元素が結びついてできる物質を地図で見られます。構成する元素をすべて見つけると、化学式や身近な使用例が読めます。',
    points: ['水 H₂O は水素と酸素から', '元素ノードを選ぶと関係が光ります'],
    art: `
      <svg viewBox="0 0 640 320" role="img" aria-label="化合物マップのイラスト">
        <rect width="640" height="320" fill="#F5F7FA"/>
        <text x="54" y="48" font-family="sans-serif" font-size="12" fill="#5F7085">元素</text>
        <text x="470" y="48" font-family="sans-serif" font-size="12" fill="#5F7085">化合物</text>
        <g>
          <circle cx="150" cy="116" r="30" fill="#7fd8ff"/>
          <text x="150" y="123" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="#243B53">H</text>
          <text x="150" y="166" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#243B53">水素</text>
          <circle cx="150" cy="238" r="30" fill="#8fe3c0"/>
          <text x="150" y="245" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="#243B53">O</text>
          <text x="150" y="288" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#243B53">酸素</text>
        </g>
        <path d="M182 120 C300 120, 340 160, 430 160" fill="none" stroke="#3478B9" stroke-width="2"/>
        <path d="M182 234 C300 234, 340 180, 430 172" fill="none" stroke="#3478B9" stroke-width="2"/>
        <g>
          <rect x="436" y="124" width="150" height="92" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <text x="511" y="156" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#5F7085">化合物</text>
          <text x="511" y="188" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#243B53">水</text>
          <text x="511" y="208" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#243B53">H₂O</text>
        </g>
        <rect x="436" y="244" width="150" height="44" rx="3" fill="#FFFFFF" stroke="#DCE3EB"/>
        <text x="511" y="271" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#5F7085">タップで使用例を見る</text>
      </svg>
    `
  },
  {
    title: 'メニューと表示の切り替え',
    body: 'ほかの機能はメニューにまとまっています。読みにくいときは、右上の「あ」ボタンで、ボタンや見出し、元素の名前をひらがなに切り替えられます。',
    points: ['QRはヘッダーに固定', 'メニューからチュートリアルを再表示できます'],
    art: `
      <svg viewBox="0 0 640 320" role="img" aria-label="メニュー画面と表示切替のイラスト">
        <rect width="640" height="320" fill="#F5F7FA"/>
        <rect x="40" y="28" width="560" height="54" rx="3" fill="#FFFFFF" stroke="#DCE3EB"/>
        <text x="62" y="61" font-family="sans-serif" font-size="14" fill="#243B53">元素たんけん</text>
        <rect x="446" y="40" width="52" height="30" rx="2" fill="#EEF3F8" stroke="#DCE3EB"/>
        <text x="472" y="60" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#243B53">あ</text>
        <rect x="512" y="40" width="68" height="30" rx="2" fill="none" stroke="#3478B9"/>
        <text x="546" y="60" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#3478B9">メニュー</text>
        <g font-family="sans-serif">
          <rect x="48" y="112" width="168" height="80" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <text x="66" y="146" font-size="15" fill="#243B53">館内マップ</text>
          <text x="66" y="170" font-size="11" fill="#5F7085">展示を見てまわる</text>
          <rect x="236" y="112" width="168" height="80" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <text x="254" y="146" font-size="15" fill="#243B53">惑星図鑑</text>
          <text x="254" y="170" font-size="11" fill="#5F7085">8つの惑星</text>
          <rect x="424" y="112" width="168" height="80" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <text x="442" y="146" font-size="15" fill="#243B53">化合物マップ</text>
          <text x="442" y="170" font-size="11" fill="#5F7085">元素の組み合わせ</text>
          <rect x="48" y="208" width="168" height="80" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <text x="66" y="242" font-size="15" fill="#243B53">反応ラボ</text>
          <text x="66" y="266" font-size="11" fill="#5F7085">電気分解とクイズ</text>
          <rect x="236" y="208" width="168" height="80" rx="4" fill="#FFFFFF" stroke="#DCE3EB"/>
          <text x="254" y="242" font-size="15" fill="#243B53">元素カード帳</text>
          <text x="254" y="266" font-size="11" fill="#5F7085">集めたカード</text>
          <rect x="424" y="208" width="168" height="80" rx="4" fill="#EEF3F8" stroke="#3478B9"/>
          <text x="442" y="242" font-size="15" fill="#3478B9">チュートリアル</text>
          <text x="442" y="266" font-size="11" fill="#5F7085">もう一度見る</text>
        </g>
      </svg>
    `
  }
];

function progressDots() {
  return STEPS.map((_, index) => `
    <span class="tutorial__dot ${index === step ? 'is-active' : ''}" aria-hidden="true"></span>
  `).join('');
}

function renderTutorial() {
  if (!overlay) return;
  const item = STEPS[step];
  overlay.innerHTML = `
    <div class="tutorial__panel">
      <div class="tutorial__top">
        <span>使い方ガイド</span>
        <b>${step + 1} / ${STEPS.length}</b>
      </div>
      <div class="tutorial__scene">${item.art}</div>
      <div class="tutorial__body">
        <h2 id="tutorialTitle">${esc(item.title)}</h2>
        <p>${esc(item.body)}</p>
        <ul class="tutorial__points">
          ${item.points.map((point) => `<li>${esc(point)}</li>`).join('')}
        </ul>
      </div>
      <div class="tutorial__dots">${progressDots()}</div>
      <div class="tutorial__actions">
        <button class="tutorial__skip" type="button" data-action="tutorial-skip">スキップ</button>
        <div class="tutorial__nav">
          <button class="btn-pop btn-pop--ghost btn-pop--sm" type="button" data-action="tutorial-prev" ${step === 0 ? 'disabled' : ''}>戻る</button>
          <button class="btn-pop btn-pop--coral btn-pop--sm" type="button" data-action="tutorial-next">
            ${step === STEPS.length - 1 ? 'はじめる' : '次へ'} <span class="btn-pop__arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function onKeydown(event) {
  if (!overlay) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeTutorial();
    return;
  }
  if (event.key !== 'Tab') return;
  const focusable = overlay.querySelectorAll('button:not([disabled]), [href], input, select, textarea');
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function markDone() {
  try {
    window.localStorage.setItem(DONE_KEY, '1');
  } catch {
    // 保存できない環境でも、この画面のあいだは動作します。
  }
}

export function openTutorial() {
  if (overlay) {
    step = 0;
    renderTutorial();
    return;
  }
  lastFocus = document.activeElement;
  overlay = document.createElement('div');
  overlay.className = 'tutorial';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'tutorialTitle');
  step = 0;
  renderTutorial();
  document.body.appendChild(overlay);
  document.documentElement.classList.add('tutorial-open');
  document.addEventListener('keydown', onKeydown);
  overlay.querySelector('[data-action="tutorial-next"]')?.focus();
}

export function closeTutorial() {
  markDone();
  if (overlay) {
    overlay.remove();
    overlay = null;
  }
  document.documentElement.classList.remove('tutorial-open');
  document.removeEventListener('keydown', onKeydown);
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  lastFocus = null;
}

export function nextTutorial() {
  if (step >= STEPS.length - 1) {
    closeTutorial();
    return;
  }
  step += 1;
  renderTutorial();
  overlay?.querySelector('[data-action="tutorial-next"]')?.focus();
}

export function prevTutorial() {
  if (step <= 0) return;
  step -= 1;
  renderTutorial();
  overlay?.querySelector('[data-action="tutorial-next"]')?.focus();
}

export function skipTutorial() {
  closeTutorial();
}

export function maybeShowTutorial() {
  try {
    if (window.localStorage.getItem(DONE_KEY) === '1') return;
  } catch {
    // 保存できない環境では毎回表示します。
  }
  openTutorial();
}
