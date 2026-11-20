import type { SQLiteDatabase } from "expo-sqlite";

const DATABASE_VERSION = 3;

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

    if (currentVersion < 2) {
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS media_parts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,

          media_id INTEGER NOT NULL,

          external_id INTEGER NOT NULL,
          source TEXT NOT NULL
            CHECK (source IN ('anilist', 'tmdb')),

          title TEXT NOT NULL,
          format TEXT,

          part_type TEXT NOT NULL
            CHECK (part_type IN ('season', 'movie', 'special', 'other')),

          season_year INTEGER,
          cover_image TEXT,

          status TEXT NOT NULL DEFAULT 'planned'
            CHECK (status IN ('planned', 'watching', 'completed')),

          progress INTEGER NOT NULL DEFAULT 0
            CHECK (progress >= 0),

          total_episodes INTEGER
            CHECK (total_episodes IS NULL OR total_episodes >= 0),

          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

          FOREIGN KEY (media_id)
            REFERENCES media(id)
            ON DELETE CASCADE,

          UNIQUE (source, external_id)
        );

        CREATE INDEX IF NOT EXISTS idx_media_parts_parent
        ON media_parts(media_id);

        CREATE INDEX IF NOT EXISTS idx_media_parts_status
        ON media_parts(status);
      `);
    }

    if (currentVersion < 3) {
      await database.execAsync(`
        ALTER TABLE media
        ADD COLUMN format TEXT;

        ALTER TABLE media
        ADD COLUMN part_type TEXT NOT NULL DEFAULT 'other'
          CHECK (part_type IN ('season', 'movie', 'special', 'other'));

        ALTER TABLE media
        ADD COLUMN season_year INTEGER;

        CREATE INDEX IF NOT EXISTS idx_media_part_type
        ON media(part_type);
      `);
    }

    await database.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  });
}
