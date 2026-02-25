const express = require('express')
const app = express()
const cors = require('cors')
const path = require('path')
require('dotenv').config()
const db = require('./db')

app.use(cors())
app.use(express.static(path.join(__dirname, 'public')))
app.use(express.urlencoded({ extended: true }))
app.use(express.json())

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'))
});

// Initialize Database
db.initDb().then(() => console.log("Database initialized")).catch(err => console.error(err));

// Create User
app.post("/api/users", async (req, res) => {
  try {
    const { username } = req.body;
    const result = await db.query(
      'INSERT INTO users (username) VALUES ($1) ON CONFLICT (username) DO NOTHING RETURNING _id, username',
      [username]
    );
    
    if (result.rows.length === 0) {
      const existing = await db.query('SELECT _id, username FROM users WHERE username = $1', [username]);
      return res.json({
        username: existing.rows[0].username,
        _id: existing.rows[0]._id.toString()
      });
    }
    
    res.json({
      username: result.rows[0].username,
      _id: result.rows[0]._id.toString()
    });
  } catch (error) {
    res.json({ error: error.message });
  }
});

// Get all users
app.get("/api/users", async (req, res) => {
  try {
    const result = await db.query('SELECT _id::text, username FROM users');
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

// Add exercise
app.post("/api/users/:_id/exercises", async (req, res) => {
  try {
    const { _id } = req.params;
    let { description, duration, date } = req.body;
    
    const userResult = await db.query('SELECT username FROM users WHERE _id = $1', [_id]);
    if (userResult.rows.length === 0) return res.json({ error: "User not found" });
    
    const username = userResult.rows[0].username;
    const exerciseDate = date ? new Date(date) : new Date();
    
    await db.query(
      'INSERT INTO exercises (user_id, description, duration, date) VALUES ($1, $2, $3, $4)',
      [_id, description, parseInt(duration), exerciseDate]
    );
    
    res.json({
      _id: _id.toString(),
      username: username,
      date: exerciseDate.toDateString(),
      duration: parseInt(duration),
      description: description
    });
  } catch (error) {
    res.json({ error: error.message });
  }
});

// Get logs
app.get("/api/users/:_id/logs", async (req, res) => {
  try {
    const { _id } = req.params;
    const { from, to, limit } = req.query;
    
    const userResult = await db.query('SELECT username FROM users WHERE _id = $1', [_id]);
    if (userResult.rows.length === 0) return res.json({ error: "User not found" });
    
    let query = 'SELECT description, duration, date FROM exercises WHERE user_id = $1';
    let params = [_id];
    
    if (from) {
      params.push(new Date(from));
      query += ` AND date >= $${params.length}`;
    }
    if (to) {
      params.push(new Date(to));
      query += ` AND date <= $${params.length}`;
    }
    
    query += ' ORDER BY date DESC';
    
    if (limit) {
      params.push(parseInt(limit));
      query += ` LIMIT $${params.length}`;
    }
    
    const exercisesResult = await db.query(query, params);
    
    const log = exercisesResult.rows.map(e => ({
      description: e.description,
      duration: e.duration,
      date: new Date(e.date).toDateString()
    }));
    
    res.json({
      _id: _id.toString(),
      username: userResult.rows[0].username,
      count: log.length,
      log: log
    });
  } catch (error) {
    res.json({ error: error.message });
  }
});

const listener = app.listen(process.env.PORT || 5000, '0.0.0.0', () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
