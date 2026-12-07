/** QRスキャン・展示クイズ・惑星調査・電気分解ビルダーなど、操作フロー全般。 */
import { api } from './api.js';
import {
  store,
  elementOf,
  exhibitOf,
  planetOf,
  reactionOf,
  problemOf,
  isElementFound,
  isPlanetSurveyed,
  isReactionCompleted,
  isProblemSolved,
  foundRelatedCount
} from './store.js';
import {
  esc,
  openModal,
  setModalHeader,
  setModalBody,
  closeModal,
  showToast,
  confetti,
  formatDate
} from './ui.js';
import { renderElementDetail, elementArtUrl } from './views.js';
import { initDnd } from './dnd.js';
import { focusNode } from './roadmap.js';
import { focusCompoundNode } from './compounds.js';
import { setTextMode, toggleTextMode } from './text.js';
import {
  openTutorial,
  closeTutorial,
  nextTutorial,
  prevTutorial,
  skipTutorial
} from './tutorial.js';

const scanFlow = {
  exhibitId: null,
  scan: null,
  exhibit: null,
  busy: false,
  stream: null,
  rafId: null,
  scanning: false
};

const reactionFlow = {
  reactionId: null,
  placed: [],
  selected: null,
  quizStep: false,
  note: '',
  forceBuild: false
};

const problemFlow = {
  problemId: null,
  step: 'type',
  busy: false,
  retry: false
};

let activePlanetId = null;

function formatProduct(product) {
  if (!product) return '';
  const coefficient = Number(product.coefficient) || 1;
  return coefficient > 1 ? `${coefficient}${product.formula}` : product.formula;
}

/**
 * 小さな注記。flex で「※」と本文を分けるため、本文は必ず1つの span にまとめます
 * （strong などを直接置くと flex アイテムに分割され、文章の順序が崩れるため）。
 */
function dossierFine(html, { top = false, center = false, mark = true } = {}) {
  const classes = ['dossier-fine'];
  if (top) classes.push('dossier-fine--top');
  if (center) classes.push('dossier-fine--center');
  const marker = mark ? '<span class="dossier-fine__mark" aria-hidden="true">※</span>' : '';
  return `
    <p class="${classes.join(' ')}">
      ${marker}
      <span class="dossier-fine__body">${html}</span>
    </p>
  `;
}

function resetScanFlow() {
  scanFlow.exhibitId = null;
  scanFlow.scan = null;
  scanFlow.exhibit = null;
  scanFlow.busy = false;
}

function resetReactionFlow() {
  reactionFlow.reactionId = null;
  reactionFlow.placed = [];
  reactionFlow.selected = null;
  reactionFlow.quizStep = false;
  reactionFlow.note = '';
  reactionFlow.forceBuild = false;
}

/* ==========================================================================
   QRスキャン
   ========================================================================== */
function setQrStatus(text) {
  const status = document.getElementById('qrStatus');
  if (status) status.textContent = text || '';
}

function stopQrCamera() {
  scanFlow.scanning = false;
  if (scanFlow.rafId) {
    window.cancelAnimationFrame(scanFlow.rafId);
    scanFlow.rafId = null;
  }
  if (scanFlow.stream) {
    scanFlow.stream.getTracks().forEach((track) => track.stop());
    scanFlow.stream = null;
  }
  const video = document.getElementById('qrVideo');
  if (video) {
    video.srcObject = null;
    video.classList.remove('is-live');
  }
  const idle = document.getElementById('qrIdle');
  if (idle) idle.style.display = '';
}

export function leaveScanView() {
  stopQrCamera();
  scanFlow.busy = false;
  scanFlow.scan = null;
  scanFlow.exhibit = null;
  scanFlow.exhibitId = null;
  store.ui.scanExhibitId = null;
}

export function openScanView(exhibitId = null) {
  store.ui.scanExhibitId = exhibitId || null;
  if (store.ui.view === 'scan') {
    stopQrCamera();
    store.notify();
    return;
  }
  window.location.hash = '#scan';
}

function tickQrFrame() {
  if (!scanFlow.scanning) return;
  const video = document.getElementById('qrVideo');
  const canvas = document.getElementById('qrCanvas');
  if (!video || !canvas) return;

  if (video.readyState < 2 || !video.videoWidth) {
    scanFlow.rafId = window.requestAnimationFrame(tickQrFrame);
    return;
  }

  const width = video.videoWidth;
  const height = video.videoHeight;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(video, 0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);

  if (typeof window.jsQR === 'function') {
    const result = window.jsQR(image.data, width, height, { inversionAttempts: 'dontInvert' });
    if (result?.data) {
      stopQrCamera();
      setQrStatus('QRコードを読み取りました…');
      scanCode(result.data);
      return;
    }
  }

  scanFlow.rafId = window.requestAnimationFrame(tickQrFrame);
}

