const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const initDb = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        _id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL
      );
      CREATE TABLE IF NOT EXISTS exercises (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(_id),
        description TEXT NOT NULL,
        duration INTEGER NOT NULL,
        date DATE NOT NULL
      );
    `);
  } finally {
    client.release();
  }
};

module.exports = {
  query: (text, params) => pool.query(text, params),
  initDb,
};
