/**
 * 表示モード（ふつう／ひらがな）の管理。
 * 画面の文字を描画したあとに、用語集を使ってやさしいひらがな表記へ置き換えます。
 * 元素記号・化学式・数字・英字はそのまま残します。
 */

const STORAGE_KEY = 'elementTextMode';
let mode = 'normal';

const KANA_TERMS = {
  // 画面・ナビ
  'チュートリアル': 'ちゅーとりある',
  'ホーム': 'ほーむ',
  'メニュー': 'めにゅー',
  'カード': 'かーど',
  'クイズ': 'くいず',
  'ボタン': 'ぼたん',
  'スキップ': 'すきっぷ',
  'リセット': 'りせっと',
  'スタート': 'すたーと',
  'デジタル': 'でじたる',
  'シアター': 'しあたー',
  '館内': 'かんない',
  '展示室': 'てんじしつ',
  '観測所': 'かんそくじょ',
  '奥州宇宙遊学館': '奥州宇宙遊学館',
  '展示': 'てんじ',
  '読み取り所': 'よみとりじょ',
  '読み取り済み': 'よみとりずみ',
  '読み取り': 'よみとり',
  '読み取る': 'よみとる',
  '読み取って': 'よみとって',
  '読み取れ': 'よみとれ',
  '手入力': 'てにゅうりょく',
  '元素': 'げんそ',
  '惑星': 'わくせい',
  '反応': 'はんのう',
  '図鑑': 'ずかん',
  '探検': 'たんけん',
  '達成度': 'たっせいど',
  '進捗': 'しんちょく',
  '記録': 'きろく',
  '設定': 'せってい',
  '表示': 'ひょうじ',
  '切替': 'きりかえ',
  '切り替え': 'きりかえ',
  '閉じる': 'とじる',
  '調査': 'ちょうさ',
  '発見': 'はっけん',
  '未発見': 'みはっけん',
  '訪問': 'ほうもん',
  '未訪問': 'みほうもん',
  '挑戦': 'ちょうせん',
  '正解': 'せいかい',
  '不正解': 'ふせいかい',
  '回答': 'かいとう',
  '問題': 'もんだい',
  '生成物': 'せいせいぶつ',
  '電気分解': 'でんきぶんかい',
  '電極': 'でんきょく',
  '化合物': 'かごうぶつ',
  '構成': 'こうせい',
  '使用例': 'しようれい',
  '身近': 'みぢか',
  '原子番号': 'げんしばんごう',
  '分類': 'ぶんるい',
  '非金属': 'ひきんぞく',
  '遷移金属': 'せんいきんぞく',
  '半金属': 'はんきんぞく',
  '希ガス': 'きがす',
  '元素記号': 'げんそきごう',
  '化学式': 'かがくしき',
  '豆知識': 'まめちしき',
  'ひとこと': 'ひとこと',
  '関連': 'かんれん',
  '種類': 'しゅるい',
  '段階': 'だんかい',
  '係数': 'けいすう',
  '反応式': 'はんのうしき',
  '右辺': 'うへん',
  '左辺': 'さへん',
  '陰極': 'いんきょく',
  '陽極': 'ようきょく',
  '発生': 'はっせい',
  '体積比': 'たいせきひ',
  '溶融': 'ようゆう',
  '電解': 'でんかい',
  '製錬': 'せいれん',
  '工業': 'こうぎょう',
  '学習': 'がくしゅう',
  '統計': 'とうけい',
  '履歴': 'りれき',
  '最近': 'さいきん',
  '出題': 'しゅつだい',
  '正答率': 'せいとうりつ',
  '回答数': 'かいとうすう',
  '実績': 'じっせき',
  '収集': 'しゅうしゅう',
  '所持': 'しょじ',
  '完了': 'かんりょう',
  '未完了': 'みかんりょう',
  '解禁': 'かいきん',
  '未解禁': 'みかいきん',
  '今日': 'きょう',
  '目標': 'もくひょう',
  '続き': 'つづき',
  '最初': 'さいしょ',
  '最後': 'さいご',
  '全部': 'ぜんぶ',
  'もう一度': 'もういちど',
  '見直す': 'みなおす',
  '再生': 'さいせい',
  '開始': 'かいし',
  '終了': 'しゅうりょう',
  '次へ': 'つぎへ',
  '戻る': 'もどる',
  '開く': 'ひらく',
  '開いて': 'ひらいて',
  '選ぶ': 'えらぶ',
  '選んで': 'えらんで',
  '答える': 'こたえる',
  '答えて': 'こたえて',
  '集める': 'あつめる',
  '集めた': 'あつめた',
  '集めて': 'あつめて',
  '見る': 'みる',
  '見て': 'みて',
  '見よう': 'みよう',
  '見つける': 'みつける',
  '見つけた': 'みつけた',
  '見つかると': 'みつかると',
  '調べる': 'しらべる',
  '調べよう': 'しらべよう',
  '学ぶ': 'まなぶ',
  '学ぼう': 'まなぼう',
  '作る': 'つくる',
  '作って': 'つくって',
  '組み立てる': 'くみたてる',
  '並べる': 'ならべる',
  '入れる': 'いれる',
  '入れ直す': 'いれなおす',
  '完成': 'かんせい',
  '成功': 'せいこう',
  '失敗': 'しっぱい',
  '挑戦する': 'ちょうせんする',
  '調査する': 'ちょうさする',
  '発見する': 'はっけんする',
  '解禁する': 'かいきんする',
  '表示する': 'ひょうじする',
  '保存': 'ほぞん',
  '読み込む': 'よみこむ',
  '読みこむ': 'よみこむ',
  '起動': 'きどう',
  '接続': 'せつぞく',
  '確認': 'かくにん',
  '選択': 'せんたく',
  '入力': 'にゅうりょく',
  '送信': 'そうしん',
  '削除': 'さくじょ',
  '初期化': 'しょきか',
  '消える': 'きえる',
  '残る': 'のこる',
  '取り消せません': 'とりけせません',
  '大丈夫': 'だいじょうぶ',
  'おしい': 'おしい',
  '惜しい': 'おしい',
  'すごい': 'すごい',
  'やった': 'やった',
  'ばっちり': 'ばっちり',
  'ぴったり': 'ぴったり',

  // 元素名
  '水素': 'すいそ',
  'ヘリウム': 'へりうむ',
  '酸素': 'さんそ',
  'ケイ素': 'けいそ',
  'マグネシウム': 'まぐねしうむ',
  '炭素': 'たんそ',
  'ナトリウム': 'なとりうむ',
  '塩素': 'えんそ',
  '窒素': 'ちっそ',
  '鉄鋼': 'てっこう',
  '鉄': 'てつ',

  // 惑星名
  '水星': 'すいせい',
  '金星': 'きんせい',
  '地球': 'ちきゅう',
  '火星': 'かせい',
  '木星': 'もくせい',
  '土星': 'どせい',
  '天王星': 'てんのうせい',
  '海王星': 'かいおうせい',
  '衛星': 'えいせい',

  // 展示名・場所
  '大地': 'だいち',
  '銀河': 'ぎんが',
  '風船': 'ふうせん',
  '風': 'かぜ',
  '星': 'ほし',
  '月': 'つき',
  '宇宙': 'うちゅう',
  '次元': 'じげん',

  // 化合物名（長いものから先に判定されます）
  '水酸化ナトリウム': 'すいさんかナトリウム',
  '二酸化炭素': 'にさんかたんそ',
  '二酸化ケイ素': 'にさんかけいそ',
  '酸化マグネシウム': 'さんかマグネシウム',
  '酸化鉄': 'さんかてつ',
  '水酸化': 'すいさんか',
  '水溶液': 'すいようえき',
  '水素': 'すいそ',
  '食塩': 'しょくえん',
  '塩化水素': 'えんかすいそ',
  '塩酸': 'えんさん',
  'アンモニア': 'あんもにあ',
  'メタン': 'めたん',
  '海水': 'かいすい',
  '水': 'みず',

  // 科学の用語
  '気体': 'きたい',
  '液体': 'えきたい',
  '固体': 'こたい',
  '空気': 'くうき',
  '光': 'ひかり',
  '熱': 'ねつ',
  '色': 'いろ',
  '力': 'ちから',
  '電気': 'でんき',
  '電流': 'でんりゅう',
  '電子': 'でんし',
  '原子': 'げんし',
  '分子': 'ぶんし',
  '物質': 'ぶっしつ',
  '結晶': 'けっしょう',
  '変化': 'へんか',
  '性質': 'せいしつ',
  '温度': 'おんど',
  '圧力': 'あつりょく',
  '体積': 'たいせき',
  '質量': 'しつりょう',
  '割合': 'わりあい',
  '金属': 'きんぞく'
};