async function startQrCamera() {
  if (scanFlow.stream) return;
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    setQrStatus('この環境ではカメラを使えません。下のコード入力を使ってください。');
    return;
  }
  if (typeof window.jsQR !== 'function') {
    setQrStatus('QR読み取りライブラリを読み込めませんでした。コード入力を使ってください。');
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    });
    scanFlow.stream = stream;
    const video = document.getElementById('qrVideo');
    const idle = document.getElementById('qrIdle');
    if (!video) {
      stream.getTracks().forEach((track) => track.stop());
      scanFlow.stream = null;
      return;
    }
    video.srcObject = stream;
    video.classList.add('is-live');
    if (idle) idle.style.display = 'none';
    await video.play();
    setQrStatus('QRコードをさがしています…');
    scanFlow.scanning = true;
    scanFlow.rafId = window.requestAnimationFrame(tickQrFrame);
  } catch {
    stopQrCamera();
    setQrStatus('カメラを起動できませんでした。下のコード入力を使ってください。');
  }
}

async function scanCode(rawCode) {
  if (scanFlow.busy) return;
  scanFlow.busy = true;
  stopQrCamera();
  try {
    const result = await api.scan(rawCode);
    store.setState(result.state);
    scanFlow.scan = result.scan;
    scanFlow.exhibit = result.exhibit;
    scanFlow.busy = false;
    openScanQuiz();
  } catch (error) {
    scanFlow.busy = false;
    setQrStatus(error.message);
    showToast(error.message, 'error');
  }
}

function scanQuizBody(exhibit) {
  return `
    ${dossierFine(`QRコード「<strong>${esc(exhibit.qrCode)}</strong>」を読み取りました。${esc(exhibit.title)}のクイズに正解すると、元素カードが手に入ります。`, { top: true })}
    <div class="quiz">
      <p class="quiz__question">${esc(exhibit.quiz.question)}</p>
      <div class="quiz__choices">
        ${exhibit.quiz.options.map((option, index) => `
          <button class="quiz-choice" type="button" data-action="answer-scan" data-index="${index}">
            <span class="quiz-choice__letter">${'ABC'[index]}</span>
            <span>${esc(option)}</span>
          </button>
        `).join('')}
      </div>
      <div class="quiz-feedback" id="scanFeedback" role="status"></div>
    </div>
  `;
}

function openScanQuiz() {
  const exhibit = scanFlow.exhibit;
  if (!exhibit) return;
  openModal({
    title: `${exhibit.title} クイズ`,
    kicker: 'QR読み取り / ステップ2',
    subtitle: exhibit.place,
    tone: 'sky',
    size: 'lg',
    body: scanQuizBody(exhibit)
  });
}

function scanResultBody(exhibit, result) {
  const newly = new Set(result.newlyAwarded || []);
  const awardCards = exhibit.elements.map((code) => {
    const element = elementOf(code);
    return `
      <div class="award-card" style="--el-color:${esc(element?.color || '#e0a63c')}">
        <img src="${elementArtUrl(code)}" alt="" loading="lazy">
        <b>${esc(code)}</b>
        <small>${newly.has(code) ? '新規 / ' : ''}${esc(element?.name || '')}</small>
      </div>
    `;
  }).join('');

  return `
    <div class="result">
      <span class="result__kicker">DISCOVERY CONFIRMED / ${esc(exhibit.place)}</span>
      <h2>${newly.size ? 'あたらしい元素を発見。' : '調査に成功。'}</h2>
      <p>${esc(result.message)} ${newly.size ? '元素カードが図鑑に登録されました。' : 'このエリアの元素カードは、すでに図鑑に入っています。'}</p>
      <div class="award-grid">${awardCards}</div>
      <div class="dossier-actions">
        <button class="btn-pop btn-pop--sun" type="button" data-view="roadmap" data-bs-dismiss="modal">ロードマップを見る <span class="btn-pop__arrow" aria-hidden="true">→</span></button>
        <button class="btn-pop btn-pop--ghost" type="button" data-view="museum" data-bs-dismiss="modal">館内にもどる</button>
      </div>
    </div>
  `;
}

function paintScanResult(result) {
  const exhibit = scanFlow.exhibit;
  if (!exhibit) return;
  setModalHeader({
    title: '元素を発見',
    kicker: '発見完了',
    subtitle: `${exhibit.title}の調査完了`,
    tone: 'stars'
  });
  setModalBody(scanResultBody(exhibit, result));
}

