/**
 * Express サーバーの入口。
 * - /api    : JSON API
 * - /vendor : node_modules の配信（Bootstrap / jsQR）
 * - それ以外 : client/ 以下のフロントエンド
 */
const path = require('path');
const express = require('express');
const { ROOT_DIR, CLIENT_DIR, DB_FILE } = require('./config');
const { initDb, closeDb } = require('./db');
const apiRouter = require('./routes/api');
const { ApiError } = require('./lib/api-error');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

app.use('/api', apiRouter);

app.use(
  '/vendor/bootstrap',
  express.static(path.join(ROOT_DIR, 'node_modules', 'bootstrap', 'dist'), { maxAge: '7d' })
);
app.use(
  '/vendor/bootstrap-icons',
  express.static(path.join(ROOT_DIR, 'node_modules', 'bootstrap-icons', 'font'), { maxAge: '7d' })
);
app.use(
  '/vendor/jsqr',
  express.static(path.join(ROOT_DIR, 'node_modules', 'jsqr', 'dist'), { maxAge: '7d' })
);
app.use(express.static(CLIENT_DIR, { extensions: ['html'] }));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: 'APIが見つかりません。' });
    return;
  }
  res.status(404).send('ページが見つかりません。');
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const status = error instanceof ApiError ? error.status : Number(error.status) || 500;
  if (status >= 500) {
    console.error('[server error]', error);
  }
  res.status(status).json({
    error: status >= 500 ? 'サーバーで問題が発生しました。もう一度お試しください。' : error.message
  });
});

function start() {
  initDb();
  const server = app.listen(PORT, () => {
    console.log('');
    console.log('  ◯ わくわく元素たんけん');
    console.log(`  → http://localhost:${PORT}`);
    console.log(`  → SQLite: ${DB_FILE}`);
    console.log('');
  });

  const shutdown = () => {
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  return server;
}

if (require.main === module) {
  start();
}

module.exports = { app, start };
