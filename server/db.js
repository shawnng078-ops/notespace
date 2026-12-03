import mysql from "mysql2/promise";

import { getDatabaseSettings } from "./config.js";

export function createPoolFromEnvironment(environment = process.env) {
  const { config, missing } = getDatabaseSettings(environment);

  if (!config) {
    return { pool: null, missing };
  }

  return {
    pool: mysql.createPool(config),
    missing: [],
  };
}

export async function verifyDatabase(pool) {
  await pool.execute("SELECT 1");
  await pool.execute("SELECT id FROM notes LIMIT 1");
}

