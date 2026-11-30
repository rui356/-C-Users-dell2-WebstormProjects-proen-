const express = require('express');
const { getDb } = require('../db');
const {
  getCatalog,
  getState,
  scanExhibit,
  answerExhibit,
  answerPlanet,
  checkReactionProducts,
  answerReaction,
  answerProblem,
  resetProgress
} = require('../services/museum-service');
const { ApiError } = require('../lib/api-error');

const router = express.Router();

function parseAnswer(value) {
  const answer = Number(value);
  if (!Number.isInteger(answer) || answer < 0) {
    throw new ApiError(400, '回答を選んでください。');
  }
  return answer;
}

function parseScanId(value) {
  if (value === undefined || value === null || value === '') return null;
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new ApiError(400, 'スキャンIDが正しくありません。');
  }
  return id;
}

function parseProducts(value) {
  if (!Array.isArray(value)) {
    throw new ApiError(400, '右辺の物質を選んでください。');
  }
  return value.filter((id) => typeof id === 'string' && id.length > 0);
}

router.get('/health', (req, res) => {
  const db = getDb();
  db.prepare('SELECT 1').get();
  res.json({ ok: true, time: Date.now() });
});

router.get('/bootstrap', (req, res) => {
  const db = getDb();
  res.json({ catalog: getCatalog(db), state: getState(db) });
});

router.get('/state', (req, res) => {
  const db = getDb();
  res.json({ state: getState(db) });
});

router.post('/scan', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  res.json(scanExhibit(db, body.code));
});

router.post('/exhibits/:id/answer', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  const result = answerExhibit(
    db,
    req.params.id,
    parseAnswer(body.answer),
    parseScanId(body.scanId)
  );
  res.json(result);
});

router.post('/planets/:id/answer', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  const result = answerPlanet(db, req.params.id, parseAnswer(body.answer));
  res.json(result);
});

router.post('/reactions/:id/check', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  res.json(checkReactionProducts(db, req.params.id, parseProducts(body.products)));
});

router.post('/reactions/:id/answer', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  const result = answerReaction(
    db,
    req.params.id,
    parseAnswer(body.answer),
    parseProducts(body.products)
  );
  res.json(result);
});

router.post('/problems/:id/answer', (req, res) => {
  const db = getDb();
  const body = req.body || {};
  const result = answerProblem(
    db,
    req.params.id,
    String(body.step || ''),
    parseAnswer(body.answer)
  );
  res.json(result);
});

router.post('/reset', (req, res) => {
  const db = getDb();
  res.json({ state: resetProgress(db) });
});

module.exports = router;
