/**
 * 図鑑データの種（シード）。
 * サーバー起動時に SQLite へ upsert されるため、ここを直せば図鑑の中身を更新できます。
 * ゲームの進捗テーブルには触れないので、学習データは消えません。
 */

const elements = [
  {
    code: 'H',
    name: '水素',
    atomicNumber: 1,
    category: '非金属',
    color: '#7fd8ff',
    icon: '💨',
    summary: '宇宙でいちばん多くつくられる、いちばん軽い元素。',
    trivia: '星の中心では水素がヘリウムに変わる反応で、光と熱が生まれています。',
    uses: '水の材料 / ロケット燃料'
  },
  {
    code: 'He',
    name: 'ヘリウム',
    atomicNumber: 2,
    category: '希ガス',
    color: '#c7b6ff',
    icon: '🎈',
    summary: '風船を浮かせる、とても軽い気体。',
    trivia: '空気より軽いので、風船だけでなく超低温の冷却にも使われます。',
    uses: '風船 / 冷却材'
  },
  {
    code: 'O',
    name: '酸素',
    atomicNumber: 8,
    category: '非金属',
    color: '#8fe3c0',
    icon: '🫧',
    summary: '呼吸や燃焼を支える、地球の生命に欠かせない元素。',
    trivia: '地球の地殻の約46%を酸素が占めるといわれています。',
    uses: '呼吸 / 水'
  },
  {
    code: 'Fe',
    name: '鉄',
    atomicNumber: 26,
    category: '遷移金属',
    color: '#f2a77d',
    icon: '🔩',
    summary: '惑星の核にも多く含まれる、丈夫な金属。',
    trivia: '火星の赤い色は、地表の酸化鉄（さび）によるものです。',
    uses: '鉄鋼 / 惑星の核'
  },
  {
    code: 'Si',
    name: 'ケイ素',
    atomicNumber: 14,
    category: '半金属',
    color: '#ffd479',
    icon: '💎',
    summary: '砂や岩石、ガラスに含まれる元素。',
    trivia: '石英は二酸化ケイ素 SiO₂。砂浜もケイ素の宝庫です。',
    uses: 'ガラス / 半導体'
  },
  {
    code: 'Mg',
    name: 'マグネシウム',
    atomicNumber: 12,
    category: '金属',
    color: '#b9e48b',
    icon: '✨',
    summary: '葉緑素の中心にある、光合成を支える金属。',
    trivia: 'マグネシウムを燃やすと、まぶしい白い光を出します。',
    uses: '軽合金 / 光合成'
  },
  {
    code: 'C',
    name: '炭素',
    atomicNumber: 6,
    category: '非金属',
    color: '#9aa6c8',
    icon: '🌱',
    summary: 'ダイヤモンドにも鉛筆の芯にもなる、多才な元素。',
    trivia: '同じ炭素でも、原子の並び方でダイヤモンドや黒鉛になります。',
    uses: '有機物 / 電池'
  },
  {
    code: 'Na',
    name: 'ナトリウム',
    atomicNumber: 11,
    category: '金属',
    color: '#ffb3c7',
    icon: '🧂',
    summary: '食塩に含まれる、やわらかい金属。',
    trivia: '単体では水と激しく反応しますが、塩化物として身近に存在します。',
    uses: '食塩 / 街灯'
  },
  {
    code: 'Cl',
    name: '塩素',
    atomicNumber: 17,
    category: '非金属',
    color: '#a7e0a1',
    icon: '🧪',
    summary: '消毒や食塩に使われる、黄緑色の気体。',
    trivia: '塩素はプールの消毒にも使われますが、扱いには注意が必要です。',
    uses: '食塩 / 消毒'
  },
  {
    code: 'N',
    name: '窒素',
    atomicNumber: 7,
    category: '非金属',
    color: '#b8c6ff',
    icon: '☁️',
    summary: '空気の約78%を占める、いちばん身近な気体。',
    trivia: '窒素はたんぱく質にも含まれ、生き物の体をつくっています。',
    uses: '空気 / 肥料'
  }
];

