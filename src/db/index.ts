import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const globalForDb = globalThis as unknown as { ffPool?: Pool };

// Reuse one connection pool across hot reloads in development.
const pool = globalForDb.ffPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
if (process.env.NODE_ENV !== 'production') globalForDb.ffPool = pool;

export const db = drizzle(pool, { schema });
export { schema };
