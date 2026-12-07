/**
 * ゲームの読み取り・進行処理をまとめたサービス層。
 * ルーティング（HTTP）とDBの詳細を分離し、クイズの正解はクライアントへ送りません。
 */
const { ApiError } = require('../lib/api-error');

function groupBy(rows, key, valueKey) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row[key])) map.set(row[key], []);
    map.get(row[key]).push(row[valueKey]);
  }
  return map;
}

function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseOptions(row) {
  return parseJsonArray(row.quiz_options);
}

function parseProducts(row) {
  return parseJsonArray(row.products);
}

function publicExhibit(row, elementCodes) {
  return {
    id: row.id,
    title: row.title,
    icon: row.icon,
    place: row.place,
    qrCode: row.qr_code,
    lead: row.lead || '',
    description: row.description,
    elements: elementCodes || [],
    quiz: { question: row.quiz_question, options: parseOptions(row) }
  };
}

function getCatalog(db) {
  const elementRows = db.prepare('SELECT * FROM elements ORDER BY atomic_number ASC').all();
  const exhibitRows = db.prepare('SELECT * FROM exhibits ORDER BY sort_order ASC').all();
  const planetRows = db.prepare('SELECT * FROM planets ORDER BY sort_order ASC').all();
  const reactionRows = db.prepare('SELECT * FROM reactions ORDER BY sort_order ASC').all();
  const problemRows = db.prepare('SELECT * FROM problems ORDER BY sort_order ASC').all();
  const compoundRows = db.prepare('SELECT * FROM compounds ORDER BY sort_order ASC').all();

  // 関係テーブルはシード順（rowid 順）で返し、図鑑の並びを安定させます。
  const exhibitLinks = groupBy(
    db.prepare('SELECT exhibit_id, element_code FROM exhibit_elements ORDER BY rowid ASC').all(),
    'exhibit_id',
    'element_code'
  );
  const planetLinks = groupBy(
    db.prepare('SELECT planet_id, element_code FROM planet_elements ORDER BY rowid ASC').all(),
    'planet_id',
    'element_code'
  );
  const reactionLinks = groupBy(
    db.prepare('SELECT reaction_id, element_code FROM reaction_elements ORDER BY rowid ASC').all(),
    'reaction_id',
    'element_code'
  );
  const problemLinks = groupBy(
    db.prepare('SELECT problem_id, element_code FROM problem_elements ORDER BY rowid ASC').all(),
    'problem_id',
    'element_code'
  );
  const compoundLinks = new Map();
  for (const row of db
    .prepare('SELECT compound_id, element_code, quantity FROM compound_elements ORDER BY rowid ASC')
    .all()) {
    if (!compoundLinks.has(row.compound_id)) compoundLinks.set(row.compound_id, []);
    compoundLinks.get(row.compound_id).push({ code: row.element_code, quantity: row.quantity });
  }

  return {
    elements: elementRows.map((row) => ({
      code: row.code,
      name: row.name,
      atomicNumber: row.atomic_number,
      category: row.category,
      color: row.color,
      icon: row.icon,
      summary: row.summary,
      trivia: row.trivia,
      uses: row.uses
    })),
    exhibits: exhibitRows.map((row) => publicExhibit(row, exhibitLinks.get(row.id) || [])),
    planets: planetRows.map((row) => ({
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color,
      hasRing: Boolean(row.has_ring),
      description: row.description,
      elements: planetLinks.get(row.id) || [],
      quiz: { question: row.quiz_question, options: parseOptions(row) }
    })),
    reactions: reactionRows.map((row) => {
      const products = parseProducts(row);
      // correct フラグはクライアントへ送らず、必要な枠数（slots）だけを公開します。
      return {
        id: row.id,
        name: row.name,
        icon: row.icon,
        color: row.color,
        leftFormula: row.left_formula,
        description: row.description,
        note: row.note,
        elements: reactionLinks.get(row.id) || [],
        slots: products.filter((product) => product.correct).length,
        products: products.map((product) => ({
          id: product.id,
          formula: product.formula,
          coefficient: product.coefficient,
          label: product.label
        })),
        quiz: { question: row.quiz_question, options: parseOptions(row) }
      };
    }),
    problems: problemRows.map((row) => ({
      id: row.id,
      title: row.title,
      leftFormula: row.left_formula,
      categoryOptions: parseJsonArray(row.category_options),
      productOptions: parseJsonArray(row.product_options),
      elements: problemLinks.get(row.id) || []
    })),
    compounds: compoundRows.map((row) => ({
      id: row.id,
      name: row.name,
      formula: row.formula,
      color: row.color,
      description: row.description,
      uses: row.uses,
      trivia: row.trivia,
      elements: compoundLinks.get(row.id) || []
    }))
  };
}