/**
 * 奥州宇宙遊学館（https://uchuyugakukan.com/）の館内エリアをモデルにした展示。
 * 元素と展示内容の科学的な対応は無理に作らず、「このエリアのQRコードを読み取る」という
 * 館内ガイドとして見せる方針です。
 */
const exhibits = [
  {
    id: 'e1',
    title: '大地',
    icon: '🌏',
    place: '1F 常設展示室「大地」',
    qrCode: 'OSAM-1F-DAICHI',
    lead: 'プロローグ：さあ、宇宙の世界へ',
    description: '大地は宇宙につながり、奥州もまた宇宙とつながっています。宇宙を知る楽しさ、感じるすばらしさを伝える展示です。',
    quiz: '奥州宇宙遊学館があるのはどこ？',
    options: ['岩手県奥州市', '宮城県仙台市', '青森県弘前市'],
    answer: 0,
    elements: ['H', 'O']
  },
  {
    id: 'e2',
    title: '4次元デジタル宇宙シアター',
    icon: '🎬',
    place: '1F シアター室',
    qrCode: 'OSAM-1F-THEATER',
    lead: '銀河のはてまで旅に出かけよう',
    description: '国立天文台が開発した「4次元デジタル宇宙シアター」。最新のデジタルデータで、地球から宇宙の果てまでを旅します。定員30名。',
    quiz: '4次元デジタル宇宙シアターの「4次元」とは？',
    options: ['4つの部屋', '空間3次元＋時間1次元', '4人の案内人'],
    answer: 1,
    elements: ['He']
  },
  {
    id: 'e3',
    title: '月',
    icon: '🌕',
    place: '1F 常設展示室「月」',
    qrCode: 'OSAM-1F-MOON',
    lead: '研究の今とこれから',
    description: '月とILCの模型、本物のナノ・ジャスミン衛星を展示しています。最新の科学をわかりやすく学べる部屋です。',
    quiz: '月の表面にある、丸いくぼみを何という？',
    options: ['オアシス', 'カルデラ', 'クレーター'],
    answer: 2,
    elements: ['Si', 'Mg']
  },
  {
    id: 'e4',
    title: '銀河',
    icon: '🌌',
    place: '2F 常設展示室「銀河」',
    qrCode: 'OSAM-2F-GALAXY',
    lead: 'さわってみよう！',
    description: '惑星の重力くらべ、月のパズル、マジックミラー、パラボラクッション、隕石。さわって体験する展示と、7億分の1の太陽系モデルがあります。',
    quiz: '天の川銀河の中心にあると考えられている天体は？',
    options: ['超大質量ブラックホール', '巨大な月', '太陽'],
    answer: 0,
    elements: ['Fe', 'C']
  },
  {
    id: 'e5',
    title: '風',
    icon: '🌬️',
    place: '2F 常設展示室「風」',
    qrCode: 'OSAM-2F-WIND',
    lead: '宮沢賢治と緯度観測所',
    description: '『風の又三郎』や『銀河鉄道の夜』が生まれるきっかけとなった場所として、宮沢賢治と天文・宇宙のつながりをたどります。',
    quiz: '「銀河鉄道の夜」を書いた作家は？',
    options: ['夏目漱石', '宮沢賢治', '芥川龍之介'],
    answer: 1,
    elements: ['N']
  },
  {
    id: 'e6',
    title: '星',
    icon: '✨',
    place: '2F 常設展示室「星」',
    qrCode: 'OSAM-2F-STARS',
    lead: '宇宙の謎に迫る',
    description: '緯度観測所の歴史と、ここで研究を続けてきた多くの人々のエピソードを紹介しています。脈々と続く観測の歴史を見てみよう。',
    quiz: '国立天文台水沢VLBI観測所の主な研究テーマは？',
    options: ['深海の生物を調べる', '火山の噴火を予測する', '電波で宇宙を観測する'],
    answer: 2,
    elements: ['Na', 'Cl']
  }
];