async function answerScan(button, index) {
  if (!scanFlow.exhibit || scanFlow.busy) return;
  scanFlow.busy = true;
  button.disabled = true;
  try {
    const result = await api.answerExhibit(scanFlow.exhibit.id, index, scanFlow.scan?.id);
    store.setState(result.state);
    if (!result.correct) {
      button.classList.add('is-wrong');
      const feedback = document.getElementById('scanFeedback');
      if (feedback) feedback.textContent = result.message;
      showToast(result.message, 'error', 2600);
      button.disabled = false;
      scanFlow.busy = false;
      return;
    }
    scanFlow.busy = false;
    confetti();
    paintScanResult(result);
  } catch (error) {
    scanFlow.busy = false;
    button.disabled = false;
    showToast(error.message, 'error');
  }
}

/* ==========================================================================
   惑星調査
   ========================================================================== */
function planetQuizBody(planet) {
  return `
    <div class="subject" style="--el-color:${esc(planet.color)}">
      <div class="subject__visual">
        <span class="planet-orb ${planet.hasRing ? 'planet-orb--ringed' : ''}" style="--planet-color:${esc(planet.color)}" aria-hidden="true"></span>
      </div>
      <div class="subject__copy">
        <span class="subject__no">PLANET / ${esc(planet.id.toUpperCase())}</span>
        <h2>${esc(planet.name)}</h2>
        <p>${esc(planet.description)}</p>
      </div>
    </div>
    <div class="el-chip-row" style="margin-bottom:20px">${planet.elements.map((code) => {
      const element = elementOf(code);
      const found = isElementFound(code);
      return `<span class="el-chip ${found ? '' : 'is-locked'}" style="--el-color:${esc(element?.color || '#8f8676')}"><b>${esc(code)}</b><span>${found ? esc(element?.name || '') : '未発見'}</span></span>`;
    }).join('')}</div>
    <div class="quiz">
      <p class="quiz__question">${esc(planet.quiz.question)}</p>
      <div class="quiz__choices">
        ${planet.quiz.options.map((option, index) => `
          <button class="quiz-choice" type="button" data-action="answer-planet" data-index="${index}">
            <span class="quiz-choice__letter">${'ABC'[index]}</span>
            <span>${esc(option)}</span>
          </button>
        `).join('')}
      </div>
      <div class="quiz-feedback" id="planetFeedback" role="status"></div>
    </div>
  `;
}

function planetSurveyedBody(planet) {
  return `
    <div class="result">
      <span class="result__kicker">SURVEY FILED / ${esc(planet.id.toUpperCase())}</span>
      <h2>${esc(planet.name)}の調査ノート</h2>
      <p>${esc(planet.description)}</p>
      <div class="el-chip-row" style="margin:18px 0">${planet.elements.map((code) => {
        const element = elementOf(code);
        return `<span class="el-chip" style="--el-color:${esc(element?.color || '#8f8676')}"><b>${esc(code)}</b><span>${esc(element?.name || '')}</span></span>`;
      }).join('')}</div>
      <span class="status-badge is-done">調査完了</span>
      ${dossierFine('惑星の特徴と元素の関係を図鑑に記録しました。関連する元素の知識を、ロードマップでさらに広げてみよう。')}
      <div class="dossier-actions">
        <button class="btn-pop btn-pop--sun" type="button" data-view="roadmap" data-bs-dismiss="modal">ロードマップを見る <span class="btn-pop__arrow" aria-hidden="true">→</span></button>
        <button class="btn-pop btn-pop--ghost" type="button" data-view="planets" data-bs-dismiss="modal">惑星図鑑へ</button>
      </div>
    </div>
  `;
}

export function openPlanetFlow(planetId) {
  const planet = planetOf(planetId);
  if (!planet) return;
  activePlanetId = planet.id;
  const surveyed = isPlanetSurveyed(planet.id);
  const found = foundRelatedCount(planet.elements);
  let body;

  if (surveyed) {
    body = planetSurveyedBody(planet);
  } else if (found === 0) {
    body = `
      <div class="locked-sheet">
        <span class="locked-sheet__no">PLANET / ${esc(planet.id.toUpperCase())}</span>
        <div class="locked-sheet__glyph">${esc(planet.name.slice(0, 1))}</div>
        <b>関連する元素カードが必要です</b>
        <p>${esc(planet.name)}を調査するには、館内で関連する元素を1つ以上見つけよう。展示のQRコードを読み取って元素カードを集めてから戻ってきてね。</p>
      </div>
      <div class="el-chip-row" style="justify-content:center;margin:18px 0">${planet.elements.map((code) => {
        const element = elementOf(code);
        return `<span class="el-chip is-locked" style="--el-color:${esc(element?.color || '#8f8676')}"><b>${esc(code)}</b><span>未発見</span></span>`;
      }).join('')}</div>
      <div class="dossier-actions">
        <button class="btn-pop btn-pop--coral" type="button" data-action="open-scan" data-bs-dismiss="modal">QR読み取り所へ <span class="btn-pop__arrow" aria-hidden="true">→</span></button>
      </div>
    `;
  } else {
    body = planetQuizBody(planet);
  }

  openModal({
    title: `${planet.name}を調査`,
    kicker: '惑星調査',
    subtitle: surveyed ? '調査済みの惑星ノート' : found === 0 ? '元素カードを集めよう' : 'クイズに挑戦しよう',
    tone: 'sky',
    size: 'lg',
    body
  });
}