function getState(db) {
  const foundElements = db
    .prepare('SELECT element_code FROM collected_elements ORDER BY collected_at ASC')
    .all()
    .map((row) => row.element_code);
  const visitedExhibits = db
    .prepare('SELECT exhibit_id FROM visited_exhibits ORDER BY completed_at ASC')
    .all()
    .map((row) => row.exhibit_id);
  const surveyedPlanets = db
    .prepare('SELECT planet_id FROM planet_surveys ORDER BY completed_at ASC')
    .all()
    .map((row) => row.planet_id);

  const reactionRows = db
    .prepare('SELECT reaction_id, attempts, completed_at FROM reaction_results')
    .all();
  const completedReactions = reactionRows
    .filter((row) => row.completed_at !== null)
    .map((row) => row.reaction_id);

  // 完成済みの反応だけ、右辺の物質（正解）を式の表示用に公開します。
  const reactionSolutions = {};
  for (const id of completedReactions) {
    const row = db.prepare('SELECT products FROM reactions WHERE id = ?').get(id);
    if (!row) continue;
    reactionSolutions[id] = parseProducts(row)
      .filter((product) => product.correct)
      .map((product) => product.id);
  }

  const problemRows = db
    .prepare('SELECT problem_id, type_correct, product_correct, attempts, completed_at FROM problem_results')
    .all();
  const solvedProblems = problemRows
    .filter((row) => row.completed_at !== null)
    .map((row) => row.problem_id);
  // 正解した問題だけ、右辺の式と解説を公開します。
  const problemSolutions = {};
  for (const id of solvedProblems) {
    const row = db.prepare('SELECT right_formula, explanation FROM problems WHERE id = ?').get(id);
    if (!row) continue;
    problemSolutions[id] = { rightFormula: row.right_formula, explanation: row.explanation };
  }

  const scanRows = db
    .prepare(
      'SELECT id, exhibit_id, code, created_at, used_at FROM scans ORDER BY created_at DESC, id DESC LIMIT 12'
    )
    .all();
  const scanCount = db.prepare('SELECT COUNT(*) AS count FROM scans').get().count;

  const kindRows = db
    .prepare(
      'SELECT kind, COUNT(*) AS total, COALESCE(SUM(is_correct), 0) AS correct FROM quiz_attempts GROUP BY kind'
    )
    .all();
  const byKind = {
    exhibit: { total: 0, correct: 0 },
    planet: { total: 0, correct: 0 },
    reaction: { total: 0, correct: 0 },
    problem: { total: 0, correct: 0 }
  };
  let attemptTotal = 0;
  let attemptCorrect = 0;
  for (const row of kindRows) {
    byKind[row.kind] = { total: row.total, correct: row.correct };
    attemptTotal += row.total;
    attemptCorrect += row.correct;
  }

  const exhibitNames = new Map(
    db.prepare('SELECT id, title FROM exhibits').all().map((row) => [row.id, row.title])
  );
  const planetNames = new Map(
    db.prepare('SELECT id, name FROM planets').all().map((row) => [row.id, row.name])
  );
  const reactionNames = new Map(
    db.prepare('SELECT id, name FROM reactions').all().map((row) => [row.id, row.name])
  );
  const problemNames = new Map(
    db.prepare('SELECT id, title FROM problems').all().map((row) => [row.id, row.title])
  );

  const recentAttempts = db
    .prepare(
      'SELECT kind, ref_id, answer_index, is_correct, created_at FROM quiz_attempts ORDER BY created_at DESC, id DESC LIMIT 8'
    )
    .all()
    .map((row) => {
      const [baseId] = String(row.ref_id).split(':');
      const name =
        row.kind === 'exhibit'
          ? exhibitNames.get(row.ref_id)
          : row.kind === 'planet'
            ? planetNames.get(row.ref_id)
            : row.kind === 'problem'
              ? problemNames.get(baseId)
              : reactionNames.get(row.ref_id);
      return {
        kind: row.kind,
        refId: row.ref_id,
        label: name || row.ref_id,
        correct: Boolean(row.is_correct),
        createdAt: row.created_at
      };
    });

  return {
    foundElements,
    visitedExhibits,
    surveyedPlanets,
    completedReactions,
    reactionAttempts: Object.fromEntries(reactionRows.map((row) => [row.reaction_id, row.attempts])),
    reactionSolutions,
    solvedProblems,
    problemAttempts: Object.fromEntries(problemRows.map((row) => [row.problem_id, row.attempts])),
    problemSteps: Object.fromEntries(
      problemRows.map((row) => [
        row.problem_id,
        { type: Boolean(row.type_correct), product: Boolean(row.product_correct) }
      ])
    ),
    problemSolutions,
    scans: scanRows.map((row) => ({
      id: row.id,
      exhibitId: row.exhibit_id,
      code: row.code,
      createdAt: row.created_at,
      usedAt: row.used_at
    })),
    scanCount,
    stats: {
      attempts: attemptTotal,
      correct: attemptCorrect,
      accuracy: attemptTotal ? Math.round((attemptCorrect / attemptTotal) * 100) : 0,
      byKind,
      recentAttempts
    }
  };
}

