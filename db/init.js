const fs = require('fs');
const path = require('path');

// Use /tmp for Vercel deployment as it's the only writable directory
const isVercel = process.env.VERCEL === '1' || process.env.VERCEL;
const dbPath = isVercel ? '/tmp/database.json' : path.resolve(__dirname, 'database.json');

// Initialize JSON database if it doesn't exist
const initDb = () => {
    if (!fs.existsSync(dbPath)) {
        fs.writeFileSync(dbPath, JSON.stringify({ teams: [], nextId: 1 }), 'utf8');
        console.log('JSON database initialized.');
    } else {
        console.log('Connected to JSON database.');
    }
};

initDb();

const getDb = () => {
    try {
        const data = fs.readFileSync(dbPath, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error('Error reading JSON DB:', err);
        return { teams: [], nextId: 1 };
    }
};

const saveDb = (data) => {
    try {
        fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
        console.error('Error writing to JSON DB:', err);
    }
};

const db = {
    getAllTeams: () => {
        const data = getDb();
        return data.teams.sort((a, b) => b.score - a.score || a.id - b.id);
    },
    getAdminTeams: () => {
        const data = getDb();
        return data.teams.sort((a, b) => b.id - a.id);
    },
    insertTeam: (name, coach, email) => {
        const data = getDb();
        const newTeam = {
            id: data.nextId++,
            name,
            coach,
            email,
            score: 0,
            registration_date: new Date().toISOString()
        };
        data.teams.push(newTeam);
        saveDb(data);
        return newTeam;
    },
    updateScore: (teamId, newScore) => {
        const data = getDb();
        const teamIndex = data.teams.findIndex(t => t.id === parseInt(teamId, 10));
        if (teamIndex !== -1) {
            data.teams[teamIndex].score = parseInt(newScore, 10);
            saveDb(data);
        }
    }
};

module.exports = db;