async function answerPlanet(button, index) {
  const planet = planetOf(activePlanetId);
  if (!planet) return;
  if (button.disabled) return;
  button.disabled = true;
  try {
    const result = await api.answerPlanet(planet.id, index);
    store.setState(result.state);
    if (!result.correct) {
      button.classList.add('is-wrong');
      const feedback = document.getElementById('planetFeedback');
      if (feedback) feedback.textContent = result.message;
      showToast(result.message, 'error', 2600);
      button.disabled = false;
      return;
    }
    confetti();
    openModal({
      title: '惑星の調査完了',
      kicker: '惑星調査完了',
      subtitle: `${planet.name}の調査ノート`,
      tone: 'stars',
      size: 'lg',
      body: planetSurveyedBody(planet)
    });
  } catch (error) {
    button.disabled = false;
    showToast(error.message, 'error');
  }
}

/* ==========================================================================
   電気分解ビルダー
   ========================================================================== */
function equationMarkup(reaction, productIds) {
  const ids = Array.isArray(productIds) ? productIds : [];
  const right = Array.from({ length: reaction.slots }, (_, index) => {
    const id = ids[index];
    const product = id ? reaction.products.find((item) => item.id === id) : null;
    return product
      ? `<i>${esc(formatProduct(product))}</i>`
      : '<i class="is-empty">?</i>';
  }).join('<b>+</b>');

  return `
    <div class="reaction-equation">
      <span class="reaction-equation__left">${esc(reaction.leftFormula)}</span>
      <span class="reaction-equation__arrow">→</span>
      <span class="reaction-equation__right">${right}</span>
    </div>
  `;
}

function reactionBuilderBody(reaction) {
  const placedCount = reactionFlow.placed.filter(Boolean).length;
  const allFilled = placedCount === reaction.slots;
  const statusText = reactionFlow.note
    || (allFilled
      ? '右辺がそろったよ。「右辺をチェック」で確かめよう。'
      : `あと ${reaction.slots - placedCount} 枠。生成物カードを枠に置いてね。`);

  return `
    ${dossierFine(`<strong>${esc(reaction.name)}</strong>：${esc(reaction.description)}`, { top: true })}
    ${equationMarkup(reaction, reactionFlow.placed)}
    <div class="builder">
      <section class="builder__panel" aria-label="生成物カード">
        <h3 class="builder__title"><span>01</span> 生成物カードをえらぶ</h3>
        <div class="card-tray">
          ${reaction.products.map((product) => `
            <button class="drag-card ${reactionFlow.selected === product.id ? 'is-selected' : ''}" type="button"
              data-product="${esc(product.id)}" data-ghost="${esc(formatProduct(product))}"
              aria-label="${esc(product.label)} ${esc(formatProduct(product))}を選ぶ" aria-pressed="${reactionFlow.selected === product.id}">
              <b>${esc(formatProduct(product))}</b>
              <small>${esc(product.label)}</small>
            </button>
          `).join('')}
        </div>
        <p class="builder__hint">カードをドラッグして枠へ。スマホはタップしてから枠をタップしてもOK！</p>
      </section>

      <section class="builder__panel" aria-label="右辺の生成物を置く枠">
        <h3 class="builder__title"><span>02</span> 右辺を組み立てる</h3>
        <div class="slot-grid">
          ${Array.from({ length: reaction.slots }, (_, index) => {
            const id = reactionFlow.placed[index];
            const product = id ? reaction.products.find((item) => item.id === id) : null;
            return `
              <button class="chem-slot ${product ? 'is-filled' : ''}" type="button" data-action="reaction-slot" data-slot="${index}"
                style="--chem-color:${esc(reaction.color)}"
                aria-label="${product ? `${esc(product.label)}がセットされています。タップで外す` : '空の枠。選択中の生成物を置く'}">
                <b>${product ? esc(formatProduct(product)) : '＋'}</b>
                <small>${product ? esc(product.label) : 'ここへ置く'}</small>
              </button>
            `;
          }).join('')}
        </div>
        <div class="builder-status ${allFilled ? 'is-ok' : ''}">${esc(statusText)}</div>
        <p class="builder__hint">係数つきのカードは「分子がいくつできるか」を表しています。実際に薬品を電気分解する操作ではありません。</p>
      </section>
    </div>
    <div class="dossier-actions">
      <button class="btn-pop btn-pop--coral" type="button" data-action="reaction-check" ${allFilled ? '' : 'disabled'}>
        右辺をチェック <span class="btn-pop__arrow" aria-hidden="true">→</span>
      </button>
      <button class="btn-pop btn-pop--ghost" type="button" data-action="reaction-reset">入れ直す</button>
    </div>
  `;
}