function assertAnswer(answer, max) {
  if (!Number.isInteger(answer) || answer < 0 || answer > max) {
    throw new ApiError(400, '回答の形式が正しくありません。');
  }
}

function recordAttempt(db, kind, refId, answer, isCorrect, now) {
  db.prepare(
    'INSERT INTO quiz_attempts (kind, ref_id, answer_index, is_correct, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(kind, refId, answer, isCorrect ? 1 : 0, now);
}

function scanExhibit(db, rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    throw new ApiError(400, 'QRコードを読み取るか、コードを入力してください。');
  }

  const exhibit = db.prepare('SELECT * FROM exhibits WHERE UPPER(qr_code) = ?').get(code);
  if (!exhibit) {
    throw new ApiError(404, 'このコードは館内の展示に対応していません。掲示のQRコードを確認してください。');
  }

  const now = Date.now();
  const result = db
    .prepare('INSERT INTO scans (exhibit_id, code, created_at) VALUES (?, ?, ?)')
    .run(exhibit.id, code, now);

  const elementCodes = db
    .prepare('SELECT element_code FROM exhibit_elements WHERE exhibit_id = ? ORDER BY rowid ASC')
    .all(exhibit.id)
    .map((row) => row.element_code);

  return {
    scan: {
      id: Number(result.lastInsertRowid),
      exhibitId: exhibit.id,
      code,
      createdAt: now,
      usedAt: null
    },
    exhibit: publicExhibit(exhibit, elementCodes),
    state: getState(db)
  };
}

function answerExhibit(db, exhibitId, answer, scanId) {
  const exhibit = db.prepare('SELECT * FROM exhibits WHERE id = ?').get(exhibitId);
  if (!exhibit) throw new ApiError(404, 'その展示は見つかりませんでした。');
  const options = parseOptions(exhibit);
  assertAnswer(answer, options.length - 1);

  let scan = null;
  if (scanId !== null && scanId !== undefined) {
    scan = db.prepare('SELECT * FROM scans WHERE id = ?').get(scanId);
    if (!scan) throw new ApiError(404, '読み取ったQRコードの記録が見つかりませんでした。');
    if (scan.exhibit_id !== exhibitId) {
      throw new ApiError(409, 'このQRコードは別の展示のものです。');
    }
  }

  const now = Date.now();
  const isCorrect = answer === exhibit.quiz_answer;
  recordAttempt(db, 'exhibit', exhibitId, answer, isCorrect, now);

  if (!isCorrect) {
    return { correct: false, message: 'おしい！もう一度考えてみよう。', state: getState(db) };
  }

  const elementCodes = db
    .prepare('SELECT element_code FROM exhibit_elements WHERE exhibit_id = ? ORDER BY rowid ASC')
    .all(exhibitId)
    .map((row) => row.element_code);
  const insertElement = db.prepare(
    'INSERT OR IGNORE INTO collected_elements (element_code, collected_at) VALUES (?, ?)'
  );

  let newlyAwarded = [];
  const complete = db.transaction(() => {
    newlyAwarded = elementCodes.filter((code) => insertElement.run(code, now).changes > 0);
    db.prepare(
      'INSERT OR IGNORE INTO visited_exhibits (exhibit_id, completed_at) VALUES (?, ?)'
    ).run(exhibitId, now);
    if (scan) {
      db.prepare('UPDATE scans SET used_at = ? WHERE id = ?').run(now, scan.id);
    } else {
      db.prepare(
        'UPDATE scans SET used_at = ? WHERE id = (SELECT id FROM scans WHERE exhibit_id = ? AND used_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 1)'
      ).run(now, exhibitId);
    }
  });
  complete();

  return {
    correct: true,
    newlyAwarded,
    message: `${exhibit.title}の調査に成功！`,
    state: getState(db)
  };
}

