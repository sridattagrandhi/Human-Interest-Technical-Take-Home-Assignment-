const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize SQLite database
const db = new sqlite3.Database('./401k.db', (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Create tables if they don't exist
function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      salary REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS contributions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      contribution_type TEXT NOT NULL,
      contribution_value REAL NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS contribution_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      date DATE NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Insert mock user data if table is empty
  db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
    if (!err && row.count === 0) {
      db.run(`
        INSERT INTO users (id, name, age, salary) 
        VALUES (1, 'John Doe', 30, 75000)
      `);

      // Insert mock YTD contribution history
      db.run(`
        INSERT INTO contributions (user_id, contribution_type, contribution_value) 
        VALUES (1, 'percentage', 5.0)
      `);

      // Mock contribution history (bi-weekly for 6 months)
      const contributions = [];
      for (let i = 0; i < 13; i++) {
        const date = new Date(2025, 0, 1 + (i * 14)); // Every 2 weeks starting Jan 1
        contributions.push(`(1, 288.46, '${date.toISOString().split('T')[0]}')`);
      }
      
      db.run(`
        INSERT INTO contribution_history (user_id, amount, date) 
        VALUES ${contributions.join(', ')}
      `);

      console.log('Mock data inserted');
    }
  });
}

// API Routes

// Get user data
app.get('/api/user/:userId', (req, res) => {
  const userId = req.params.userId;
  
  db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  });
});

// Get current contribution settings
app.get('/api/contributions/:userId', (req, res) => {
  const userId = req.params.userId;
  
  db.get(
    'SELECT * FROM contributions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1',
    [userId],
    (err, contribution) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(contribution || { contribution_type: 'percentage', contribution_value: 0 });
    }
  );
});

// Update contribution settings
app.post('/api/contributions/:userId', (req, res) => {
  const userId = req.params.userId;
  const { contribution_type, contribution_value } = req.body;

  if (!contribution_type || contribution_value === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (!['percentage', 'fixed'].includes(contribution_type)) {
    return res.status(400).json({ error: 'Invalid contribution type' });
  }

  db.run(
    'INSERT INTO contributions (user_id, contribution_type, contribution_value) VALUES (?, ?, ?)',
    [userId, contribution_type, contribution_value],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({
        id: this.lastID,
        user_id: userId,
        contribution_type,
        contribution_value,
        message: 'Contribution updated successfully'
      });
    }
  );
});

// Get YTD contribution total
app.get('/api/contributions/:userId/ytd', (req, res) => {
  const userId = req.params.userId;
  const currentYear = new Date().getFullYear();
  
  db.get(
    `SELECT SUM(amount) as ytd_total 
     FROM contribution_history 
     WHERE user_id = ? AND strftime('%Y', date) = ?`,
    [userId, currentYear.toString()],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ ytd_total: row.ytd_total || 0 });
    }
  );
});

// Get contribution history
app.get('/api/contributions/:userId/history', (req, res) => {
  const userId = req.params.userId;
  
  db.all(
    'SELECT * FROM contribution_history WHERE user_id = ? ORDER BY date DESC',
    [userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed');
    process.exit(0);
  });
});