const TERM_KEYS = Object.keys(KANA_TERMS).sort((a, b) => b.length - a.length);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const TERM_PATTERN = new RegExp(TERM_KEYS.map(escapeRegExp).join('|'), 'g');
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA', 'KBD', 'SAMP']);
const TEXT_STATE = new WeakMap();
const ATTR_STATE = new WeakMap();
const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];

function kanaize(value) {
  if (!value) return value;
  return String(value).replace(TERM_PATTERN, (term) => KANA_TERMS[term] || term);
}

function shouldSkip(node) {
  const parent = node.parentElement;
  if (!parent) return false;
  if (SKIP_TAGS.has(parent.tagName)) return true;
  return Boolean(parent.closest('[data-no-kana]'));
}

function applyToTextNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (!shouldSkip(node) && node.nodeValue.trim()) {
      const current = node.nodeValue;
      let state = TEXT_STATE.get(node);
      // 表示中に文言が差し替わったときは、その新しい文言を「元の文」として覚え直します。
      if (!state || current !== state.rendered) {
        state = { original: current, rendered: current };
        TEXT_STATE.set(node, state);
      }
      const next = kanaize(state.original);
      if (current !== next) node.nodeValue = next;
      state.rendered = next;
    }
    node = walker.nextNode();
  }
}

