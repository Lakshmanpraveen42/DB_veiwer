const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'connections.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS connections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      config TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);
});

function createUser(username, passwordHash) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare("INSERT INTO users (username, password) VALUES (?, ?)");
    stmt.run([username, passwordHash], function(err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, username });
    });
    stmt.finalize();
  });
}

function getUserByUsername(username) {
  return new Promise((resolve, reject) => {
    db.get("SELECT * FROM users WHERE username = ?", [username], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function addConnection(userId, type, config) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare("INSERT INTO connections (user_id, type, config) VALUES (?, ?, ?)");
    stmt.run([userId, type, JSON.stringify(config)], function(err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, user_id: userId, type, config });
    });
    stmt.finalize();
  });
}

function getConnections(userId) {
  return new Promise((resolve, reject) => {
    db.all("SELECT id, user_id, type, config FROM connections WHERE user_id = ?", [userId], (err, rows) => {
      if (err) return reject(err);
      resolve(rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        type: row.type,
        config: JSON.parse(row.config)
      })));
    });
  });
}

function getConnectionById(userId, id) {
  return new Promise((resolve, reject) => {
    db.get("SELECT id, user_id, type, config FROM connections WHERE id = ? AND user_id = ?", [id, userId], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);
      resolve({
        id: row.id,
        user_id: row.user_id,
        type: row.type,
        config: JSON.parse(row.config)
      });
    });
  });
}

function deleteConnection(userId, id) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare("DELETE FROM connections WHERE id = ? AND user_id = ?");
    stmt.run([id, userId], function(err) {
      if (err) return reject(err);
      resolve({ changes: this.changes });
    });
    stmt.finalize();
  });
}

module.exports = {
  createUser,
  getUserByUsername,
  addConnection,
  getConnections,
  getConnectionById,
  deleteConnection
};