function reactionQuizBody(reaction) {
  return `
    ${equationMarkup(reaction, reactionFlow.placed)}
    <div class="slot-grid slot-grid--review">
      ${reactionFlow.placed.map((id) => {
        const product = reaction.products.find((item) => item.id === id);
        if (!product) return '';
        return `<span class="chem-slot is-filled" style="--chem-color:${esc(reaction.color)};cursor:default"><b>${esc(formatProduct(product))}</b><small>${esc(product.label)}</small></span>`;
      }).join('')}
    </div>
    <div class="quiz">
      <p class="quiz__question">${esc(reaction.quiz.question)}</p>
      <div class="quiz__choices">
        ${reaction.quiz.options.map((option, index) => `
          <button class="quiz-choice" type="button" data-action="answer-reaction" data-index="${index}">
            <span class="quiz-choice__letter">${'ABC'[index]}</span>
            <span>${esc(option)}</span>
          </button>
        `).join('')}
      </div>
      <div class="quiz-feedback" id="reactionFeedback" role="status"></div>
    </div>
    <div class="dossier-actions">
      <button class="btn-pop btn-pop--ghost" type="button" data-action="reaction-back">カードを組み直す</button>
    </div>
  `;
}

function completedReactionBody(reaction, productIds) {
  const solution = productIds?.length
    ? productIds
    : store.state.reactionSolutions?.[reaction.id] || [];
  return `
    <div class="result">
      <span class="result__kicker">ELECTROLYSIS CONFIRMED / ${esc(reaction.name)}</span>
      <h2>${esc(reaction.leftFormula)} の電気分解</h2>
      ${equationMarkup(reaction, solution)}
      <p>${esc(reaction.note)}</p>
      <div class="el-chip-row" style="margin:14px 0">${reaction.elements.map((code) => {
        const element = elementOf(code);
        return `<span class="el-chip" style="--el-color:${esc(element?.color || '#8f8676')}"><b>${esc(code)}</b><span>${esc(element?.name || '')}</span></span>`;
      }).join('')}</div>
      <span class="status-badge is-done">完成済み</span>
      <div class="dossier-actions">
        <button class="btn-pop btn-pop--mint" type="button" data-action="retry-reaction">もう一度組み立てる</button>
        <button class="btn-pop btn-pop--ghost" type="button" data-view="roadmap" data-bs-dismiss="modal">ロードマップを見る</button>
      </div>
    </div>
  `;
}

function paintReaction() {
  const reaction = reactionOf(reactionFlow.reactionId);
  if (!reaction) return;

  if (reactionFlow.quizStep) {
    setModalHeader({
      title: `${reaction.name} 電極クイズ`,
      kicker: '電気分解ラボ / ステップ2',
      subtitle: '右辺は完成！最後に電極で起こる反応をたしかめよう',
      tone: 'mint'
    });
    setModalBody(reactionQuizBody(reaction));
    return;
  }

  if (isReactionCompleted(reaction.id) && !reactionFlow.forceBuild) {
    setModalHeader({
      title: `${reaction.name}`,
      kicker: '電気分解メモ',
      subtitle: `${reaction.leftFormula}｜完成済みの反応ノート`,
      tone: 'mint'
    });
    setModalBody(completedReactionBody(reaction));
    return;
  }

  setModalHeader({
    title: `${reaction.name}`,
    kicker: '電気分解ラボ / ステップ1',
    subtitle: `${reaction.leftFormula}｜右辺の生成物を組み立てる`,
    tone: 'mint'
  });
  setModalBody(reactionBuilderBody(reaction));
}

export function openReactionFlow(reactionId) {
  const reaction = reactionOf(reactionId);
  if (!reaction) return;
  reactionFlow.reactionId = reactionId;
  reactionFlow.placed = Array.from({ length: reaction.slots }, () => null);
  reactionFlow.selected = null;
  reactionFlow.quizStep = false;
  reactionFlow.note = '';
  reactionFlow.forceBuild = false;

  const modal = document.getElementById('gameModal');
  if (modal?.classList.contains('show')) {
    paintReaction();
    return;
  }
  openModal({
    title: `${reaction.name}`,
    kicker: '電気分解ラボ',
    subtitle: reaction.leftFormula,
    tone: 'mint',
    size: 'lg',
    body: ''
  });
  paintReaction();
}

export function selectReactionProduct(productId) {
  if (!reactionFlow.reactionId) return;
  reactionFlow.selected = reactionFlow.selected === productId ? null : productId;
  reactionFlow.note = reactionFlow.selected ? '生成物を選択中。空き枠をタップしてね。' : '';
  paintReaction();
}

