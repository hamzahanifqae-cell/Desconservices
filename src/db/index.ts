import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const globalForDb = globalThis as unknown as { ffPool?: Pool };

// Reuse one connection pool across hot reloads in development.
// On cPanel the app user cannot create tables in "public", so the data lives in its own schema
// (DATABASE_SCHEMA=desconservices). Locally it is unset and everything stays in "public".
const dbSchema = process.env.DATABASE_SCHEMA?.replace(/[^a-z0-9_]/gi, '');
const pool = globalForDb.ffPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5, // shared hosting: keep the connection count modest
  ...(dbSchema ? { options: `-c search_path=${dbSchema},public` } : {}),
});
if (process.env.NODE_ENV !== 'production') globalForDb.ffPool = pool;

export const db = drizzle(pool, { schema });
export { schema };