const planets = [
  {
    id: 'mercury',
    name: '水星',
    icon: '☿️',
    color: '#c8b6a6',
    hasRing: false,
    description: '太陽に最も近い岩石惑星。大きな金属核がある。',
    quiz: '水星の特徴は？',
    options: ['太陽に最も近い', '環が最も目立つ', '太陽系最大'],
    answer: 0,
    elements: ['Fe', 'Si']
  },
  {
    id: 'venus',
    name: '金星',
    icon: '🟡',
    color: '#ffd98a',
    hasRing: false,
    description: '二酸化炭素を主成分とする厚い大気をもつ。',
    quiz: '金星の大気の主成分は？',
    options: ['酸素', '二酸化炭素', 'ヘリウム'],
    answer: 1,
    elements: ['C', 'O']
  },
  {
    id: 'earth',
    name: '地球',
    icon: '🌍',
    color: '#7dcfff',
    hasRing: false,
    description: '地球全体では鉄、酸素、ケイ素、マグネシウムなどが主要な元素。',
    quiz: '地球の表面に液体で広く存在するものは？',
    options: ['水', '鉄', 'ヘリウム'],
    answer: 0,
    elements: ['O', 'Fe', 'Si', 'Mg']
  },
  {
    id: 'mars',
    name: '火星',
    icon: '🔴',
    color: '#ff9a7a',
    hasRing: false,
    description: '酸化鉄を含む地表のちりが赤い色に関係している。',
    quiz: '火星が赤く見えるのは何に関係する？',
    options: ['酸化鉄', '植物', '液体の海'],
    answer: 0,
    elements: ['Fe', 'O']
  },
  {
    id: 'jupiter',
    name: '木星',
    icon: '🟠',
    color: '#f5c48b',
    hasRing: false,
    description: '水素とヘリウムが主体の巨大ガス惑星。',
    quiz: '木星の主な構成元素は？',
    options: ['鉄とケイ素', '水素とヘリウム', 'ナトリウムと塩素'],
    answer: 1,
    elements: ['H', 'He']
  },
  {
    id: 'saturn',
    name: '土星',
    icon: '🪐',
    color: '#e9d39a',
    hasRing: true,
    description: '水素とヘリウムが主体。環は氷粒などでできている。',
    quiz: '土星の環に多く含まれるものは？',
    options: ['氷の粒', '木材', '溶岩の海'],
    answer: 0,
    elements: ['H', 'He']
  },
  {
    id: 'uranus',
    name: '天王星',
    icon: '🔵',
    color: '#9be7e7',
    hasRing: true,
    description: '水素・ヘリウムを含む大気にメタンも存在する氷巨星。',
    quiz: '青緑色に関係する大気中の物質は？',
    options: ['メタン', '食塩', '酸化鉄'],
    answer: 0,
    elements: ['H', 'He', 'C']
  },
  {
    id: 'neptune',
    name: '海王星',
    icon: '🌐',
    color: '#8da8ff',
    hasRing: false,
    description: '太陽から最も遠い惑星。大気にはメタンなどがある。',
    quiz: '8惑星で太陽から最も遠いのは？',
    options: ['火星', '木星', '海王星'],
    answer: 2,
    elements: ['H', 'He', 'C']
  }
];

/**
 * 電気分解ラボの反応式。
 * products のうち correct: true のカードを右辺に並べると正解です。
 * 係数はカードに含めて表示します（例: 2H₂）。
 */
