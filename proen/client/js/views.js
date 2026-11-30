/** 各画面のHTMLを組み立てるビュー層。 */
import {
  store,
  elementOf,
  exhibitOf,
  isElementFound,
  isExhibitVisited,
  isPlanetSurveyed,
  isReactionCompleted,
  isProblemSolved,
  foundRelatedCount,
  overallStats
} from './store.js';
import { esc, formatDate } from './ui.js';
import { ROADMAP_GEOMETRY, nodePosition } from './roadmap.js';

const KIND_LABEL = {
  exhibit: 'EXHIBIT',
  planet: 'PLANET',
  reaction: 'LAB',
  problem: 'QUIZ'
};

export function elementArtUrl(code) {
  return `assets/elements/${String(code).toLowerCase()}.svg`;
}

export function qrAssetUrl(exhibit) {
  return `assets/qr/${exhibit.id}.svg`;
}

function elementChip(code, { compact = false } = {}) {
  const element = elementOf(code);
  const found = isElementFound(code);
  const color = element?.color || '#8f8676';
  const label = found ? element?.name || code : '未発見';
  return `
    <span class="el-chip ${found ? '' : 'is-locked'}" style="--el-color:${esc(color)}">
      <b>${esc(code)}</b>${compact ? '' : `<span>${esc(label)}</span>`}
    </span>
  `;
}

function progress(value, max, label) {
  const percent = max ? Math.round((value / max) * 100) : 0;
  return `
    <div class="progress-track" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">
      <i style="width:${percent}%"></i>
    </div>
  `;
}

function viewHead({ index, label, title, description, value = '', total = '' }) {
  const meter = value !== ''
    ? `<div class="view-head__meter"><b>${esc(value)}</b>${total ? `<small>${esc(total)}</small>` : ''}</div>`
    : '';
  return `
    <header class="view-head">
      <div class="view-head__index">
        <span>${esc(index)}</span>
        <small>${esc(label)}</small>
      </div>
      <div class="view-head__body">
        <h1>${esc(title)}</h1>
        <p>${esc(description)}</p>
      </div>
      ${meter}
    </header>
  `;
}

function secHead(no, title, sub = '', action = '') {
  return `
    <div class="sec-head">
      <span class="sec-head__no">${esc(no)}</span>
      <div class="sec-head__copy">
        <h2>${esc(title)}</h2>
        ${sub ? `<span>${esc(sub)}</span>` : ''}
      </div>
      ${action}
    </div>
  `;
}

function noteBlock(label, text, modifier = '') {
  return `
    <div class="note-block ${modifier}">
      <span class="note-block__label">${esc(label)}</span>
      <p>${text}</p>
    </div>
  `;
}

function finePrint(text, flush = false) {
  return `
    <p class="fine-print ${flush ? 'fine-print--flush' : ''}">
      <span aria-hidden="true">※</span> ${text}
    </p>
  `;
}

function recentAttempts(limit = 5) {
  const attempts = store.state?.stats.recentAttempts.slice(0, limit) || [];
  if (!attempts.length) {
    return `
      <div class="empty-state empty-state--slim">
        <b>NO RECORDS YET</b>
        <p>クイズに挑戦すると、ここに学びの記録が残ります。</p>
      </div>
    `;
  }
  return `
    <div class="recent-list">
      ${attempts.map((attempt) => `
        <div class="recent-row">
          <span class="recent-row__kind">${esc(KIND_LABEL[attempt.kind] || 'NOTE')}</span>
          <span class="recent-row__label">${esc(attempt.label)}</span>
          <span class="recent-row__mark ${attempt.correct ? 'is-ok' : 'is-ng'}" aria-label="${attempt.correct ? '正解' : '不正解'}">${attempt.correct ? '○' : '×'}</span>
          <time>${esc(formatDate(attempt.createdAt))}</time>
        </div>
      `).join('')}
    </div>
  `;
}

/* ==========================================================================
   館内（ホーム）
   ========================================================================== */