function applyToAttributes(root) {
  const elements = root.querySelectorAll('[aria-label], [placeholder], [title], [alt]');
  elements.forEach((element) => {
    if (element.closest('[data-no-kana]')) return;
    let attrs = ATTR_STATE.get(element);
    if (!attrs) {
      attrs = {};
      ATTR_STATE.set(element, attrs);
    }
    for (const attr of ATTRS) {
      if (!element.hasAttribute(attr)) continue;
      const current = element.getAttribute(attr);
      let state = attrs[attr];
      if (!state || current !== state.rendered) {
        state = { original: current, rendered: current };
        attrs[attr] = state;
      }
      const next = kanaize(state.original);
      if (current !== next) element.setAttribute(attr, next);
      state.rendered = next;
    }
  });
}

function restoreTextNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const state = TEXT_STATE.get(node);
    if (state) {
      node.nodeValue = state.original;
      TEXT_STATE.delete(node);
    }
    node = walker.nextNode();
  }
}

function restoreAttributes(root) {
  const elements = root.querySelectorAll('[aria-label], [placeholder], [title], [alt]');
  elements.forEach((element) => {
    const attrs = ATTR_STATE.get(element);
    if (!attrs) return;
    for (const [attr, state] of Object.entries(attrs)) {
      element.setAttribute(attr, state.original);
    }
    ATTR_STATE.delete(element);
  });
}

export function getTextMode() {
  return mode;
}

export function initTextMode() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'kana' || saved === 'normal') mode = saved;
  } catch {
    mode = 'normal';
  }
  document.documentElement.dataset.textMode = mode;
  return mode;
}

export function setTextMode(next) {
  mode = next === 'kana' ? 'kana' : 'normal';
  document.documentElement.dataset.textMode = mode;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // 保存できない環境では、その画面のあいだだけ切り替えます。
  }
  return mode;
}

export function toggleTextMode() {
  return setTextMode(mode === 'kana' ? 'normal' : 'kana');
}

export function applyTextMode(root = document.body) {
  if (!root) return;
  if (mode === 'kana') {
    applyToTextNodes(root);
    applyToAttributes(root);
  } else {
    restoreTextNodes(root);
    restoreAttributes(root);
  }
}

export function textModeLabel() {
  return mode === 'kana' ? '漢' : 'あ';
}
