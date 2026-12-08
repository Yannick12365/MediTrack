import type { SQLiteDatabase } from "expo-sqlite";

const DATABASE_VERSION = 9;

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
          source TEXT NOT NULL CHECK (source IN ('anilist', 'tmdb')),
          title TEXT NOT NULL,
          category TEXT NOT NULL CHECK (category IN ('Anime', 'Serien', 'Filme')),
          cover_image TEXT,
          status TEXT NOT NULL DEFAULT 'planned'
            CHECK (status IN ('planned', 'watching', 'completed')),
          progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
          total_episodes INTEGER CHECK (total_episodes IS NULL OR total_episodes >= 0),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (source, external_id)
        );
        CREATE INDEX IF NOT EXISTS idx_media_category ON media(category);
        CREATE INDEX IF NOT EXISTS idx_media_status ON media(status);
      `);
    }

    if (currentVersion < 2) {
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS media_parts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          media_id INTEGER NOT NULL,
          external_id INTEGER NOT NULL,
          source TEXT NOT NULL CHECK (source IN ('anilist', 'tmdb')),
          title TEXT NOT NULL,
          format TEXT,
          part_type TEXT NOT NULL
            CHECK (part_type IN ('season', 'movie', 'special', 'other')),
          season_year INTEGER,
          cover_image TEXT,
          status TEXT NOT NULL DEFAULT 'planned'
            CHECK (status IN ('planned', 'watching', 'completed')),
          progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
          total_episodes INTEGER CHECK (total_episodes IS NULL OR total_episodes >= 0),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (media_id) REFERENCES media(id) ON DELETE CASCADE,
          UNIQUE (source, external_id)
        );
        CREATE INDEX IF NOT EXISTS idx_media_parts_parent ON media_parts(media_id);
        CREATE INDEX IF NOT EXISTS idx_media_parts_status ON media_parts(status);
      `);
    }

    if (currentVersion < 3) {
      await database.execAsync(`
        ALTER TABLE media ADD COLUMN format TEXT;
        ALTER TABLE media ADD COLUMN part_type TEXT NOT NULL DEFAULT 'other'
          CHECK (part_type IN ('season', 'movie', 'special', 'other'));
        ALTER TABLE media ADD COLUMN season_year INTEGER;
        CREATE INDEX IF NOT EXISTS idx_media_part_type ON media(part_type);
      `);
    }

    if (currentVersion < 4) {
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS anime (
          anilist_id INTEGER PRIMARY KEY,
          title_romaji TEXT NOT NULL,
          title_english TEXT,
          title_native TEXT,
          cover_large TEXT NOT NULL DEFAULT '',
          cover_medium TEXT NOT NULL DEFAULT '',
          banner_image TEXT,
          description TEXT,
          episodes INTEGER,
          average_score INTEGER,
          season_year INTEGER,
          format TEXT,
          anilist_status TEXT,
          genres_json TEXT NOT NULL DEFAULT '[]',
          start_date_json TEXT NOT NULL DEFAULT '{}',
          end_date_json TEXT NOT NULL DEFAULT '{}',
          studios_json TEXT NOT NULL DEFAULT '{"nodes":[]}',
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS franchises (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          root_anilist_id INTEGER NOT NULL UNIQUE,
          title TEXT NOT NULL,
          cover_image TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (root_anilist_id) REFERENCES anime(anilist_id)
            ON DELETE RESTRICT
        );

        CREATE TABLE IF NOT EXISTS franchise_entries (
          franchise_id INTEGER NOT NULL,
          anilist_id INTEGER NOT NULL,
          relation_type TEXT NOT NULL,
          position INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (franchise_id, anilist_id),
          FOREIGN KEY (franchise_id) REFERENCES franchises(id)
            ON DELETE CASCADE,
          FOREIGN KEY (anilist_id) REFERENCES anime(anilist_id)
            ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_franchise_entries_anime
          ON franchise_entries(anilist_id);
      `);
    }

    if (currentVersion < 5) {
      // Nur abgeleitete Franchise-Cache-Daten zurücksetzen.
      // Persönliche Medien und media_parts bleiben erhalten.
      await database.execAsync(`
        DELETE FROM franchises;
        DELETE FROM anime;
      `);
    }

    if (currentVersion < 6) {
      // Dauerhafte Warteschlange für Franchise-Importe.
      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS franchise_import_queue (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          anilist_id INTEGER NOT NULL UNIQUE,
          status TEXT NOT NULL DEFAULT 'pending'
            CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
          attempts INTEGER NOT NULL DEFAULT 0,
          last_error TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_franchise_import_queue_status
          ON franchise_import_queue(status);
      `);
    }

    if (currentVersion < 7) {
      await database.execAsync(`
        ALTER TABLE franchise_import_queue ADD COLUMN batch_id TEXT;
        CREATE INDEX IF NOT EXISTS idx_franchise_import_queue_batch_status
          ON franchise_import_queue(batch_id, status);
      `);
    }

    if (currentVersion < 8) {
      // Die alte Background-Import-Queue wird nicht mehr verwendet.
      // Persönliche Medien und der Franchise-Cache bleiben unangetastet.
      await database.execAsync(`
        DROP INDEX IF EXISTS idx_franchise_import_queue_batch_status;
        DROP INDEX IF EXISTS idx_franchise_import_queue_status;
        DROP TABLE IF EXISTS franchise_import_queue;
      `);
    }

    if (currentVersion < 9) {
      // Bestehende Datensätze bleiben NULL und werden beim nächsten Öffnen geprüft.
      await database.execAsync(`
        ALTER TABLE franchises ADD COLUMN last_checked_at TEXT;
      `);
    }

    await database.execAsync("PRAGMA user_version = " + DATABASE_VERSION + ";");
  });
}