function floorGuideMarkup() {
  const groups = new Map();
  for (const exhibit of store.catalog.exhibits) {
    const match = exhibit.place.match(/^(\dF)/);
    const floor = match ? match[1] : '館内';
    if (!groups.has(floor)) groups.set(floor, []);
    groups.get(floor).push(exhibit);
  }

  return [...groups.entries()].map(([floor, rooms]) => `
    <div class="floor-row">
      <div class="floor-row__label">
        <b>${esc(floor)}</b>
        <span>FLOOR / ${rooms.length} ROOMS</span>
      </div>
      <div class="floor-rooms">
        ${rooms.map((exhibit) => {
          const done = isExhibitVisited(exhibit.id);
          return `
            <article class="floor-room ${done ? 'is-done' : ''}">
              <span class="floor-room__top">
                <b>${esc(exhibit.title)}</b>
                <span>${done ? 'VISITED' : 'AREA'}</span>
              </span>
              <small class="floor-room__lead">${esc(exhibit.lead || exhibit.place.replace(/^\dF\s*/, ''))}</small>
              <p class="floor-room__desc">${esc(exhibit.description)}</p>
              <span class="floor-room__els">${exhibit.elements.map((code) => elementChip(code, { compact: true })).join('')}</span>
            </article>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');
}

function scanLogMarkup() {
  const scans = store.state.scans || [];
  if (!scans.length) {
    return `
      <div class="scan-empty">
        <b>NO SCANS YET</b>
        <span>館内のQRコードを読み取ると、ここにスキャン履歴が残ります。</span>
      </div>
    `;
  }
  return `
    <ul class="scan-log">
      ${scans.map((scan) => {
        const exhibit = exhibitOf(scan.exhibitId);
        return `
          <li>
            <div class="scan-row">
              <span class="scan-row__mark" aria-hidden="true">QR</span>
              <span class="scan-row__copy">
                <b>${esc(exhibit?.title || scan.exhibitId)}</b>
                <small>${esc(scan.code)} / ${esc(formatDate(scan.createdAt))}</small>
              </span>
              <span class="status-badge ${scan.usedAt ? 'is-done' : ''}">${scan.usedAt ? 'USED' : 'NEW'}</span>
            </div>
          </li>
        `;
      }).join('')}
    </ul>
  `;
}

/* ==========================================================================
   QR読み取り所
   ========================================================================== */
function qrPanelMarkup(target) {
  return `
    <div class="qr-panel">
      <div class="qr-panel__head">
        <span>QR READER</span>
        <b>${target ? esc(target.title) : '館内のQRコード'}</b>
      </div>
      <div class="qr-camera" id="qrCamera">
        <video id="qrVideo" playsinline muted></video>
        <div class="qr-camera__idle" id="qrIdle">
          <div class="qr-camera__frame" aria-hidden="true"></div>
          <p>カメラをQRコードに向けてください。</p>
          <button class="btn-pop btn-pop--coral btn-pop--sm" type="button" data-action="qr-start">カメラを起動</button>
        </div>
        <canvas id="qrCanvas" class="visually-hidden"></canvas>
      </div>
      <p class="qr-camera__status" id="qrStatus" role="status"></p>
      <p class="qr-panel__hint">
        <b>カメラが使えないとき：</b>下のコード入力に、QRコードの文字列を入力してください。カメラは localhost または HTTPS でのみ利用できます。
      </p>
    </div>

    <form class="qr-manual" id="qrManualForm">
      <label for="qrManualInput">コードを入力（手動スキャン）</label>
      <div class="qr-manual__row">
        <input id="qrManualInput" type="text" autocomplete="off" spellcheck="false" placeholder="OSAM-1F-DAICHI" value="${target ? esc(target.qrCode) : ''}">
        <button class="btn-pop btn-pop--sun" type="submit">読み取る</button>
      </div>
      <p class="qr-manual__hint">大文字・小文字はどちらでもOK。例：OSAM-1F-DAICHI</p>
    </form>
  `;
}

export function renderScan() {
  const { state, catalog } = store;
  const visited = state.visitedExhibits.length;
  const target = store.ui.scanExhibitId ? exhibitOf(store.ui.scanExhibitId) : null;
  const pending = catalog.exhibits.filter((exhibit) => !isExhibitVisited(exhibit.id));
  const listed = pending.length ? pending : catalog.exhibits;

  const rooms = listed.map((exhibit) => {
    const done = isExhibitVisited(exhibit.id);
    return `
      <article class="scan-room ${done ? 'is-done' : ''}">
        <div class="scan-room__head">
          <b>${esc(exhibit.title)}</b>
          <span>${esc(exhibit.place)}</span>
        </div>
        <p>${esc(exhibit.lead || exhibit.description)}</p>
        <code>${esc(exhibit.qrCode)}</code>
        <button class="btn-pop btn-pop--ghost btn-pop--sm" type="button" data-action="qr-demo" data-code="${esc(exhibit.qrCode)}">
          ${done ? 'もう一度読み取る' : 'このコードで読み取る'}
        </button>
      </article>
    `;
  }).join('');

  return `
    <div class="page-view">
      ${viewHead({
        index: '02',
        label: 'QR / SCANNER',
        title: 'QR読み取り所',
        description: '展示のそばにあるQRコードを読み取ると、そのエリアの展示クイズに挑戦できます。カメラが使えないときは、コードを手入力してください。',
        value: `${visited}/${catalog.exhibits.length}`,
        total: 'SCANNED / 読み取り済み'
      })}

      ${target ? `
        <div class="scan-target">
          <span class="scan-target__kicker">NOW SCANNING</span>
          <b>${esc(target.title)}</b>
          <small>${esc(target.place)}</small>
          <span class="scan-target__code">${esc(target.qrCode)}</span>
        </div>
      ` : ''}

      <div class="scan-layout">
        <section class="scan-main" aria-label="QRリーダー">
          ${qrPanelMarkup(target)}
        </section>
        <aside class="scan-side">
          <div class="panel panel--scans">
            <div class="panel__head">
              <h3>スキャンログ</h3>
              <span>${state.scanCount} SCANS</span>
            </div>
            ${scanLogMarkup()}
          </div>
        </aside>
      </div>

      ${secHead(
        '01',
        pending.length ? 'まだ読み取っていないエリア' : 'すべてのエリアを読み取り済み',
        pending.length ? `${pending.length} エリアが残っています` : '復習にもう一度読み取れます'
      )}
      <div class="scan-rooms">${rooms}</div>

      ${finePrint('カメラは localhost または HTTPS でのみ利用できます。館内のQR配置は実在のものとは異なる学習用デモです。')}
    </div>
  `;
}

export function renderMuseum() {
  const { state, catalog } = store;
  const overall = overallStats();
  const visited = state.visitedExhibits.length;
  const attempts = state.stats.attempts;
  const accuracy = state.stats.accuracy;
  const firstFound = catalog.elements.find((element) => isElementFound(element.code));
  const plateGlyph = firstFound ? firstFound.code : '元';

  const exhibits = catalog.exhibits.map((exhibit, index) => {
    const done = isExhibitVisited(exhibit.id);
    const related = exhibit.elements.map((code) => elementChip(code, { compact: true })).join('');
    return `
      <article class="exhibit-card">
        <span class="exhibit-card__no">${String(index + 1).padStart(2, '0')}</span>
        <div class="exhibit-card__body">
          <span class="exhibit-card__place">${esc(exhibit.place)}</span>
          <h3>${esc(exhibit.title)}</h3>
          ${exhibit.lead ? `<span class="exhibit-card__lead">${esc(exhibit.lead)}</span>` : ''}
          <p>${esc(exhibit.description)}</p>
        </div>
        <div class="exhibit-card__meta">
          <span class="status-badge ${done ? 'is-done' : ''}">${done ? 'VISITED / 訪問済み' : 'UNVISITED / 未訪問'}</span>
          <div class="el-chip-row" aria-label="関係する元素">${related}</div>
        </div>
        <div class="exhibit-card__action">
          <button class="link-action" type="button" data-action="open-scan" data-exhibit="${esc(exhibit.id)}">
            ${done ? 'もう一度読み取る' : 'QR読み取り所へ'} <b aria-hidden="true">→</b>
          </button>
        </div>
      </article>
    `;
  }).join('');

  return `
    <div class="page-view">
      <section class="hero">
        <div class="hero__copy">
          <p class="hero__kicker">FIELD NOTE 001 <span>/</span> OSHOU SPACE MUSEUM</p>
          <h1>館内をめぐって、<br>元素の<em>なりたち</em>を<span class="hero__tail">読む。</span></h1>
          <p class="hero__lead">奥州宇宙遊学館をモデルにした学習ゲームです。館内の展示を見てまわり、QRコードから展示クイズに答えると元素カードが手に入ります。集めたカードで、惑星と反応のひみつを調べにいこう。</p>
          <div class="hero__actions">
            <button class="btn-pop btn-pop--coral btn-pop--lg" type="button" data-view="scan">
              QR読み取り所へ <span class="btn-pop__arrow" aria-hidden="true">→</span>
            </button>
            <button class="btn-pop btn-pop--ghost btn-pop--lg" type="button" data-view="collection">
              元素カード帳
            </button>
          </div>
        </div>
        <aside class="specimen-plate" aria-label="収集状況">
          <div class="specimen-plate__head"><span>SPECIMEN PLATE</span><span>NO.001</span></div>
          <div class="specimen-plate__glyph" aria-hidden="true">${esc(plateGlyph)}</div>
          <div class="specimen-plate__scale" aria-hidden="true">${'<i></i>'.repeat(12)}</div>
          <div class="specimen-plate__meta"><span>COLLECTED</span><span>${state.foundElements.length} / ${catalog.elements.length}</span></div>
          <div class="specimen-plate__index">
            <b>${overall.percent}<em>%</em></b>
            <small>INDEX COMPLETE / 探検達成度</small>
          </div>
        </aside>
      </section>

      <ol class="protocol" aria-label="あそびかた">
        <li>
          <span class="protocol__num">01</span>
          <div><b>QR読み取り所で読み取る</b><p>展示のそばにあるQRコードを、カメラまたはコード入力で読み取る。</p></div>
        </li>
        <li>
          <span class="protocol__num">02</span>
          <div><b>クイズに答える</b><p>展示にまつわるクイズに正解して、元素カードを発見。</p></div>
        </li>
        <li>
          <span class="protocol__num">03</span>
          <div><b>反応ラボに挑戦</b><p>元素を集めて、電気分解と反応クイズで物質の変化を学ぶ。</p></div>
        </li>
      </ol>

      ${secHead('01', '館内マップ', '1Fと2Fの展示エリアをたずねよう', `
        <button class="sec-head__link" type="button" data-view="scan">QR読み取り所へ <span aria-hidden="true">→</span></button>
      `)}

      <div class="floor-guide">${floorGuideMarkup()}</div>

      ${secHead('02', '展示エリア', `${visited} / ${catalog.exhibits.length} エリアを訪問済み`, `
        <button class="sec-head__link" type="button" data-view="roadmap">ロードマップを見る <span aria-hidden="true">→</span></button>
      `)}

      <div class="exhibit-list">${exhibits}</div>

      <div class="home-columns">
        <section class="panel panel--scans" aria-labelledby="scan-shortcut-title">
          <div class="panel__head">
            <h3 id="scan-shortcut-title">QR読み取り所</h3>
            <span>${state.scanCount} SCANS</span>
          </div>
          <div class="scan-shortcut">
            <div>
              <b>${catalog.exhibits.length - visited} エリアが未読取</b>
              <p>展示のQRコードをカメラで読み取るか、コードを入力して元素カードを探そう。</p>
            </div>
            <button class="btn-pop btn-pop--coral btn-pop--sm" type="button" data-view="scan">
              読み取り所をひらく <span class="btn-pop__arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <section class="panel" aria-labelledby="quiz-stats-title">
          <div class="panel__head">
            <h3 id="quiz-stats-title">クイズの記録</h3>
            <span>${attempts} ATTEMPTS</span>
          </div>
          <div class="stat-ledger">
            <div class="stat-ledger__item">
              <b>${accuracy}<em>%</em></b>
              <small>ACCURACY / 正解率</small>
            </div>
            <div class="stat-ledger__item">
              <b>${state.stats.correct}</b>
              <small>CORRECT / 正解数</small>
            </div>
            <div class="stat-ledger__item">
              <b>${state.completedReactions.length}</b>
              <small>LABS / 電解クリア</small>
            </div>
          </div>
          ${recentAttempts(4)}
        </section>
      </div>

      <section class="quest-banner">
        <span class="quest-banner__no" aria-hidden="true">→</span>
        <div>
          <h2>集めた元素から、宇宙と反応を読む。</h2>
          <p>惑星を調査して元素の視点を広げ、反応ラボで物質の変化を問題から学ぼう。</p>
        </div>
        <button class="btn-pop btn-pop--ghost" type="button" data-view="roadmap">
          ロードマップを見にいく <span class="btn-pop__arrow" aria-hidden="true">→</span>
        </button>
      </section>

      ${finePrint('QRコードの読み取りにはカメラを使います。カメラは localhost または HTTPS でのみ利用できます。LAN の HTTP で開いている場合は、QR読み取り所のコード入力欄に QR の文字列（例: OSAM-1F-DAICHI）を入力してください。館内のQR配置は実在のものとは異なる学習用デモです。')}
    </div>
  `;
}

/* ==========================================================================
   惑星図鑑
   ========================================================================== */
export function renderPlanets() {
  const { state, catalog } = store;
  const done = state.surveyedPlanets.length;

  const cards = catalog.planets.map((planet, index) => {
    const surveyed = isPlanetSurveyed(planet.id);
    const found = foundRelatedCount(planet.elements);
    const locked = !surveyed && found === 0;
    const chips = planet.elements.map((code) => elementChip(code)).join('');
    const status = surveyed
      ? 'SURVEYED / 調査済み'
      : locked
        ? 'LOCKED / 元素が必要'
        : 'READY / 調査できます';
    return `
      <article class="planet-card ${surveyed ? 'is-done' : ''} ${locked ? 'is-locked' : ''}">
        <div class="planet-card__index">
          <span>${String(index + 1).padStart(2, '0')}</span>
          <small>PLANET / ${esc(planet.id.toUpperCase())}</small>
        </div>
        <div class="planet-card__visual">
          <span class="planet-orb ${planet.hasRing ? 'planet-orb--ringed' : ''}" data-glyph="${esc(planet.name.slice(0, 1))}" style="--planet-color:${esc(planet.color)}" aria-hidden="true"></span>
        </div>
        <div class="planet-card__body">
          <div class="planet-card__head">
            <h3>${esc(planet.name)}</h3>
            <span class="planet-card__status">${status}</span>
          </div>
          <p>${esc(planet.description)}</p>
          <div class="el-chip-row">${chips}</div>
        </div>
        <div class="planet-card__side">
          <div class="data-line">RELATED <b>${found} / ${planet.elements.length}</b></div>
          <div class="data-line">INDEX <b>${surveyed ? 'FILED' : locked ? 'WAITING' : 'OPEN'}</b></div>
          <button class="btn-pop ${surveyed || locked ? 'btn-pop--ghost' : 'btn-pop--coral'} btn-pop--sm btn-pop--block" type="button" data-action="open-planet" data-id="${esc(planet.id)}">
            ${surveyed ? '調査ノートを見る' : locked ? '元素を探しにいく' : '惑星を調査する'} <span class="btn-pop__arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  return `
    <div class="page-view">
      ${viewHead({
        index: '04',
        label: 'PLANETS / FIELD NOTES',
        title: '惑星図鑑',
        description: '館内で見つけた元素を手がかりに、8つの惑星の特徴を調べよう。関連する元素を1つ以上発見すると、調査クイズに挑戦できます。',
        value: `${done}/8`,
        total: 'SURVEYED / 調査済み'
      })}

      ${noteBlock('FIELD NOTE', '<b>惑星は元素から「作る」のではなく、元素の視点で「調べる」もの。</b> たとえば火星の赤い色は酸化鉄、木星の大気は水素とヘリウムが主体です。展示で元素カードを集めてから挑戦しよう。', 'note-block--map')}

      ${secHead('01', '8つの惑星を調査する', '元素カードを集めると調査できる惑星が増えます')}

      <div class="planet-list">${cards}</div>

      ${finePrint('惑星カードの元素チップが「未発見」のときは、館内の展示でQRを読み取ってその元素を探そう。元素カードは情報カードであり、実際の物質を運んだり投入したりするものではありません。')}
    </div>
  `;
}

/* ==========================================================================
   反応ラボ（電気分解 / 反応クイズ）
   ========================================================================== */
export function renderReactions() {
  const { state, catalog } = store;
  const tab = store.ui.reactionTab === 'quiz' ? 'quiz' : 'lab';
  const labDone = state.completedReactions.length;
  const quizDone = state.solvedProblems.length;
  const total = catalog.reactions.length + catalog.problems.length;

  const labCards = catalog.reactions.map((reaction) => {
    const completed = isReactionCompleted(reaction.id);
    const attempts = state.reactionAttempts[reaction.id] || 0;
    const chips = reaction.elements.map((code) => elementChip(code)).join('');
    return `
      <article class="chem-card reaction-card ${completed ? 'is-done' : ''}" style="--chem-color:${esc(reaction.color)}">
        <div class="chem-card__formula">
          <span>${esc(reaction.leftFormula)}</span>
          <small>${completed ? 'MASTERED / 完成済み' : 'ELECTROLYSIS / 電気分解'}</small>
        </div>
        <div class="chem-card__body">
          <div class="chem-card__head">
            <h3>${esc(reaction.name)}</h3>
            <span class="chem-card__status">${completed ? 'FILED' : 'OPEN'}</span>
          </div>
          <p>${esc(reaction.description)}</p>
          <p class="reaction-arrow">→ 右辺の生成物を組み立てる</p>
          <div class="el-chip-row" aria-label="関係する元素">${chips}</div>
        </div>
        <div class="chem-card__side">
          <div class="data-line">PRODUCTS <b>${reaction.slots}</b></div>
          <div class="data-line">TRIALS <b>${attempts}</b></div>
          <button class="btn-pop ${completed ? 'btn-pop--ghost' : 'btn-pop--mint'} btn-pop--sm btn-pop--block" type="button" data-action="open-reaction" data-id="${esc(reaction.id)}">
            ${completed ? '反応ノートを見る' : '反応式を組み立てる'} <span class="btn-pop__arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  const problemCards = catalog.problems.map((problem, index) => {
    const solved = isProblemSolved(problem.id);
    const attempts = state.problemAttempts[problem.id] || 0;
    const steps = state.problemSteps[problem.id] || { type: false, product: false };
    return `
      <article class="problem-card ${solved ? 'is-done' : ''}">
        <span class="problem-card__no">${String(index + 1).padStart(2, '0')}</span>
        <div class="problem-card__body">
          <span class="problem-card__formula">${esc(problem.leftFormula)} <i>→ ?</i></span>
          <h3>${esc(problem.title)}</h3>
          <div class="problem-card__steps">
            <span class="${steps.type ? 'is-ok' : ''}">01 反応の種類</span>
            <span class="${steps.product ? 'is-ok' : ''}">02 生成物</span>
          </div>
        </div>
        <div class="problem-card__side">
          <div class="data-line">TRIALS <b>${attempts}</b></div>
          <button class="btn-pop ${solved ? 'btn-pop--ghost' : 'btn-pop--mint'} btn-pop--sm btn-pop--block" type="button" data-action="open-problem" data-id="${esc(problem.id)}">
            ${solved ? '解説を見る' : steps.type ? '生成物の問題へ' : '問題をとく'} <span class="btn-pop__arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  const labPanel = `
    ${noteBlock('LAB NOTE', '<b>生成物カードをドラッグ＆ドロップ、またはタップして枠にセット。</b> 右辺が正しく組み立てられたら、電極クイズに挑戦します。スマートフォンでは、カードをタップしてから枠をタップする方法が便利です。', 'note-block--lab')}

    ${secHead('01', '6つの電気分解を完成させる', '関係する元素カードを集めると、理解が深まります')}

    <div class="chem-list">${labCards}</div>

    ${finePrint('このコーナーは電気分解の学習モデルです。実際に薬品を電気分解したり、発生した気体を集めたりするものではありません。係数を含む反応式は、電子のやりとりを考える手がかりとして表示しています。')}
  `;

  const quizPanel = `
    ${noteBlock('QUIZ NOTE', '<b>「反応の種類」→「右辺にできるもの」の2段階。</b> 化合・燃焼・酸化・還元・中和・熱分解のちがいを、反応式を見ながら見分けよう。まちがえても、何度でも挑戦できます。', 'note-block--lab')}

    ${secHead('02', '反応クイズに挑戦する', `${quizDone} / ${catalog.problems.length} 問クリア`, `
      <span class="sec-head__link">${catalog.problems.length} QUESTIONS</span>
    `)}

    <div class="problem-list">${problemCards}</div>

    ${finePrint('反応クイズは学習用のモデルです。実際に薬品を混ぜたり加熱したりする実験ではありません。係数は、原子の数が左右でそろうように付けています。')}
  `;

  return `
    <div class="page-view">
      ${viewHead({
        index: '05',
        label: 'REACTION LAB / FIELD NOTES',
        title: '反応ラボ',
        description: '電気分解は生成物を組み立てて電極をたしかめる。そのほかの反応は、種類と生成物を選ぶ問題で学ぼう。',
        value: `${labDone + quizDone}/${total}`,
        total: 'SOLVED / 学習済み'
      })}

      <div class="reaction-tabs" role="tablist" aria-label="反応ラボの切り替え">
        <button class="reaction-tab ${tab === 'lab' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'lab'}" data-action="reaction-tab" data-tab="lab">
          <span>01 / ELECTROLYSIS</span>
          <b>電気分解</b>
          <small>${labDone} / ${catalog.reactions.length}</small>
        </button>
        <button class="reaction-tab ${tab === 'quiz' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'quiz'}" data-action="reaction-tab" data-tab="quiz">
          <span>02 / REACTION QUIZ</span>
          <b>反応クイズ</b>
          <small>${quizDone} / ${catalog.problems.length}</small>
        </button>
      </div>

      ${tab === 'lab' ? labPanel : quizPanel}
    </div>
  `;
}

/* ==========================================================================
   発見ロードマップ
   ========================================================================== */
function roadNode(type, item, index) {
  const position = nodePosition(type, index);
  const key = `${type}:${item.id || item.code}`;
  const focused = store.ui.focusedNode === key;

  if (type === 'p') {
    const done = isPlanetSurveyed(item.id);
    return `
      <button class="roadnode roadnode--planet ${done ? 'is-completed' : ''} ${focused ? 'is-focused' : ''}" type="button"
        style="left:${position.x}px;top:${position.y}px" data-action="focus-node" data-key="${esc(key)}" aria-label="${esc(item.name)}。${done ? '調査済み' : '惑星ノード'}">
        <span class="roadnode__disc" style="--planet-color:${esc(item.color)}" aria-hidden="true"></span>
        <span class="roadnode__name">${esc(item.name)}</span>
        <span class="roadnode__sub">${done ? 'SURVEYED / 調査済み' : 'PLANET / 調査する'}</span>
      </button>
    `;
  }

  if (type === 'e') {
    const done = isElementFound(item.code);
    return `
      <button class="roadnode roadnode--element ${done ? 'is-completed' : ''} ${focused ? 'is-focused' : ''}" type="button"
        style="left:${position.x}px;top:${position.y}px" data-action="focus-node" data-key="${esc(key)}" aria-label="${esc(item.name)}。${done ? '発見済み' : '未発見'}">
        <span class="roadnode__glyph">${esc(item.code)}</span>
        <span class="roadnode__name">${esc(item.name)}</span>
        <span class="roadnode__sub">${done ? 'FOUND / 発見済み' : 'LOCKED / 未発見'}</span>
      </button>
    `;
  }

  return '';
}

export function renderRoadmap() {
  const { catalog } = store;
  const geometry = ROADMAP_GEOMETRY;
  const nodes = [
    ...catalog.planets.map((item, index) => roadNode('p', item, index)),
    ...catalog.elements.map((item, index) => roadNode('e', item, index))
  ].join('');

  return `
    <div class="page-view">
      ${viewHead({
        index: '03',
        label: 'ROADMAP / FIELD NOTES',
        title: '発見ロードマップ',
        description: '惑星 → 元素 の知識のつながりを、曲線でたどろう。ノードを選ぶと、関係する道が光ります。'
      })}

      ${noteBlock('MAP NOTE', '<b>道は「材料を混ぜる順番」ではなく、科学の知識のつながり。</b> 惑星を調査し、元素を発見すると、道がミント色に変わります。まだの道も、これからつないでいこう。', 'note-block--map')}

      <div class="roadmap-toolbar">
        <span class="roadmap-toolbar__hint">ノードを選ぶと、つながりが光ります</span>
        <span class="roadmap-toolbar__scroll">横にスクロールして全体を見る</span>
        <span class="roadmap-toolbar__count">${catalog.planets.length + catalog.elements.length} NODES</span>
      </div>

      <div class="roadmap-frame" id="roadmapFrame" tabindex="0" aria-label="発見ロードマップ。横にスクロールできます">
        <div class="roadmap-board" id="roadmapBoard" style="width:${geometry.width}px;height:${geometry.height}px">
          <span class="board-coord board-coord--n">N / FIELD MAP</span>
          <span class="board-coord board-coord--e">E / ELEMENTS</span>
          <span class="board-coord board-coord--s">S / ${geometry.width} × ${geometry.height}</span>
          <svg class="wires" id="roadWires" aria-hidden="true"></svg>
          <div class="roadmap-colhead roadmap-colhead--planet" style="left:8px;width:160px"><span>01 / PLANETS</span><b>惑星をしらべる</b></div>
          <div class="roadmap-colhead roadmap-colhead--element" style="left:300px;width:180px"><span>02 / ELEMENTS</span><b>元素を見つける</b></div>
          ${nodes}
        </div>
      </div>

      <div class="roadmap-info is-empty" id="roadmapInfo">
        <div class="roadmap-info__copy">
          <span class="roadmap-info__kicker">READOUT</span>
          <b>ノードを選んでみよう</b>
          <p>惑星・元素のカードをタップすると、ここに説明と次のアクションが表示されます。</p>
        </div>
      </div>

      <div class="roadmap-legend" aria-label="凡例">
        <span><i class="line line--focus"></i> 選んだ知識のつながり</span>
        <span><i class="line line--done"></i> 発見・調査済み</span>
        <span><i class="line line--todo"></i> これから調べる</span>
        <span><i class="dot"></i> 収集済みノード</span>
      </div>

      ${finePrint('惑星から元素が「取り出せる」という意味ではありません。展示で元素を学び、その元素が惑星とどう関係するかを探究する地図です。物質の変化は、反応ラボの電気分解と反応クイズで学びます。')}
    </div>
  `;
}

/* ==========================================================================
   元素カード帳
   ========================================================================== */
function achievementCards() {
  const { state, catalog } = store;
  const entries = [
    {
      done: state.foundElements.length >= 1,
      mark: '一',
      title: 'はじめての発見',
      sub: '元素カードを1枚集める'
    },
    {
      done: state.foundElements.length >= catalog.elements.length,
      mark: '全',
      title: '元素コレクター',
      sub: '10種類の元素を集める'
    },
    {
      done: state.surveyedPlanets.length >= catalog.planets.length,
      mark: '惑',
      title: '惑星の探検家',
      sub: '8つの惑星を調査する'
    },
    {
      done: state.completedReactions.length >= catalog.reactions.length,
      mark: '電',
      title: '電解マスター',
      sub: `${catalog.reactions.length}つの電気分解を完成させる`
    },
    {
      done: state.solvedProblems.length >= catalog.problems.length,
      mark: '反',
      title: '反応マスター',
      sub: `${catalog.problems.length}問の反応クイズを解く`
    }
  ];
  return entries.map((entry) => `
    <div class="stamp ${entry.done ? 'is-done' : ''}">
      <span class="stamp__mark" aria-hidden="true">${entry.done ? '✓' : entry.mark}</span>
      <div><b>${esc(entry.title)}</b><small>${entry.done ? 'ACHIEVED / 達成' : esc(entry.sub)}</small></div>
    </div>
  `).join('');
}

function elementTile(element) {
  const found = isElementFound(element.code);
  return `
    <button class="element-tile ${found ? '' : 'is-locked'}" type="button" data-action="open-element" data-code="${esc(element.code)}"
      style="--el-color:${esc(element.color)}" aria-label="${esc(element.name)}。${found ? '発見済み' : '未発見'}">
      ${found ? `<img class="element-tile__art" src="${elementArtUrl(element.code)}" alt="" loading="lazy">` : ''}
      <span class="element-tile__number">No.${element.atomicNumber}</span>
      <span class="element-tile__symbol">${esc(element.code)}</span>
      <span class="element-tile__name">${found ? esc(element.name) : '？？？'}</span>
      <span class="element-tile__use">${found ? esc(element.uses) : '館内で見つけよう'}</span>
      <span class="element-tile__category">${found ? esc(element.category) : 'UNKNOWN'}</span>
    </button>
  `;
}

export function renderCollection() {
  const { state, catalog } = store;
  const overall = overallStats();

  return `
    <div class="page-view">
      ${viewHead({
        index: '06',
        label: 'ARCHIVE / FIELD NOTES',
        title: '元素カード帳',
        description: '館内で集めた元素カードと、惑星・反応の調査記録をひとつの図鑑にまとめました。未発見のカードも、これからの冒険が待っています。',
        value: `${overall.percent}%`,
        total: 'TOTAL INDEX / 総合達成度'
      })}

      <div class="index-ledger">
        <div class="index-ledger__item">
          <span class="index-ledger__label">ELEMENTS / 元素カード</span>
          <b>${state.foundElements.length}<em> / ${catalog.elements.length}</em></b>
          <small>QRから発見したカード</small>
          ${progress(state.foundElements.length, catalog.elements.length, '元素カードの収集率')}
        </div>
        <div class="index-ledger__item">
          <span class="index-ledger__label">PLANETS / 惑星調査</span>
          <b>${state.surveyedPlanets.length}<em> / ${catalog.planets.length}</em></b>
          <small>関連元素から調べた惑星</small>
          ${progress(state.surveyedPlanets.length, catalog.planets.length, '惑星調査の達成率')}
        </div>
        <div class="index-ledger__item">
          <span class="index-ledger__label">ELECTROLYSIS / 電気分解</span>
          <b>${state.completedReactions.length}<em> / ${catalog.reactions.length}</em></b>
          <small>反応式を完成させた電気分解</small>
          ${progress(state.completedReactions.length, catalog.reactions.length, '電気分解の達成率')}
        </div>
        <div class="index-ledger__item">
          <span class="index-ledger__label">REACTION QUIZ / 反応クイズ</span>
          <b>${state.solvedProblems.length}<em> / ${catalog.problems.length}</em></b>
          <small>種類と生成物を答えた反応</small>
          ${progress(state.solvedProblems.length, catalog.problems.length, '反応クイズの達成率')}
        </div>
        <div class="index-ledger__total">
          <span class="index-ledger__label">TOTAL INDEX</span>
          <b>${overall.percent}<em>%</em></b>
          <small>探検達成度</small>
          ${progress(overall.done, overall.total, '総合達成度')}
        </div>
      </div>

      <div class="stamp-row" aria-label="実績">
        ${achievementCards()}
      </div>

      ${secHead('02', '元素カードコレクション', `${state.foundElements.length} / ${catalog.elements.length} 枚を発見済み`, `
        <button class="sec-head__link" type="button" data-view="scan">QR読み取り所へ <span aria-hidden="true">→</span></button>
      `)}

      <div class="element-grid">
        ${catalog.elements.map(elementTile).join('')}
      </div>

      <div class="collection-lower">
        <section class="panel">
          <div class="panel__head">
            <h3>学びの記録</h3>
            <span>${state.stats.attempts} ATTEMPTS / ${state.stats.accuracy}%</span>
          </div>
          <div class="kind-ledger">
            <span>EXHIBIT <b>${state.stats.byKind.exhibit.total}</b></span>
            <span>PLANET <b>${state.stats.byKind.planet.total}</b></span>
            <span>LAB <b>${state.stats.byKind.reaction.total}</b></span>
            <span>QUIZ <b>${state.stats.byKind.problem.total}</b></span>
          </div>
          ${recentAttempts(5)}
        </section>

        <section class="panel">
          <div class="panel__head">
            <h3>図鑑のふやし方</h3>
            <span>3 STEPS</span>
          </div>
          <ol class="step-list">
            <li><span>01</span><p>館内マップでエリアを見てまわり、QR読み取り所でカメラまたはコード入力からスキャン。</p></li>
            <li><span>02</span><p>展示クイズに正解して元素カードをゲット。スキャン履歴はQR読み取り所に残ります。</p></li>
            <li><span>03</span><p>元素がそろったら、惑星調査や反応ラボ（電気分解・反応クイズ）に挑戦。</p></li>
          </ol>
          <div class="panel__actions">
            <button class="btn-pop btn-pop--coral btn-pop--sm" type="button" data-view="scan">QR読み取り所へ <span class="btn-pop__arrow" aria-hidden="true">→</span></button>
            <button class="btn-pop btn-pop--ghost btn-pop--sm" type="button" data-view="reactions">反応ラボへ</button>
          </div>
        </section>
      </div>

      ${finePrint('収集状況・惑星調査・電気分解・反応クイズの結果・QRスキャン履歴は SQLite データベースに保存されています。ページを移動したり再読み込みしても、進捗は保持されます。')}
    </div>
  `;
}

/* ==========================================================================
   モーダル用パーツ
   ========================================================================== */
export function renderElementDetail(code) {
  const element = elementOf(code);
  if (!element) return '';
  const found = isElementFound(code);
  const planets = store.catalog.planets.filter((planet) => planet.elements.includes(code));
  const reactions = store.catalog.reactions.filter((reaction) => reaction.elements.includes(code));
  const problems = store.catalog.problems.filter((problem) => problem.elements.includes(code));

  if (!found) {
    return `
      <div class="locked-sheet">
        <span class="locked-sheet__no">SPECIMEN / ${esc(element.code)}</span>
        <div class="locked-sheet__glyph" aria-hidden="true">${esc(element.code)}</div>
        <b>まだ発見していない元素です</b>
        <p>${esc(element.name)}（${esc(element.code)}）の情報カードは、館内の展示でQRコードを読み取ると手に入ります。関連する展示を訪ねてみましょう。</p>
      </div>
      <dl class="data-list">
        <div><dt>原子番号</dt><dd>${element.atomicNumber}</dd></div>
        <div><dt>分類</dt><dd>${esc(element.category)}</dd></div>
        <div><dt>関連する惑星</dt><dd>${planets.map((planet) => esc(planet.name)).join('・') || '—'}</dd></div>
        <div><dt>関連する電気分解</dt><dd>${reactions.map((reaction) => esc(reaction.name)).join('・') || '—'}</dd></div>
        <div><dt>関連する反応問題</dt><dd>${problems.map((problem) => esc(problem.title)).join('・') || '—'}</dd></div>
      </dl>
      <div class="dossier-actions">
        <button class="btn-pop btn-pop--coral" type="button" data-view="scan" data-bs-dismiss="modal">QR読み取り所へ <span class="btn-pop__arrow" aria-hidden="true">→</span></button>
      </div>
    `;
  }

  return `
    <figure class="element-art">
      <img src="${elementArtUrl(element.code)}" alt="${esc(element.name)}のオリジナルイラスト" loading="lazy">
      <figcaption>${esc(element.summary)}</figcaption>
    </figure>
    <div class="specimen-sheet" style="--el-color:${esc(element.color)}">
      <span class="specimen-sheet__no">SPECIMEN / No.${element.atomicNumber} — ${esc(element.category)}</span>
      <span class="specimen-sheet__symbol" aria-hidden="true">${esc(element.code)}</span>
      <div class="specimen-sheet__meta">
        <h2>${esc(element.name)}</h2>
        <p>ATOMIC NO. ${element.atomicNumber} / ${esc(element.category)}</p>
        <span class="status-badge is-done">FOUND / 発見済み</span>
      </div>
    </div>
    <dl class="data-list">
      <div><dt>ひとこと</dt><dd>${esc(element.summary)}</dd></div>
      <div><dt>なるほど！</dt><dd>${esc(element.trivia)}</dd></div>
      <div><dt>身近な利用</dt><dd>${esc(element.uses)}</dd></div>
      <div><dt>関連する惑星</dt><dd>${planets.map((planet) => esc(planet.name)).join('・') || '—'}</dd></div>
      <div><dt>関連する電気分解</dt><dd>${reactions.map((reaction) => `${esc(reaction.name)}（${esc(reaction.leftFormula)}）`).join('・') || '—'}</dd></div>
      <div><dt>関連する反応問題</dt><dd>${problems.map((problem) => esc(problem.title)).join('・') || '—'}</dd></div>
    </dl>
    <div class="dossier-actions">
      <button class="btn-pop btn-pop--ghost" type="button" data-view="roadmap" data-bs-dismiss="modal">ロードマップでつながりを見る <span class="btn-pop__arrow" aria-hidden="true">→</span></button>
    </div>
  `;
}