function answerPlanet(db, planetId, answer) {
  const planet = db.prepare('SELECT * FROM planets WHERE id = ?').get(planetId);
  if (!planet) throw new ApiError(404, 'その惑星は見つかりませんでした。');
  const options = parseOptions(planet);
  assertAnswer(answer, options.length - 1);

  const relatedElements = db
    .prepare('SELECT element_code FROM planet_elements WHERE planet_id = ? ORDER BY rowid ASC')
    .all(planetId)
    .map((row) => row.element_code);
  const foundCount = relatedElements.filter((code) =>
    db.prepare('SELECT 1 FROM collected_elements WHERE element_code = ?').get(code)
  ).length;
  if (foundCount === 0) {
    throw new ApiError(409, '先に館内で、この惑星に関係する元素を1つ以上見つけよう。');
  }

  const now = Date.now();
  const isCorrect = answer === planet.quiz_answer;
  recordAttempt(db, 'planet', planetId, answer, isCorrect, now);

  if (!isCorrect) {
    return { correct: false, message: '惜しい！もう一度考えてみよう。', state: getState(db) };
  }

  db.prepare('INSERT OR IGNORE INTO planet_surveys (planet_id, completed_at) VALUES (?, ?)').run(
    planetId,
    now
  );

  return {
    correct: true,
    message: `${planet.name}の調査完了！`,
    state: getState(db)
  };
}

function correctProductIds(row) {
  return parseProducts(row)
    .filter((product) => product.correct)
    .map((product) => product.id);
}

function normalizeProductIds(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((id) => typeof id === 'string' && id.length > 0);
}

function productsMatch(row, placed) {
  const expected = correctProductIds(row).sort();
  const actual = normalizeProductIds(placed);
  if (actual.length !== expected.length) return false;
  const unique = [...new Set(actual)].sort();
  if (unique.length !== actual.length) return false;
  return expected.length === unique.length && expected.every((id, index) => id === unique[index]);
}

function checkReactionProducts(db, reactionId, placed) {
  const reaction = db.prepare('SELECT * FROM reactions WHERE id = ?').get(reactionId);
  if (!reaction) throw new ApiError(404, 'その電気分解は見つかりませんでした。');

  const correct = productsMatch(reaction, placed);
  return {
    correct,
    message: correct
      ? '右辺はぴったり！最後に電極クイズへ進もう。'
      : '右辺の物質がちがうみたい。生成物をよく考えて並べ直そう。'
  };
}

