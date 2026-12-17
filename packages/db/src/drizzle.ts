import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

let _pool: Pool | null = null;
let _db: NodePgDatabase<typeof schema> | null = null;

function initDb(): NodePgDatabase<typeof schema> {
  if (_db) return _db;
  const connectionString = process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error(
      "Chưa cấu hình biến môi trường POSTGRES_URL cho tính năng Thư mời / Avatar."
    );
  }
  _pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 2_000,
    connectionTimeoutMillis: 5_000,
    allowExitOnIdle: true,
  });
  _db = drizzle(_pool, { schema });
  return _db;
}

export function getPool(): Pool {
  initDb();
  return _pool!;
}

// Lazy proxy so importing `db` during `next build` never crashes when POSTGRES_URL is unset
export const db = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    const instance = initDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
