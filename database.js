const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const fs = require("fs");

class Database {
  constructor() {
    // Create data directory if it doesn't exist
    const dataDir = path.join(__dirname, "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.dbPath = path.join(dataDir, "authmate.db");
    this.db = null;
  }

  async init() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          reject(err);
        } else {
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async createTables() {
    return new Promise((resolve, reject) => {
      const createTableSQL = `
                CREATE TABLE IF NOT EXISTS credentials (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    url TEXT NOT NULL,
                    username TEXT NOT NULL,
                    password TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

      this.db.run(createTableSQL, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  async addCredential(name, url, username, password) {
    return new Promise((resolve, reject) => {
      const insertSQL = `
                INSERT INTO credentials (name, url, username, password)
                VALUES (?, ?, ?, ?)
            `;

      this.db.run(insertSQL, [name, url, username, password], function (err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, name, url, username });
        }
      });
    });
  }

  async getAllCredentials() {
    return new Promise((resolve, reject) => {
      const selectSQL = `
                SELECT id, name, url, username, created_at, updated_at
                FROM credentials
                ORDER BY name ASC
            `;

      this.db.all(selectSQL, [], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  async getCredentialByName(name) {
    return new Promise((resolve, reject) => {
      const selectSQL = `
                SELECT * FROM credentials
                WHERE name = ?
            `;

      this.db.get(selectSQL, [name], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  async updateCredential(id, name, url, username, password) {
    return new Promise((resolve, reject) => {
      const updateSQL = `
                UPDATE credentials
                SET name = ?, url = ?, username = ?, password = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `;

      this.db.run(
        updateSQL,
        [name, url, username, password, id],
        function (err) {
          if (err) {
            reject(err);
          } else {
            resolve({ changes: this.changes });
          }
        }
      );
    });
  }

  async deleteCredential(id) {
    return new Promise((resolve, reject) => {
      const deleteSQL = `DELETE FROM credentials WHERE id = ?`;

      this.db.run(deleteSQL, [id], function (err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

module.exports = Database;
