import type { SQLiteDatabase } from "expo-sqlite";

const DATABASE_VERSION = 1;

export async function initializeDatabase(
  database: SQLiteDatabase,
): Promise<void> {
  const result = await database.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );

  const currentVersion = result?.user_version ?? 0;

  if (currentVersion >= DATABASE_VERSION) {
    return;
  }

  await database.withTransactionAsync(async () => {
    if (currentVersion < 1) {
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS media (
          id INTEGER PRIMARY KEY AUTOINCREMENT,

          external_id INTEGER NOT NULL,
          source TEXT NOT NULL
            CHECK (source IN ('anilist', 'tmdb')),

          title TEXT NOT NULL,
          category TEXT NOT NULL
            CHECK (category IN ('Anime', 'Serien', 'Filme')),

          cover_image TEXT,

          status TEXT NOT NULL DEFAULT 'planned'
            CHECK (status IN ('planned', 'watching', 'completed')),

          progress INTEGER NOT NULL DEFAULT 0
            CHECK (progress >= 0),

          total_episodes INTEGER
            CHECK (total_episodes IS NULL OR total_episodes >= 0),

          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

          UNIQUE (source, external_id)
        );

        CREATE INDEX IF NOT EXISTS idx_media_category
        ON media(category);

        CREATE INDEX IF NOT EXISTS idx_media_status
        ON media(status);
      `);
    }

    await database.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  });
}
