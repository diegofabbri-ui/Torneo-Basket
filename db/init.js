const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Use /tmp for Vercel deployment as it's the only writable directory
const isVercel = process.env.VERCEL === '1' || process.env.VERCEL;
const dbPath = isVercel ? '/tmp/database.sqlite' : path.resolve(__dirname, 'database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to the database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
    }
});

// Run table creation synchronously in the database queue immediately after connection
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS teams (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            coach TEXT NOT NULL,
            email TEXT NOT NULL,
            score INTEGER DEFAULT 0,
            registration_date DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating table:', err.message);
        } else {
            console.log('Teams table initialized.');
        }
    });
});

module.exports = db;
