/**
 * SQLite 接続・スキーマ作成・図鑑データのシードを担当します。
 * better-sqlite3 は同期的に動くため、小さなゲームAPIでは扱いやすい構成です。
 */
const fs = require('fs');
const Database = require('better-sqlite3');
const { DATA_DIR, DB_FILE } = require('./config');
const { elements, exhibits, planets, reactions, problems, compounds } = require('./data/seed');

let db;

const schema = `
CREATE TABLE IF NOT EXISTS elements (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  atomic_number INTEGER NOT NULL,
  category TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  summary TEXT NOT NULL,
  trivia TEXT NOT NULL,
  uses TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exhibits (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  icon TEXT NOT NULL,
  place TEXT NOT NULL,
  qr_code TEXT NOT NULL DEFAULT '',
  lead TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  quiz_question TEXT NOT NULL,
  quiz_options TEXT NOT NULL,
  quiz_answer INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS exhibit_elements (
  exhibit_id TEXT NOT NULL REFERENCES exhibits(id) ON DELETE CASCADE,
  element_code TEXT NOT NULL REFERENCES elements(code) ON DELETE CASCADE,
  PRIMARY KEY (exhibit_id, element_code)
);

CREATE TABLE IF NOT EXISTS planets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  has_ring INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  quiz_question TEXT NOT NULL,
  quiz_options TEXT NOT NULL,
  quiz_answer INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS planet_elements (
  planet_id TEXT NOT NULL REFERENCES planets(id) ON DELETE CASCADE,
  element_code TEXT NOT NULL REFERENCES elements(code) ON DELETE CASCADE,
  PRIMARY KEY (planet_id, element_code)
);

CREATE TABLE IF NOT EXISTS reactions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  left_formula TEXT NOT NULL,
  description TEXT NOT NULL,
  note TEXT NOT NULL,
  quiz_question TEXT NOT NULL,
  quiz_options TEXT NOT NULL,
  quiz_answer INTEGER NOT NULL,
  products TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reaction_elements (
  reaction_id TEXT NOT NULL REFERENCES reactions(id) ON DELETE CASCADE,
  element_code TEXT NOT NULL REFERENCES elements(code) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  PRIMARY KEY (reaction_id, element_code)
);

CREATE TABLE IF NOT EXISTS reaction_results (
  reaction_id TEXT PRIMARY KEY REFERENCES reactions(id) ON DELETE CASCADE,
  attempts INTEGER NOT NULL DEFAULT 0,
  completed_at INTEGER
);

CREATE TABLE IF NOT EXISTS problems (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  left_formula TEXT NOT NULL,
  right_formula TEXT NOT NULL,
  category_options TEXT NOT NULL,
  category_answer INTEGER NOT NULL,
  product_options TEXT NOT NULL,
  product_answer INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS problem_elements (
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  element_code TEXT NOT NULL REFERENCES elements(code) ON DELETE CASCADE,
  PRIMARY KEY (problem_id, element_code)
);

CREATE TABLE IF NOT EXISTS problem_results (
  problem_id TEXT PRIMARY KEY REFERENCES problems(id) ON DELETE CASCADE,
  type_correct INTEGER NOT NULL DEFAULT 0,
  product_correct INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  completed_at INTEGER
);

CREATE TABLE IF NOT EXISTS compounds (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  formula TEXT NOT NULL,
  color TEXT NOT NULL,
  description TEXT NOT NULL,
  uses TEXT NOT NULL,
  trivia TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS compound_elements (
  compound_id TEXT NOT NULL REFERENCES compounds(id) ON DELETE CASCADE,
  element_code TEXT NOT NULL REFERENCES elements(code) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (compound_id, element_code)
);

CREATE TABLE IF NOT EXISTS scans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exhibit_id TEXT NOT NULL REFERENCES exhibits(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  used_at INTEGER
);

CREATE TABLE IF NOT EXISTS collected_elements (
  element_code TEXT PRIMARY KEY REFERENCES elements(code) ON DELETE CASCADE,
  collected_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS visited_exhibits (
  exhibit_id TEXT PRIMARY KEY REFERENCES exhibits(id) ON DELETE CASCADE,
  completed_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS planet_surveys (
  planet_id TEXT PRIMARY KEY REFERENCES planets(id) ON DELETE CASCADE,
  completed_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  answer_index INTEGER NOT NULL,
  is_correct INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_created ON quiz_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_created ON scans(created_at DESC);
`;