const reactions = [
  {
    id: 'water',
    name: '水の電気分解',
    icon: '💧',
    color: '#7fd8ff',
    leftFormula: '2H₂O',
    description: '水に電流を流すと、水素と酸素に分かれます。',
    note: '陰極（−極）に水素、陽極（＋極）に酸素が発生します。気体の体積比は水素:酸素＝2:1です。',
    quiz: '陽極（＋極）で発生する気体は？',
    options: ['酸素', '水素', '塩素'],
    answer: 0,
    elements: ['H', 'O'],
    products: [
      { id: 'h2', formula: 'H₂', coefficient: 2, label: '水素', correct: true },
      { id: 'o2', formula: 'O₂', coefficient: 1, label: '酸素', correct: true },
      { id: 'h2o2', formula: 'H₂O₂', coefficient: 1, label: '過酸化水素', correct: false },
      { id: 'o', formula: 'O', coefficient: 2, label: '酸素原子', correct: false }
    ]
  },
  {
    id: 'hydrochloric-acid',
    name: '塩酸の電気分解',
    icon: '🧪',
    color: '#a7e0a1',
    leftFormula: '2HCl',
    description: '塩酸に電流を流すと、水素と塩素に分かれます。',
    note: '陰極（−極）に水素、陽極（＋極）に塩素が発生します。塩素は黄緑色の気体です。',
    quiz: '陰極（−極）で発生する気体は？',
    options: ['塩素', '水素', '酸素'],
    answer: 1,
    elements: ['H', 'Cl'],
    products: [
      { id: 'h2', formula: 'H₂', coefficient: 1, label: '水素', correct: true },
      { id: 'cl2', formula: 'Cl₂', coefficient: 1, label: '塩素', correct: true },
      { id: 'hcl', formula: 'HCl', coefficient: 1, label: '塩化水素', correct: false },
      { id: 'h', formula: 'H', coefficient: 2, label: '水素原子', correct: false }
    ]
  },
  {
    id: 'salt-water',
    name: '食塩水の電気分解',
    icon: '🧂',
    color: '#ffb3c7',
    leftFormula: '2NaCl + 2H₂O',
    description: '食塩水に電流を流すと、水素と塩素が発生し、水酸化ナトリウムができます。',
    note: '陰極側に水素、陽極側に塩素が発生します。全体の反応式では水酸化ナトリウムも生成します。',
    quiz: '陰極側で発生する気体は？',
    options: ['水素', '塩素', '酸素'],
    answer: 0,
    elements: ['Na', 'Cl', 'H', 'O'],
    products: [
      { id: 'naoh', formula: 'NaOH', coefficient: 2, label: '水酸化ナトリウム', correct: true },
      { id: 'h2', formula: 'H₂', coefficient: 1, label: '水素', correct: true },
      { id: 'cl2', formula: 'Cl₂', coefficient: 1, label: '塩素', correct: true },
      { id: 'na', formula: 'Na', coefficient: 2, label: 'ナトリウム', correct: false },
      { id: 'o2', formula: 'O₂', coefficient: 1, label: '酸素', correct: false }
    ]
  },
  {
    id: 'molten-salt',
    name: '塩化ナトリウムの溶融電解',
    icon: '🔥',
    color: '#ffd479',
    leftFormula: '2NaCl',
    description: '高温で溶かした塩化ナトリウムに電流を流すと、ナトリウムと塩素に分かれます。',
    note: '陰極（−極）にナトリウム、陽極（＋極）に塩素が生成します。溶融電解は金属を取り出す方法です。',
    quiz: '陰極で生成する物質は？',
    options: ['ナトリウム', '塩素', '水素'],
    answer: 0,
    elements: ['Na', 'Cl'],
    products: [
      { id: 'na', formula: 'Na', coefficient: 2, label: 'ナトリウム', correct: true },
      { id: 'cl2', formula: 'Cl₂', coefficient: 1, label: '塩素', correct: true },
      { id: 'nacl', formula: 'NaCl', coefficient: 2, label: '塩化ナトリウム', correct: false },
      { id: 'h2', formula: 'H₂', coefficient: 1, label: '水素', correct: false }
    ]
  },
  {
    id: 'molten-magnesium',
    name: '塩化マグネシウムの溶融電解',
    icon: '⚙️',
    color: '#b9e48b',
    leftFormula: 'MgCl₂',
    description: '溶かした塩化マグネシウムを電気分解すると、マグネシウムと塩素になります。',
    note: '陰極（−極）にマグネシウム、陽極（＋極）に塩素が生成します。',
    quiz: '陽極で発生する気体は？',
    options: ['酸素', '水素', '塩素'],
    answer: 2,
    elements: ['Mg', 'Cl'],
    products: [
      { id: 'mg', formula: 'Mg', coefficient: 1, label: 'マグネシウム', correct: true },
      { id: 'cl2', formula: 'Cl₂', coefficient: 1, label: '塩素', correct: true },
      { id: 'mgo', formula: 'MgO', coefficient: 1, label: '酸化マグネシウム', correct: false },
      { id: 'o2', formula: 'O₂', coefficient: 1, label: '酸素', correct: false }
    ]
  },
  {
    id: 'molten-iron-oxide',
    name: '酸化鉄(III)の溶融電解',
    icon: '🔩',
    color: '#f2a77d',
    leftFormula: '2Fe₂O₃',
    description: '高温で溶かした酸化鉄(III)を電気分解すると、鉄と酸素になります。',
    note: '陰極（−極）に鉄、陽極（＋極）に酸素が生成します。工業的な製錬の考え方につながります。',
    quiz: '陰極で生成する金属は？',
    options: ['アルミニウム', '鉄', 'ナトリウム'],
    answer: 1,
    elements: ['Fe', 'O'],
    products: [
      { id: 'fe', formula: 'Fe', coefficient: 4, label: '鉄', correct: true },
      { id: 'o2', formula: 'O₂', coefficient: 3, label: '酸素', correct: true },
      { id: 'feo', formula: 'FeO', coefficient: 2, label: '酸化鉄(II)', correct: false },
      { id: 'o', formula: 'O', coefficient: 3, label: '酸素原子', correct: false }
    ]
  }
];

