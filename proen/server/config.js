const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const CLIENT_DIR = path.join(ROOT_DIR, 'client');
const DB_FILE = path.join(DATA_DIR, 'museum.db');

module.exports = { ROOT_DIR, DATA_DIR, CLIENT_DIR, DB_FILE };
