import { createClient, Client } from '@libsql/client';
import { mkdirSync, existsSync } from 'fs';

let db: Client | null = null;

export async function initMemory(): Promise<void> {
  if (!existsSync('./data')) {
    mkdirSync('./data', { recursive: true });
  }

  db = createClient({ url: 'file:./data/memory.db' });
  await db.execute(`
    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT,
      answer TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('Memory: SQLite initialized');
}

export async function logConversation(question: string, answer: string): Promise<void> {
  if (!db) return;
  await db.execute({
    sql: 'INSERT INTO conversations (question, answer) VALUES (?, ?)',
    args: [question, answer]
  });
}