/**
 * 反応クイズ（電気分解以外の反応）。
 * 2段階で出題します：①反応の種類を選ぶ ②右辺にできるものを選ぶ。
 * 正解番号はサーバー側だけが持ち、クライアントへは選択肢のみ公開します。
 */
const problems = [
  {
    id: 'combine-water',
    title: '水素と酸素から水ができる',
    leftFormula: '2H₂ + O₂',
    rightFormula: '2H₂O',
    categoryOptions: ['化合', '燃焼', '中和', '熱分解'],
    categoryAnswer: 0,
    productOptions: ['H₂O₂', '2OH', '2H₂O', 'H₂'],
    productAnswer: 2,
    explanation: '2種類以上の物質が結びついて別の物質になる反応を化合といいます。水素と酸素が結びつくと水になります。',
    elements: ['H', 'O']
  },
  {
    id: 'combust-carbon',
    title: '炭素が燃えて二酸化炭素になる',
    leftFormula: 'C + O₂',
    rightFormula: 'CO₂',
    categoryOptions: ['還元', '燃焼', '熱分解', '中和'],
    categoryAnswer: 1,
    productOptions: ['CO₂', 'CO', 'C₂O', 'O₃'],
    productAnswer: 0,
    explanation: '物質が酸素と結びつき、光と熱を出しながら激しく反応することを燃焼といいます。炭素が完全に燃えると二酸化炭素になります。',
    elements: ['C', 'O']
  },
  {
    id: 'oxidize-iron',
    title: '鉄がさびる',
    leftFormula: '4Fe + 3O₂',
    rightFormula: '2Fe₂O₃',
    categoryOptions: ['中和', '還元', '酸化', '燃焼'],
    categoryAnswer: 2,
    productOptions: ['4FeO', '2Fe₂O₃', 'FeO₂', '2Fe₃O₄'],
    productAnswer: 1,
    explanation: '鉄が酸素と結びついて酸化鉄になる反応は酸化です。燃焼のように強い光や熱を出さず、ゆっくり進みます。',
    elements: ['Fe', 'O']
  },
  {
    id: 'reduce-copper',
    title: '酸化銅から銅を取り出す',
    leftFormula: 'CuO + H₂',
    rightFormula: 'Cu + H₂O',
    categoryOptions: ['還元', '酸化', '化合', '中和'],
    categoryAnswer: 0,
    productOptions: ['Cu + H₂O₂', 'CuH₂ + O₂', 'CuO₂ + H₂', 'Cu + H₂O'],
    productAnswer: 3,
    explanation: '酸化物から酸素を取り除く反応を還元といいます。水素が酸化銅の酸素を受け取り、銅と水になります。',
    elements: ['H', 'O']
  },
  {
    id: 'neutralize-salt',
    title: '塩酸と水酸化ナトリウムが打ち消し合う',
    leftFormula: 'HCl + NaOH',
    rightFormula: 'NaCl + H₂O',
    categoryOptions: ['燃焼', '熱分解', '還元', '中和'],
    categoryAnswer: 3,
    productOptions: ['NaCl + H₂', 'NaCl + H₂O', 'Na₂O + HCl', 'NaH + Cl₂O'],
    productAnswer: 1,
    explanation: '酸とアルカリが反応して、たがいの性質を打ち消し合うことを中和といいます。塩と水ができます。',
    elements: ['H', 'Cl', 'Na', 'O']
  },
  {
    id: 'decompose-limestone',
    title: '石灰石を熱して分解する',
    leftFormula: 'CaCO₃',
    rightFormula: 'CaO + CO₂',
    categoryOptions: ['熱分解', '化合', '中和', '酸化'],
    categoryAnswer: 0,
    productOptions: ['Ca + CO₂ + O₂', 'CaC + O₃', 'CaO + CO₂', 'CaO₂ + CO'],
    productAnswer: 2,
    explanation: '1つの物質が熱によって2つ以上に分かれる反応を熱分解といいます。石灰石（炭酸カルシウム）を熱すると、生石灰と二酸化炭素になります。',
    elements: ['C', 'O']
  },
  {
    id: 'combine-ammonia',
    title: '窒素と水素からアンモニアができる',
    leftFormula: 'N₂ + 3H₂',
    rightFormula: '2NH₃',
    categoryOptions: ['燃焼', '還元', '化合', '熱分解'],
    categoryAnswer: 2,
    productOptions: ['NH₄', '2NH₃', '2NH', 'N₂H₃'],
    productAnswer: 1,
    explanation: '窒素と水素が結びついてアンモニアになる反応も化合です。工業的には高温・高圧でつくられます。',
    elements: ['N', 'H']
  },
  {
    id: 'combust-methane',
    title: 'メタンが燃える',
    leftFormula: 'CH₄ + 2O₂',
    rightFormula: 'CO₂ + 2H₂O',
    categoryOptions: ['中和', '燃焼', '還元', '熱分解'],
    categoryAnswer: 1,
    productOptions: ['CO + 2H₂O', 'C + 2H₂O₂', 'CH₃OH + O₂', 'CO₂ + 2H₂O'],
    productAnswer: 3,
    explanation: 'メタンが酸素と結びつき、光と熱を出しながら二酸化炭素と水になる反応は燃焼です。',
    elements: ['C', 'H', 'O']
  }
];