export function dropReactionProduct(slotIndex, productId) {
  if (!reactionFlow.reactionId) return;
  const reaction = reactionOf(reactionFlow.reactionId);
  if (!reaction) return;
  if (!reaction.products.some((product) => product.id === productId)) return;
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= reaction.slots) return;

  const existing = reactionFlow.placed.indexOf(productId);
  if (existing >= 0) reactionFlow.placed[existing] = null;
  reactionFlow.placed[slotIndex] = productId;
  reactionFlow.selected = null;
  reactionFlow.note = '生成物をセットしたよ！';
  paintReaction();
}

function handleReactionSlot(index) {
  if (!reactionFlow.reactionId) return;
  if (reactionFlow.placed[index]) {
    reactionFlow.placed[index] = null;
    reactionFlow.note = 'カードを外しました。';
    paintReaction();
    return;
  }
  if (!reactionFlow.selected) {
    showToast('先に生成物カードを選んでね。カードを枠へドラッグしてもOK！', 'info');
    return;
  }
  dropReactionProduct(index, reactionFlow.selected);
}

async function checkReaction(button) {
  const reaction = reactionOf(reactionFlow.reactionId);
  if (!reaction) return;
  if (reactionFlow.placed.some((id) => !id)) {
    showToast('すべての枠に生成物を置いてね。', 'info');
    return;
  }
  button.disabled = true;
  try {
    const result = await api.checkReaction(reaction.id, reactionFlow.placed);
    if (!result.correct) {
      reactionFlow.note = result.message;
      showToast(result.message, 'error');
      button.disabled = false;
      paintReaction();
      return;
    }
    reactionFlow.note = result.message;
    reactionFlow.quizStep = true;
    paintReaction();
  } catch (error) {
    button.disabled = false;
    showToast(error.message, 'error');
  }
}

async function answerReaction(button, index) {
  const reaction = reactionOf(reactionFlow.reactionId);
  if (!reaction || button.disabled) return;
  button.disabled = true;
  try {
    const result = await api.answerReaction(reaction.id, index, reactionFlow.placed);
    store.setState(result.state);
    if (!result.correct) {
      button.classList.add('is-wrong');
      const feedback = document.getElementById('reactionFeedback');
      if (feedback) feedback.textContent = result.message;
      showToast(result.message, 'error', 2600);
      button.disabled = false;
      return;
    }
    confetti();
    openModal({
      title: '電気分解を完成',
      kicker: '電気分解マスター',
      subtitle: `${reaction.leftFormula}｜${reaction.name}`,
      tone: 'stars',
      size: 'lg',
      body: completedReactionBody(reaction, result.answer || reactionFlow.placed)
    });
  } catch (error) {
    button.disabled = false;
    showToast(error.message, 'error');
    if (error.status === 400) {
      reactionFlow.quizStep = false;
      paintReaction();
    }
  }
}

/* ==========================================================================
   反応クイズ（電気分解以外の反応）
   ========================================================================== */
function problemEquation(problem, solved) {
  const right = solved
    ? store.state.problemSolutions?.[problem.id]?.rightFormula || '?'
    : '?';
  return `
    <div class="reaction-equation">
      <span class="reaction-equation__left">${esc(problem.leftFormula)}</span>
      <span class="reaction-equation__arrow">→</span>
      <span class="reaction-equation__right"><i>${esc(right)}</i></span>
    </div>
  `;
}

function problemProgressMarkup(problem) {
  const steps = store.state.problemSteps?.[problem.id] || { type: false, product: false };
  return `
    <div class="problem-progress">
      <span class="${steps.type ? 'is-ok' : ''}">01 / 反応の種類</span>
      <span class="${steps.product ? 'is-ok' : ''}">02 / 生成物</span>
    </div>
  `;
}

function problemQuizBody(problem, step) {
  const isType = step === 'type';
  const options = isType ? problem.categoryOptions : problem.productOptions;
  const question = isType ? 'この反応はどの種類？' : '右辺にできるものはどれ？';
  return `
    ${dossierFine(`<strong>${esc(problem.title)}</strong>：反応式の左辺から、変化のなかみを考えよう。`, { top: true })}
    ${problemEquation(problem, false)}
    ${problemProgressMarkup(problem)}
    <div class="quiz">
      <p class="quiz__question">${esc(question)}</p>
      <div class="quiz__choices">
        ${options.map((option, index) => `
          <button class="quiz-choice" type="button" data-action="answer-problem" data-index="${index}">
            <span class="quiz-choice__letter">${'ABCD'[index]}</span>
            <span>${esc(option)}</span>
          </button>
        `).join('')}
      </div>
      <div class="quiz-feedback" id="problemFeedback" role="status"></div>
    </div>
  `;
}

