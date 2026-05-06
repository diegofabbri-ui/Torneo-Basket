require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const db = require('./db/init');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({
    secret: process.env.SESSION_SECRET || 'super-secret-key-football',
    resave: false,
    saveUninitialized: false
}));

// Routes
app.get('/', (req, res) => {
    res.render('index');
});

app.get('/register', (req, res) => {
    res.render('register');
});

app.post('/register', (req, res) => {
    const { name, coach, email } = req.body;

    if (!name || !coach || !email) {
        return res.render('register', { error: 'Tutti i campi sono obbligatori.' });
    }

    const query = `INSERT INTO teams (name, coach, email) VALUES (?, ?, ?)`;
    db.run(query, [name, coach, email], function(err) {
        if (err) {
            console.error('Error inserting team:', err.message);
            return res.render('register', { error: 'Errore interno del server riprova più tardi.' });
        }
        res.render('register', { success: true });
    });
});

app.get('/standings', (req, res) => {
    const query = `SELECT * FROM teams ORDER BY score DESC, id ASC`;
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Error fetching teams:', err.message);
            return res.render('standings', { teams: [] });
        }
        res.render('standings', { teams: rows });
    });
});

// Admin Authentication Middleware
const requireAuth = (req, res, next) => {
    if (req.session.isAdmin) {
        next();
    } else {
        res.redirect('/admin/login');
    }
};

app.get('/admin/login', (req, res) => {
    if (req.session.isAdmin) return res.redirect('/admin/dashboard');
    res.render('admin-login');
});

app.post('/admin/login', (req, res) => {
    const { password } = req.body;

    // Prevent login if ADMIN_PASSWORD is not set or empty in the environment
    if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.trim() === '') {
         return res.render('admin-login', { error: 'Configurazione server mancante. Contatta l\'amministratore.' });
    }

    if (password === process.env.ADMIN_PASSWORD) {
        req.session.isAdmin = true;
        res.redirect('/admin/dashboard');
    } else {
        res.render('admin-login', { error: 'Password errata.' });
    }
});

app.get('/admin/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.get('/admin/dashboard', requireAuth, (req, res) => {
    const query = `SELECT * FROM teams ORDER BY id DESC`;
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Error fetching teams for admin:', err.message);
            return res.render('admin-dashboard', { teams: [] });
        }
        res.render('admin-dashboard', { teams: rows });
    });
});

app.post('/admin/update-score', requireAuth, (req, res) => {
    const { teamId, newScore } = req.body;
    const query = `UPDATE teams SET score = ? WHERE id = ?`;

    db.run(query, [newScore, teamId], function(err) {
        if (err) {
            console.error('Error updating score:', err.message);
        }
        res.redirect('/admin/dashboard');
    });
});

// Start server for local development only
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

// Export the app for Vercel
module.exports = app;
