import { Pool } from 'pg'

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'yjs_todos',
    port: 5432,
})

// Initialize tables
const initDB = async () => {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS documents (
      name TEXT PRIMARY KEY,
      data BYTEA
    );
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT,
      bio TEXT,
      birth_date DATE,
      gender TEXT
    );
    CREATE TABLE IF NOT EXISTS workspaces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_id INTEGER REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS todo_items (
      id TEXT PRIMARY KEY,
      workspace_id TEXT REFERENCES workspaces(id) ON DELETE CASCADE,
      title TEXT,
      description TEXT,
      due_date TIMESTAMP,
      completed BOOLEAN DEFAULT FALSE,
      author TEXT,
      created_at BIGINT
    );
  `)
}

initDB().catch(console.error)

export const query = (text: string, params?: any[]) => pool.query(text, params)