function problemSolvedBody(problem) {
  const solution = store.state.problemSolutions?.[problem.id];
  return `
    <div class="result">
      <span class="result__kicker">REACTION CONFIRMED / ${esc(problem.id.toUpperCase())}</span>
      <h2>${esc(problem.title)}</h2>
      ${problemEquation(problem, true)}
      <p>${esc(solution?.explanation || '')}</p>
      <div class="el-chip-row" style="margin:14px 0">${problem.elements.map((code) => {
        const element = elementOf(code);
        return `<span class="el-chip" style="--el-color:${esc(element?.color || '#8f8676')}"><b>${esc(code)}</b><span>${esc(element?.name || '')}</span></span>`;
      }).join('')}</div>
      <span class="status-badge is-done">解決済み</span>
      <div class="dossier-actions">
        <button class="btn-pop btn-pop--ghost" type="button" data-action="retry-problem">もう一度とく</button>
        <button class="btn-pop btn-pop--ghost" type="button" data-view="reactions" data-bs-dismiss="modal">反応ラボへ</button>
      </div>
    </div>
  `;
}

function paintProblem() {
  const problem = problemOf(problemFlow.problemId);
  if (!problem) return;

  if (isProblemSolved(problem.id) && !problemFlow.retry) {
    setModalHeader({
      title: `${problem.title}`,
      kicker: '反応クイズ / 正解',
      subtitle: `${problem.leftFormula}｜解決済みの反応ノート`,
      tone: 'mint'
    });
    setModalBody(problemSolvedBody(problem));
    return;
  }

  const isProduct = problemFlow.step === 'product';
  setModalHeader({
    title: `${problem.title}`,
    kicker: `REACTION QUIZ / STEP ${isProduct ? 2 : 1}`,
    subtitle: isProduct ? '右辺にできるものを選ぼう' : '反応の種類を選ぼう',
    tone: 'mint'
  });
  setModalBody(problemQuizBody(problem, problemFlow.step));
}

export function openProblemFlow(problemId) {
  const problem = problemOf(problemId);
  if (!problem) return;
  problemFlow.problemId = problemId;
  problemFlow.busy = false;
  problemFlow.retry = false;
  const steps = store.state.problemSteps?.[problemId];
  problemFlow.step = steps?.type && !isProblemSolved(problemId) ? 'product' : 'type';

  const modal = document.getElementById('gameModal');
  if (modal?.classList.contains('show')) {
    paintProblem();
    return;
  }
  openModal({
    title: problem.title,
    kicker: '反応クイズ',
    subtitle: problem.leftFormula,
    tone: 'mint',
    size: 'lg',
    body: ''
  });
  paintProblem();
}

async function answerProblem(button, index) {
  const problem = problemOf(problemFlow.problemId);
  if (!problem || problemFlow.busy) return;
  problemFlow.busy = true;
  button.disabled = true;
  try {
    const result = await api.answerProblem(problem.id, problemFlow.step, index);
    store.setState(result.state);
    if (!result.correct) {
      button.classList.add('is-wrong');
      const feedback = document.getElementById('problemFeedback');
      if (feedback) feedback.textContent = result.message;
      showToast(result.message, 'error', 2600);
      button.disabled = false;
      problemFlow.busy = false;
      return;
    }
    problemFlow.busy = false;
    if (!result.solved) {
      problemFlow.step = 'product';
      showToast(result.message, 'success', 2200);
      paintProblem();
      return;
    }
    problemFlow.retry = false;
    confetti();
    paintProblem();
  } catch (error) {
    problemFlow.busy = false;
    button.disabled = false;
    showToast(error.message, 'error');
  }
}

/* ==========================================================================
   その他のモーダル
   ========================================================================== */
export function openElementFlow(code) {
  const element = elementOf(code);
  if (!element) return;
  const found = isElementFound(code);
  openModal({
    title: found ? `${element.code}｜${element.name}` : `${element.code}｜未発見の元素`,
    kicker: '元素カード',
    subtitle: found ? `${element.category}｜原子番号 ${element.atomicNumber}` : '館内で情報カードを探そう',
    tone: found ? 'sky' : '',
    size: 'lg',
    body: renderElementDetail(code)
  });
}

export function openResetFlow() {
  const { state, catalog } = store;
  openModal({
    title: '進捗をリセットしますか？',
    kicker: '記録のリセット',
    subtitle: 'この操作は取り消せません',
    size: 'md',
    body: `
      <div class="danger-panel">
        <span class="danger-panel__mark" aria-hidden="true">!</span>
        <div>
          <b>集めた記録がすべて消えます</b>
          <p>元素カード（${state.foundElements.length}枚）、惑星調査（${state.surveyedPlanets.length}個）、電気分解（${state.completedReactions.length}個）、クイズ履歴、QRスキャン履歴（${state.scanCount}件）がデータベースから削除されます。</p>
        </div>
      </div>
      <div class="dossier-actions">
        <button class="btn-pop btn-pop--ghost" type="button" data-bs-dismiss="modal">やめる</button>
        <button class="btn-pop btn-pop--coral" type="button" data-action="confirm-reset">リセットする</button>
      </div>
      ${dossierFine(`図鑑データ（${catalog.elements.length}元素・${catalog.planets.length}惑星・${catalog.reactions.length}電気分解）は残ります。`, { center: true, mark: false })}
    `
  });
}