/**
 * 化合物マップ用のデータ。
 * elements は構成する元素と、その個数（化学式の係数）を表します。
 * 構成元素をすべて発見すると、化合物の詳細が読めるようになります。
 */
const compounds = [
  {
    id: 'water',
    name: '水',
    formula: 'H₂O',
    color: '#7fd8ff',
    description: '水素と酸素が結びついてできる、いちばん身近な化合物。',
    uses: '飲み水 / 川・海 / 雨',
    trivia: '水素と酸素が2:1の割合で結びついています。生命に欠かせない物質です。',
    elements: [
      { code: 'H', quantity: 2 },
      { code: 'O', quantity: 1 }
    ]
  },
  {
    id: 'carbon-dioxide',
    name: '二酸化炭素',
    formula: 'CO₂',
    color: '#9aa6c8',
    description: '炭素が酸素と結びついてできる気体。',
    uses: '炭酸飲料 / 植物の光合成 / ドライアイス',
    trivia: '空気中に約0.04%含まれ、地球の温暖化にも関係しています。',
    elements: [
      { code: 'C', quantity: 1 },
      { code: 'O', quantity: 2 }
    ]
  },
  {
    id: 'salt',
    name: '食塩',
    formula: 'NaCl',
    color: '#ffb3c7',
    description: 'ナトリウムと塩素が結びついてできる白い結晶。',
    uses: '料理の塩 / 海水 / 保存料',
    trivia: '塩素は有毒ですが、ナトリウムと結びつくと身近な食塩になります。',
    elements: [
      { code: 'Na', quantity: 1 },
      { code: 'Cl', quantity: 1 }
    ]
  },
  {
    id: 'iron-oxide',
    name: '酸化鉄',
    formula: 'Fe₂O₃',
    color: '#f2a77d',
    description: '鉄が酸素と結びついてできる赤さび。',
    uses: '赤い土 / 顔料 / 鉄の製錬',
    trivia: '火星の赤い色も、酸化鉄によるものです。',
    elements: [
      { code: 'Fe', quantity: 2 },
      { code: 'O', quantity: 3 }
    ]
  },
  {
    id: 'silica',
    name: '二酸化ケイ素',
    formula: 'SiO₂',
    color: '#ffd479',
    description: 'ケイ素と酸素からできる、砂や石英の主成分。',
    uses: '砂 / ガラス / 石英',
    trivia: '砂浜の多くは二酸化ケイ素でできています。',
    elements: [
      { code: 'Si', quantity: 1 },
      { code: 'O', quantity: 2 }
    ]
  },
  {
    id: 'magnesium-oxide',
    name: '酸化マグネシウム',
    formula: 'MgO',
    color: '#b9e48b',
    description: 'マグネシウムが酸素と結びついてできる白い粉。',
    uses: '耐火材 / 胃薬の原料 / 肥料',
    trivia: 'マグネシウムを燃やすと、まぶしい白い光とともにできます。',
    elements: [
      { code: 'Mg', quantity: 1 },
      { code: 'O', quantity: 1 }
    ]
  },
  {
    id: 'ammonia',
    name: 'アンモニア',
    formula: 'NH₃',
    color: '#b8c6ff',
    description: '窒素と水素からできる、刺激臭のある気体。',
    uses: '肥料 / 冷媒 / 洗剤',
    trivia: '工業的には高温・高圧で、窒素と水素からつくられます。',
    elements: [
      { code: 'N', quantity: 1 },
      { code: 'H', quantity: 3 }
    ]
  },
  {
    id: 'methane',
    name: 'メタン',
    formula: 'CH₄',
    color: '#8fb3cc',
    description: '炭素と水素からできる、天然ガスの主成分。',
    uses: '都市ガス / 天然ガス / 燃料',
    trivia: 'メタンが燃えると、二酸化炭素と水ができます。',
    elements: [
      { code: 'C', quantity: 1 },
      { code: 'H', quantity: 4 }
    ]
  },
  {
    id: 'hydrogen-chloride',
    name: '塩化水素',
    formula: 'HCl',
    color: '#a7e0a1',
    description: '水素と塩素からできる気体。水に溶けると塩酸になります。',
    uses: '塩酸 / 胃酸 / 金属の洗浄',
    trivia: '塩酸は強い酸性で、金属と反応して水素を発生します。',
    elements: [
      { code: 'H', quantity: 1 },
      { code: 'Cl', quantity: 1 }
    ]
  },
  {
    id: 'sodium-hydroxide',
    name: '水酸化ナトリウム',
    formula: 'NaOH',
    color: '#ffd479',
    description: 'ナトリウム・酸素・水素からできる強アルカリ。',
    uses: '石けん / 紙づくり / 食品添加物',
    trivia: '水に溶かすと強いアルカリ性を示し、酸を中和します。',
    elements: [
      { code: 'Na', quantity: 1 },
      { code: 'O', quantity: 1 },
      { code: 'H', quantity: 1 }
    ]
  }
];

module.exports = { elements, exhibits, planets, reactions, problems, compounds };