function hasColumn(connection, table, column) {
  return connection
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .some((row) => row.name === column);
}

function ensureColumn(connection, table, column, definition) {
  if (!hasColumn(connection, table, column)) {
    connection.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function seedCatalog(connection) {
  const upsertElement = connection.prepare(`
    INSERT INTO elements (code, name, atomic_number, category, color, icon, summary, trivia, uses)
    VALUES (@code, @name, @atomicNumber, @category, @color, @icon, @summary, @trivia, @uses)
    ON CONFLICT(code) DO UPDATE SET
      name = excluded.name, atomic_number = excluded.atomic_number, category = excluded.category,
      color = excluded.color, icon = excluded.icon, summary = excluded.summary,
      trivia = excluded.trivia, uses = excluded.uses
  `);
  const upsertExhibit = connection.prepare(`
    INSERT INTO exhibits (id, title, icon, place, qr_code, lead, description, quiz_question, quiz_options, quiz_answer, sort_order)
    VALUES (@id, @title, @icon, @place, @qrCode, @lead, @description, @quiz, @options, @answer, @sortOrder)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title, icon = excluded.icon, place = excluded.place,
      qr_code = excluded.qr_code, lead = excluded.lead,
      description = excluded.description, quiz_question = excluded.quiz_question,
      quiz_options = excluded.quiz_options, quiz_answer = excluded.quiz_answer,
      sort_order = excluded.sort_order
  `);
  const upsertPlanet = connection.prepare(`
    INSERT INTO planets (id, name, icon, color, has_ring, description, quiz_question, quiz_options, quiz_answer, sort_order)
    VALUES (@id, @name, @icon, @color, @hasRing, @description, @quiz, @options, @answer, @sortOrder)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name, icon = excluded.icon, color = excluded.color,
      has_ring = excluded.has_ring, description = excluded.description,
      quiz_question = excluded.quiz_question, quiz_options = excluded.quiz_options,
      quiz_answer = excluded.quiz_answer, sort_order = excluded.sort_order
  `);
  const upsertReaction = connection.prepare(`
    INSERT INTO reactions (
      id, name, icon, color, left_formula, description, note,
      quiz_question, quiz_options, quiz_answer, products, sort_order
    )
    VALUES (
      @id, @name, @icon, @color, @leftFormula, @description, @note,
      @quiz, @options, @answer, @products, @sortOrder
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name, icon = excluded.icon, color = excluded.color,
      left_formula = excluded.left_formula, description = excluded.description,
      note = excluded.note, quiz_question = excluded.quiz_question,
      quiz_options = excluded.quiz_options, quiz_answer = excluded.quiz_answer,
      products = excluded.products, sort_order = excluded.sort_order
  `);

  const upsertProblem = connection.prepare(`
    INSERT INTO problems (
      id, title, left_formula, right_formula,
      category_options, category_answer, product_options, product_answer,
      explanation, sort_order
    )
    VALUES (
      @id, @title, @leftFormula, @rightFormula,
      @categoryOptions, @categoryAnswer, @productOptions, @productAnswer,
      @explanation, @sortOrder
    )
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title, left_formula = excluded.left_formula,
      right_formula = excluded.right_formula,
      category_options = excluded.category_options,
      category_answer = excluded.category_answer,
      product_options = excluded.product_options,
      product_answer = excluded.product_answer,
      explanation = excluded.explanation,
      sort_order = excluded.sort_order
  `);

  const upsertCompound = connection.prepare(`
    INSERT INTO compounds (id, name, formula, color, description, uses, trivia, sort_order)
    VALUES (@id, @name, @formula, @color, @description, @uses, @trivia, @sortOrder)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name, formula = excluded.formula, color = excluded.color,
      description = excluded.description, uses = excluded.uses,
      trivia = excluded.trivia, sort_order = excluded.sort_order
  `);

  const run = connection.transaction(() => {
    elements.forEach((item) => upsertElement.run(item));
    exhibits.forEach((item, index) => {
      upsertExhibit.run({
        id: item.id,
        title: item.title,
        icon: item.icon,
        place: item.place,
        qrCode: item.qrCode,
        lead: item.lead || '',
        description: item.description,
        quiz: item.quiz,
        options: JSON.stringify(item.options),
        answer: item.answer,
        sortOrder: index
      });
    });
    planets.forEach((item, index) => {
      upsertPlanet.run({
        id: item.id,
        name: item.name,
        icon: item.icon,
        color: item.color,
        hasRing: item.hasRing ? 1 : 0,
        description: item.description,
        quiz: item.quiz,
        options: JSON.stringify(item.options),
        answer: item.answer,
        sortOrder: index
      });
    });
    reactions.forEach((item, index) => {
      upsertReaction.run({
        id: item.id,
        name: item.name,
        icon: item.icon,
        color: item.color,
        leftFormula: item.leftFormula,
        description: item.description,
        note: item.note,
        quiz: item.quiz,
        options: JSON.stringify(item.options),
        answer: item.answer,
        products: JSON.stringify(item.products),
        sortOrder: index
      });
    });
    problems.forEach((item, index) => {
      upsertProblem.run({
        id: item.id,
        title: item.title,
        leftFormula: item.leftFormula,
        rightFormula: item.rightFormula,
        categoryOptions: JSON.stringify(item.categoryOptions),
        categoryAnswer: item.categoryAnswer,
        productOptions: JSON.stringify(item.productOptions),
        productAnswer: item.productAnswer,
        explanation: item.explanation,
        sortOrder: index
      });
    });
    compounds.forEach((item, index) => {
      upsertCompound.run({
        id: item.id,
        name: item.name,
        formula: item.formula,
        color: item.color,
        description: item.description,
        uses: item.uses,
        trivia: item.trivia,
        sortOrder: index
      });
    });

    // 関係テーブルはシードを正として毎回作り直します（進捗には影響しません）。
    connection.prepare('DELETE FROM exhibit_elements').run();
    connection.prepare('DELETE FROM planet_elements').run();
    connection.prepare('DELETE FROM reaction_elements').run();
    connection.prepare('DELETE FROM problem_elements').run();
    connection.prepare('DELETE FROM compound_elements').run();

    const linkExhibit = connection.prepare(
      'INSERT INTO exhibit_elements (exhibit_id, element_code) VALUES (?, ?)'
    );
    const linkPlanet = connection.prepare(
      'INSERT INTO planet_elements (planet_id, element_code) VALUES (?, ?)'
    );
    const linkReaction = connection.prepare(
      'INSERT INTO reaction_elements (reaction_id, element_code, quantity) VALUES (?, ?, ?)'
    );
    const linkProblem = connection.prepare(
      'INSERT INTO problem_elements (problem_id, element_code) VALUES (?, ?)'
    );
    const linkCompound = connection.prepare(
      'INSERT INTO compound_elements (compound_id, element_code, quantity) VALUES (?, ?, ?)'
    );

    exhibits.forEach((item) => item.elements.forEach((code) => linkExhibit.run(item.id, code)));
    planets.forEach((item) => item.elements.forEach((code) => linkPlanet.run(item.id, code)));
    reactions.forEach((item) => {
      item.elements.forEach((code, index) => {
        const quantity = item.elements.filter((entry) => entry === code).length;
        if (index === item.elements.indexOf(code)) {
          linkReaction.run(item.id, code, quantity);
        }
      });
    });
    problems.forEach((item) => item.elements.forEach((code) => linkProblem.run(item.id, code)));
    compounds.forEach((item) => {
      item.elements.forEach((link) => linkCompound.run(item.id, link.code, link.quantity));
    });
  });

  run();
}

function initDb() {
  if (db) return db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new Database(DB_FILE);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(schema);
  // 既存DB（写真機能つきのスキーマ）でも動くように、足りない列だけ追加します。
  ensureColumn(db, 'exhibits', 'qr_code', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'exhibits', 'lead', "TEXT NOT NULL DEFAULT ''");
  seedCatalog(db);
  return db;
}

function getDb() {
  if (!db) return initDb();
  return db;
}

function closeDb() {
  if (db) {
    db.close();
    db = undefined;
  }
}

module.exports = { initDb, getDb, closeDb, DB_FILE };