async function confirmReset(button) {
  button.disabled = true;
  try {
    const { state } = await api.reset();
    store.setState(state);
    store.ui.focusedNode = null;
    closeModal();
    showToast('進捗をリセットしました。また最初からたんけんしよう！', 'success');
  } catch (error) {
    button.disabled = false;
    showToast(error.message, 'error');
  }
}

/* ==========================================================================
   アクションディスパッチャ & 初期化
   ========================================================================== */
export async function handleAction(action, element) {
  switch (action) {
    case 'toggle-text-mode': {
      const mode = toggleTextMode();
      store.notify();
      showToast(mode === 'kana' ? 'ひらがな表示に切り替えました。' : 'ふつうの表示に戻しました。', 'success');
      break;
    }
    case 'set-text-mode': {
      const mode = setTextMode(element.dataset.mode);
      store.notify();
      showToast(mode === 'kana' ? 'ひらがな表示に切り替えました。' : 'ふつうの表示に戻しました。', 'success');
      break;
    }
    case 'open-tutorial':
      openTutorial();
      break;
    case 'tutorial-next':
      nextTutorial();
      break;
    case 'tutorial-prev':
      prevTutorial();
      break;
    case 'tutorial-skip':
      skipTutorial();
      break;
    case 'tutorial-close':
      closeTutorial();
      break;
    case 'focus-compound-node':
      focusCompoundNode(element.dataset.key);
      break;
    case 'open-scan':
      openScanView(element.dataset.exhibit || null);
      break;
    case 'qr-start':
      await startQrCamera();
      break;
    case 'qr-demo':
      await scanCode(element.dataset.code);
      break;
    case 'answer-scan':
      await answerScan(element, Number(element.dataset.index));
      break;
    case 'reaction-tab':
      store.ui.reactionTab = element.dataset.tab === 'quiz' ? 'quiz' : 'lab';
      store.notify();
      break;
    case 'open-problem':
      openProblemFlow(element.dataset.id);
      break;
    case 'answer-problem':
      await answerProblem(element, Number(element.dataset.index));
      break;
    case 'retry-problem':
      problemFlow.retry = true;
      problemFlow.step = 'type';
      paintProblem();
      break;
    case 'open-planet':
      openPlanetFlow(element.dataset.id);
      break;
    case 'answer-planet':
      await answerPlanet(element, Number(element.dataset.index));
      break;
    case 'open-reaction':
      openReactionFlow(element.dataset.id);
      break;
    case 'reaction-slot':
      handleReactionSlot(Number(element.dataset.slot));
      break;
    case 'reaction-reset':
      reactionFlow.placed = reactionFlow.placed.map(() => null);
      reactionFlow.selected = null;
      reactionFlow.note = 'すべての枠を空にしました。';
      reactionFlow.quizStep = false;
      paintReaction();
      break;
    case 'reaction-check':
      await checkReaction(element);
      break;
    case 'reaction-back':
      reactionFlow.quizStep = false;
      paintReaction();
      break;
    case 'answer-reaction':
      await answerReaction(element, Number(element.dataset.index));
      break;
    case 'retry-reaction':
      reactionFlow.forceBuild = true;
      reactionFlow.quizStep = false;
      reactionFlow.placed = reactionFlow.placed.map(() => null);
      reactionFlow.selected = null;
      reactionFlow.note = '';
      paintReaction();
      break;
    case 'open-element':
      openElementFlow(element.dataset.code);
      break;
    case 'open-compound':
      store.setCompoundFocus(`c:${element.dataset.id}`);
      if (store.ui.view === 'compounds') store.notify();
      else window.location.hash = '#compounds';
      break;
    case 'focus-node':
      focusNode(element.dataset.key);
      break;
    case 'reset':
      openResetFlow();
      break;
    case 'confirm-reset':
      await confirmReset(element);
      break;
    default:
      break;
  }
}

export function initFlows() {
  initDnd({
    onSelect: selectReactionProduct,
    onDrop: dropReactionProduct
  });

  document.addEventListener('submit', (event) => {
    if (event.target.id !== 'qrManualForm') return;
    event.preventDefault();
    const input = document.getElementById('qrManualInput');
    const code = input?.value.trim();
    if (!code) {
      showToast('コードを入力してください。', 'error');
      return;
    }
    scanCode(code);
  });

  const modal = document.getElementById('gameModal');
  modal?.addEventListener('hidden.bs.modal', () => {
    stopQrCamera();
    resetScanFlow();
    resetReactionFlow();
    activePlanetId = null;
  });
}