function answerReaction(db, reactionId, answer, placed) {
  const reaction = db.prepare('SELECT * FROM reactions WHERE id = ?').get(reactionId);
  if (!reaction) throw new ApiError(404, 'その電気分解は見つかりませんでした。');
  const options = parseOptions(reaction);
  assertAnswer(answer, options.length - 1);

  if (!productsMatch(reaction, placed)) {
    throw new ApiError(400, '右辺の物質が正しくありません。生成物を並べ直してください。');
  }

  const now = Date.now();
  const isCorrect = answer === reaction.quiz_answer;
  recordAttempt(db, 'reaction', reactionId, answer, isCorrect, now);

  const existing = db
    .prepare('SELECT attempts, completed_at FROM reaction_results WHERE reaction_id = ?')
    .get(reactionId);
  if (!existing) {
    db.prepare(
      'INSERT INTO reaction_results (reaction_id, attempts, completed_at) VALUES (?, 1, ?)'
    ).run(reactionId, isCorrect ? now : null);
  } else {
    db.prepare(
      `UPDATE reaction_results
       SET attempts = attempts + 1, completed_at = COALESCE(completed_at, ?)
       WHERE reaction_id = ?`
    ).run(isCorrect ? now : null, reactionId);
  }

  if (!isCorrect) {
    return { correct: false, message: 'もう一度考えてみよう！', state: getState(db) };
  }

  return {
    correct: true,
    message: `${reaction.name}を完成！`,
    answer: correctProductIds(reaction),
    state: getState(db)
  };
}

function answerProblem(db, problemId, step, answer) {
  const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(problemId);
  if (!problem) throw new ApiError(404, 'その反応問題は見つかりませんでした。');
  if (step !== 'type' && step !== 'product') {
    throw new ApiError(400, '問題の段階が正しくありません。');
  }

  const options = parseJsonArray(
    step === 'type' ? problem.category_options : problem.product_options
  );
  assertAnswer(answer, options.length - 1);

  const expected = step === 'type' ? problem.category_answer : problem.product_answer;
  const isCorrect = answer === expected;
  const now = Date.now();
  recordAttempt(db, 'problem', `${problemId}:${step}`, answer, isCorrect, now);

  const existing = db
    .prepare(
      'SELECT type_correct, product_correct, attempts, completed_at FROM problem_results WHERE problem_id = ?'
    )
    .get(problemId);
  const typeCorrect = existing ? Boolean(existing.type_correct) : false;
  const productCorrect = existing ? Boolean(existing.product_correct) : false;
  const nextType = typeCorrect || (step === 'type' && isCorrect);
  const nextProduct = productCorrect || (step === 'product' && isCorrect);
  const solved = nextType && nextProduct;

  if (!existing) {
    db.prepare(
      'INSERT INTO problem_results (problem_id, type_correct, product_correct, attempts, completed_at) VALUES (?, ?, ?, 1, ?)'
    ).run(problemId, nextType ? 1 : 0, nextProduct ? 1 : 0, solved ? now : null);
  } else {
    db.prepare(
      `UPDATE problem_results
       SET type_correct = ?, product_correct = ?, attempts = attempts + 1,
           completed_at = COALESCE(completed_at, ?)
       WHERE problem_id = ?`
    ).run(nextType ? 1 : 0, nextProduct ? 1 : 0, solved ? now : null, problemId);
  }

  if (!isCorrect) {
    return {
      correct: false,
      step,
      solved,
      message:
        step === 'type'
          ? '反応の種類をもう一度考えてみよう。'
          : '右辺にできるものをもう一度考えてみよう。',
      state: getState(db)
    };
  }

  if (!solved) {
    return {
      correct: true,
      step,
      solved: false,
      message:
        step === 'type'
          ? '反応の種類はばっちり！右辺にできるものを選ぼう。'
          : '生成物も正解！',
      state: getState(db)
    };
  }

  return {
    correct: true,
    step,
    solved: true,
    message: '反応式を完成させました！',
    rightFormula: problem.right_formula,
    explanation: problem.explanation,
    state: getState(db)
  };
}

function resetProgress(db) {
  const reset = db.transaction(() => {
    db.prepare('DELETE FROM visited_exhibits').run();
    db.prepare('DELETE FROM collected_elements').run();
    db.prepare('DELETE FROM planet_surveys').run();
    db.prepare('DELETE FROM reaction_results').run();
    db.prepare('DELETE FROM problem_results').run();
    db.prepare('DELETE FROM quiz_attempts').run();
    db.prepare('DELETE FROM scans').run();
    db.prepare("DELETE FROM sqlite_sequence WHERE name = 'scans'").run();
  });
  reset();
  return getState(db);
}

module.exports = {
  getCatalog,
  getState,
  scanExhibit,
  answerExhibit,
  answerPlanet,
  checkReactionProducts,
  answerReaction,
  answerProblem,
  resetProgress
};
