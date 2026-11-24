import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";

import { initializeDatabase } from "./migrations";

const DATABASE_NAME = "meditrack.db";

let database: SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (database) {
    return database;
  }

  const connection = await openDatabaseAsync(DATABASE_NAME);

  await connection.execAsync("PRAGMA foreign_keys = ON;");

  await initializeDatabase(connection);

  database = connection;

  return database;
}
