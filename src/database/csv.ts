import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import DirectFileReader from "../../modules/direct-file-reader/src/DirectFileReaderModule";
import { getDatabase } from "./database";

const LEGACY_CSV_HEADERS = [
  "record_type",
  "id",
  "media_id",
  "external_id",
  "source",
  "title",
  "category",
  "cover_image",
  "format",
  "part_type",
  "season_year",
  "status",
  "progress",
  "total_episodes",
  "created_at",
  "updated_at",
];

type CsvRecord = Record<string, string>;

export type ImportProgress = {
  current: number;
  total: number;
};

function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return "";

  const text = String(value);

  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function createCsvRow(values: unknown[]): string {
  return values.map(escapeCsv).join(",");
}

function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const char = csv[i];
    const next = csv[i + 1];

    if (char === '"' && insideQuotes && next === '"') {
      value += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      row.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !insideQuotes) {
      if (char === "\r" && next === "\n") i++;

      row.push(value);
      value = "";

      if (row.some((cell) => cell.trim() !== "")) {
        rows.push(row);
      }

      row = [];
    } else {
      value += char;
    }
  }

  row.push(value);

  if (row.some((cell) => cell.trim() !== "")) {
    rows.push(row);
  }

  return rows;
}

function requiredNumber(value: string, field: string): number {
  const parsed = Number(value);

  if (!value.trim() || !Number.isFinite(parsed)) {
    throw new Error(`Ungültiger Zahlenwert für "${field}".`);
  }

  return parsed;
}

function nullableNumber(value: string): number | null {
  if (!value.trim()) return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function nullableText(value: string): string | null {
  return value.trim() ? value : null;
}

function validateRecord(record: CsvRecord, index: number): void {
  const rowNumber = index + 2;

  if (!["media", "media_part"].includes(record.record_type)) {
    throw new Error(`Ungültiger Datensatztyp in Zeile ${rowNumber}.`);
  }

  if (!["anilist", "tmdb"].includes(record.source)) {
    throw new Error(`Ungültige Quelle in Zeile ${rowNumber}.`);
  }

  if (!record.title.trim()) {
    throw new Error(`Titel fehlt in Zeile ${rowNumber}.`);
  }

  if (!["planned", "watching", "completed"].includes(record.status)) {
    throw new Error(`Ungültiger Status in Zeile ${rowNumber}.`);
  }

  if (record.record_type === "media") {
    if (!["Anime", "Serien", "Filme"].includes(record.category)) {
      throw new Error(`Ungültige Kategorie in Zeile ${rowNumber}.`);
    }
  }

  if (record.record_type === "media_part") {
    if (!["season", "movie", "special", "other"].includes(record.part_type)) {
      throw new Error(`Ungültiger Part-Typ in Zeile ${rowNumber}.`);
    }
  }

  requiredNumber(record.external_id, "external_id");
  requiredNumber(record.progress, "progress");
}

/**
 * Speichert die CSV-Datei auf Android über den Storage Access Framework.
 * Der Benutzer kann dabei den gewünschten Speicherort auswählen.
 */
async function saveCsvOnAndroid(csv: string): Promise<boolean> {
  const permissions =
    await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

  if (!permissions.granted) {
    return false;
  }

  const fileUri = await FileSystem.StorageAccessFramework.createFileAsync(
    permissions.directoryUri,
    "meditrack-export.csv",
    "text/csv",
  );

  await FileSystem.writeAsStringAsync(fileUri, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return true;
}

/**
 * Exportiert die komplette lokale Datenbank als CSV.
 *
 * Rückgabewert:
 * true  = Export erfolgreich
 * false = Benutzer hat die Speicherort-Auswahl abgebrochen
 */
export async function exportDatabaseToCsv(): Promise<boolean> {
  const db = await getDatabase();
  const tables = [
    ["media", await db.getAllAsync<Record<string, unknown>>("SELECT * FROM media ORDER BY id ASC")],
    ["media_part", await db.getAllAsync<Record<string, unknown>>("SELECT * FROM media_parts ORDER BY id ASC")],
    ["anime", await db.getAllAsync<Record<string, unknown>>("SELECT * FROM anime ORDER BY anilist_id ASC")],
    ["franchise", await db.getAllAsync<Record<string, unknown>>("SELECT * FROM franchises ORDER BY id ASC")],
    ["franchise_entry", await db.getAllAsync<Record<string, unknown>>("SELECT * FROM franchise_entries ORDER BY franchise_id, position")],
  ] as const;

  const rows: string[] = [
    createCsvRow(["record_type", "payload_json"]),
    createCsvRow(["backup_meta", JSON.stringify({
      formatVersion: 2,
      databaseVersion: 9,
      exportedAt: new Date().toISOString(),
    })]),
  ];

  for (const [recordType, records] of tables) {
    for (const record of records) {
      rows.push(createCsvRow([recordType, JSON.stringify(record)]));
    }
  }

  const csv = "\uFEFF" + rows.join("\n");

  if (Platform.OS === "web") {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "meditrack-export.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  if (Platform.OS === "android") return saveCsvOnAndroid(csv);

  const fileUri = `${FileSystem.cacheDirectory}meditrack-export.csv`;
  await FileSystem.writeAsStringAsync(fileUri, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: "text/csv",
      dialogTitle: "MediTrack CSV-Export",
      UTI: "public.comma-separated-values-text",
    });
    return true;
  }
  throw new Error("Teilen von Dateien wird auf diesem Gerät nicht unterstützt.");
}

type BackupPayload = Record<string, unknown>;

function backupNumber(payload: BackupPayload, field: string): number {
  const value = payload[field];
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`Ungültiger Wert für "${field}" im Datenbank-Backup.`);
  return parsed;
}

function backupText(payload: BackupPayload, field: string): string {
  const value = payload[field];
  if (typeof value !== "string") {
    throw new Error(`Fehlender Textwert "${field}" im Datenbank-Backup.`);
  }
  return value;
}

function backupNullable(payload: BackupPayload, field: string): string | number | null {
  const value = payload[field];
  return value === undefined || value === null ? null : value as string | number;
}

async function importFullBackup(
  rows: CsvRecord[],
  onProgress?: (progress: ImportProgress) => void,
): Promise<{ media: number; mediaParts: number; franchises: number; franchiseEntries: number; cancelled: false }> {
  const parsed = rows.map((row, index) => {
    let payload: BackupPayload;
    try {
      const value: unknown = JSON.parse(row.payload_json);
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
      payload = value as BackupPayload;
    } catch {
      throw new Error(`Ungültige JSON-Daten in Backup-Zeile ${index + 2}.`);
    }
    return { type: row.record_type, payload };
  });

  const metadata = parsed.find((record) => record.type === "backup_meta");
  if (!metadata || metadata.payload.formatVersion !== 2) {
    throw new Error("Die CSV-Datei besitzt eine nicht unterstützte Backup-Version.");
  }

  const supportedTypes = new Set([
    "backup_meta", "media", "media_part", "anime", "franchise", "franchise_entry",
  ]);
  for (const record of parsed) {
    if (!supportedTypes.has(record.type)) {
      throw new Error(`Unbekannter Datensatztyp "${record.type}" im Datenbank-Backup.`);
    }
  }

  const mediaRows = parsed.filter((record) => record.type === "media");
  const partRows = parsed.filter((record) => record.type === "media_part");
  const animeRows = parsed.filter((record) => record.type === "anime");
  const franchiseRows = parsed.filter((record) => record.type === "franchise");
  const entryRows = parsed.filter((record) => record.type === "franchise_entry");
  const total = mediaRows.length + partRows.length + animeRows.length + franchiseRows.length + entryRows.length;
  let current = 0;
  let importedMedia = 0;
  let importedParts = 0;
  let importedFranchises = 0;
  let importedEntries = 0;
  const mediaIdMap = new Map<number, number>();
  const franchiseIdMap = new Map<number, number>();
  const db = await getDatabase();
  const progress = () => {
    current += 1;
    onProgress?.({ current, total });
  };
  onProgress?.({ current: 0, total });

  await db.withTransactionAsync(async () => {
    for (const { payload } of mediaRows) {
      const oldId = backupNumber(payload, "id");
      const source = backupText(payload, "source");
      const externalId = backupNumber(payload, "external_id");
      const existing = await db.getFirstAsync<{ id: number }>(
        "SELECT id FROM media WHERE source = ? AND external_id = ?",
        source, externalId,
      );
      if (existing) {
        mediaIdMap.set(oldId, existing.id);
        progress();
        continue;
      }

      const idConflict = await db.getFirstAsync<{ id: number }>("SELECT id FROM media WHERE id = ?", oldId);
      const columns = [
        "external_id", "source", "title", "category", "cover_image", "format",
        "part_type", "season_year", "status", "progress", "total_episodes",
        "created_at", "updated_at",
      ];
      const values = [
        externalId, source, backupText(payload, "title"), backupText(payload, "category"),
        backupNullable(payload, "cover_image"), backupNullable(payload, "format"),
        backupNullable(payload, "part_type") ?? "other", backupNullable(payload, "season_year"),
        backupNullable(payload, "status") ?? "planned", backupNumber(payload, "progress"),
        backupNullable(payload, "total_episodes"), backupNullable(payload, "created_at"),
        backupNullable(payload, "updated_at"),
      ];
      const useOriginalId = !idConflict;
      const placeholders = values.map(() => "?").join(", ");
      const result = await db.runAsync(
        `INSERT INTO media (${useOriginalId ? "id, " : ""}${columns.join(", ")})
         VALUES (${useOriginalId ? "?, " : ""}${placeholders})`,
        ...(useOriginalId ? [oldId, ...values] : values),
      );
      mediaIdMap.set(oldId, useOriginalId ? oldId : result.lastInsertRowId);
      importedMedia += 1;
      progress();
    }

    for (const { payload } of partRows) {
      const oldId = backupNumber(payload, "id");
      const source = backupText(payload, "source");
      const externalId = backupNumber(payload, "external_id");
      const oldMediaId = backupNumber(payload, "media_id");
      const mediaId = mediaIdMap.get(oldMediaId);
      if (!mediaId) throw new Error(`Das Hauptmedium mit Backup-ID ${oldMediaId} fehlt.`);

      const existing = await db.getFirstAsync<{ id: number }>(
        "SELECT id FROM media_parts WHERE source = ? AND external_id = ?",
        source, externalId,
      );
      if (existing) {
        progress();
        continue;
      }

      const idConflict = await db.getFirstAsync<{ id: number }>("SELECT id FROM media_parts WHERE id = ?", oldId);
      const columns = [
        "media_id", "external_id", "source", "title", "format", "part_type",
        "season_year", "cover_image", "status", "progress", "total_episodes",
        "created_at", "updated_at",
      ];
      const values = [
        mediaId, externalId, source, backupText(payload, "title"),
        backupNullable(payload, "format"), backupText(payload, "part_type"),
        backupNullable(payload, "season_year"), backupNullable(payload, "cover_image"),
        backupNullable(payload, "status") ?? "planned", backupNumber(payload, "progress"),
        backupNullable(payload, "total_episodes"), backupNullable(payload, "created_at"),
        backupNullable(payload, "updated_at"),
      ];
      const useOriginalId = !idConflict;
      const placeholders = values.map(() => "?").join(", ");
      await db.runAsync(
        `INSERT INTO media_parts (${useOriginalId ? "id, " : ""}${columns.join(", ")})
         VALUES (${useOriginalId ? "?, " : ""}${placeholders})`,
        ...(useOriginalId ? [oldId, ...values] : values),
      );
      importedParts += 1;
      progress();
    }

    for (const { payload } of animeRows) {
      const id = backupNumber(payload, "anilist_id");
      await db.runAsync(
        `INSERT INTO anime (
          anilist_id, title_romaji, title_english, title_native,
          cover_large, cover_medium, banner_image, description, episodes,
          average_score, season_year, format, anilist_status, genres_json,
          start_date_json, end_date_json, studios_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(anilist_id) DO UPDATE SET
          title_romaji=excluded.title_romaji, title_english=excluded.title_english,
          title_native=excluded.title_native, cover_large=excluded.cover_large,
          cover_medium=excluded.cover_medium, banner_image=excluded.banner_image,
          description=excluded.description, episodes=excluded.episodes,
          average_score=excluded.average_score, season_year=excluded.season_year,
          format=excluded.format, anilist_status=excluded.anilist_status,
          genres_json=excluded.genres_json, start_date_json=excluded.start_date_json,
          end_date_json=excluded.end_date_json, studios_json=excluded.studios_json,
          updated_at=excluded.updated_at`,
        id, backupText(payload, "title_romaji"), backupNullable(payload, "title_english"),
        backupNullable(payload, "title_native"), backupText(payload, "cover_large"),
        backupText(payload, "cover_medium"), backupNullable(payload, "banner_image"),
        backupNullable(payload, "description"), backupNullable(payload, "episodes"),
        backupNullable(payload, "average_score"), backupNullable(payload, "season_year"),
        backupNullable(payload, "format"), backupNullable(payload, "anilist_status"),
        backupText(payload, "genres_json"), backupText(payload, "start_date_json"),
        backupText(payload, "end_date_json"), backupText(payload, "studios_json"),
        backupNullable(payload, "updated_at") ?? new Date().toISOString(),
      );
      progress();
    }

    for (const { payload } of franchiseRows) {
      const oldId = backupNumber(payload, "id");
      const rootId = backupNumber(payload, "root_anilist_id");
      const existing = await db.getFirstAsync<{ id: number }>(
        "SELECT id FROM franchises WHERE root_anilist_id = ?", rootId,
      );
      if (existing) {
        franchiseIdMap.set(oldId, existing.id);
        await db.runAsync(
          "UPDATE franchises SET title = ?, cover_image = ?, last_checked_at = COALESCE(?, last_checked_at) WHERE id = ?",
          backupText(payload, "title"),
          backupNullable(payload, "cover_image"),
          backupNullable(payload, "last_checked_at"),
          existing.id,
        );
      } else {
        const idConflict = await db.getFirstAsync<{ id: number }>("SELECT id FROM franchises WHERE id = ?", oldId);
        const useOriginalId = !idConflict;
        const result = await db.runAsync(
          useOriginalId
            ? "INSERT INTO franchises (id, root_anilist_id, title, cover_image, created_at, last_checked_at) VALUES (?, ?, ?, ?, ?, ?)"
            : "INSERT INTO franchises (root_anilist_id, title, cover_image, created_at, last_checked_at) VALUES (?, ?, ?, ?, ?)",
          ...(useOriginalId
            ? [oldId, rootId, backupText(payload, "title"), backupNullable(payload, "cover_image"), backupNullable(payload, "created_at"), backupNullable(payload, "last_checked_at")]
            : [rootId, backupText(payload, "title"), backupNullable(payload, "cover_image"), backupNullable(payload, "created_at"), backupNullable(payload, "last_checked_at")]),
        );
        franchiseIdMap.set(oldId, useOriginalId ? oldId : result.lastInsertRowId);
        importedFranchises += 1;
      }
      progress();
    }

    for (const { payload } of entryRows) {
      const oldFranchiseId = backupNumber(payload, "franchise_id");
      const franchiseId = franchiseIdMap.get(oldFranchiseId);
      const animeId = backupNumber(payload, "anilist_id");
      if (!franchiseId) throw new Error(`Franchise mit Backup-ID ${oldFranchiseId} fehlt.`);
      await db.runAsync(
        `INSERT INTO franchise_entries (franchise_id, anilist_id, relation_type, position)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(franchise_id, anilist_id) DO UPDATE SET
           relation_type=excluded.relation_type, position=excluded.position`,
        franchiseId, animeId, backupText(payload, "relation_type"),
        backupNumber(payload, "position"),
      );
      importedEntries += 1;
      progress();
    }
  });

  return {
    media: importedMedia,
    mediaParts: importedParts,
    franchises: importedFranchises,
    franchiseEntries: importedEntries,
    cancelled: false,
  };
}

/**
 * Importiert vollständige MediTrack-Backups lokal in SQLite. Ältere CSV-Exporte
 * mit ausschließlich persönlichen Medien werden weiterhin unterstützt.
 */
export async function importDatabaseFromCsv(
  onProgress?: (progress: ImportProgress) => void,
): Promise<{
  media: number;
  mediaParts: number;
  franchises: number;
  franchiseEntries: number;
  cancelled: boolean;
}> {
  const emptyResult = {
    media: 0,
    mediaParts: 0,
    franchises: 0,
    franchiseEntries: 0,
    cancelled: true,
  };

  const result = await DocumentPicker.getDocumentAsync({
    type: ["text/csv", "text/comma-separated-values", "text/plain"],
    copyToCacheDirectory: Platform.OS !== "android",
    multiple: false,
  });

  if (result.canceled || !result.assets?.length) {
    return emptyResult;
  }

  const asset = result.assets[0];
  let csv: string;

  if (Platform.OS === "web") {
    if (!asset.file) {
      throw new Error("Die ausgewählte Datei konnte nicht gelesen werden.");
    }

    csv = await asset.file.text();
  } else if (Platform.OS === "android") {
    csv = await DirectFileReader.readFile(asset.uri);
  } else {
    csv = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
  }

  csv = csv.replace(/^\uFEFF/, "");

  const parsedRows = parseCsv(csv);

  if (parsedRows.length < 2) {
    throw new Error("Die CSV-Datei enthält keine Datensätze.");
  }

  const headers = parsedRows[0].map((header) => header.trim());

  if (headers.length === 2 && headers[0] === "record_type" && headers[1] === "payload_json") {
    const backupRows: CsvRecord[] = parsedRows.slice(1).map((row) => ({
      record_type: row[0] ?? "",
      payload_json: row[1] ?? "",
    }));
    return importFullBackup(backupRows, onProgress);
  }

  if (
    headers.length !== LEGACY_CSV_HEADERS.length ||
    !LEGACY_CSV_HEADERS.every((header, index) => headers[index] === header)
  ) {
    throw new Error("Die CSV-Datei besitzt ein ungültiges Format.");
  }

  const records: CsvRecord[] = parsedRows.slice(1).map((row) => {
    const record: CsvRecord = {};

    LEGACY_CSV_HEADERS.forEach((header, index) => {
      record[header] = row[index] ?? "";
    });

    return record;
  });

  records.forEach(validateRecord);

  const mediaRecords = records.filter(
    (record) => record.record_type === "media",
  );

  const partRecords = records.filter(
    (record) => record.record_type === "media_part",
  );

  const db = await getDatabase();

  let importedMedia = 0;
  let importedParts = 0;
  let processedRecords = 0;
  const totalRecords = mediaRecords.length + partRecords.length;

  const reportProgress = () => {
    processedRecords += 1;
    onProgress?.({ current: processedRecords, total: totalRecords });
  };

  onProgress?.({ current: 0, total: totalRecords });

  const mediaIdMap = new Map<string, number>();

  await db.withTransactionAsync(async () => {
    // Zuerst Hauptmedien importieren.
    for (const record of mediaRecords) {
      const externalId = requiredNumber(record.external_id, "external_id");

      const existing = await db.getFirstAsync<{ id: number }>(
        `SELECT id FROM media
         WHERE source = ? AND external_id = ?`,
        [record.source, externalId],
      );

      if (existing) {
        mediaIdMap.set(record.id, existing.id);
        reportProgress();
        continue;
      }

      const insertResult = await db.runAsync(
        `INSERT INTO media (
          external_id,
          source,
          title,
          category,
          cover_image,
          format,
          season_year,
          status,
          progress,
          total_episodes,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          externalId,
          record.source,
          record.title,
          record.category,
          nullableText(record.cover_image),
          nullableText(record.format),
          nullableNumber(record.season_year),
          record.status,
          requiredNumber(record.progress, "progress"),
          nullableNumber(record.total_episodes),
          nullableText(record.created_at),
          nullableText(record.updated_at),
        ],
      );

      mediaIdMap.set(record.id, insertResult.lastInsertRowId);
      importedMedia++;
      reportProgress();
    }

    // Danach zugehörige Teile importieren.
    for (const record of partRecords) {
      const localMediaId = mediaIdMap.get(record.media_id);

      if (!localMediaId) {
        throw new Error(
          `Das zugehörige Hauptmedium (CSV-ID ${record.media_id}) wurde nicht gefunden.`,
        );
      }

      const externalId = requiredNumber(record.external_id, "external_id");

      const existing = await db.getFirstAsync<{ id: number }>(
        `SELECT id FROM media_parts
         WHERE source = ? AND external_id = ?`,
        [record.source, externalId],
      );

      if (existing) {
        reportProgress();
        continue;
      }

      await db.runAsync(
        `INSERT INTO media_parts (
          media_id,
          external_id,
          source,
          title,
          format,
          part_type,
          season_year,
          cover_image,
          status,
          progress,
          total_episodes,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          localMediaId,
          externalId,
          record.source,
          record.title,
          nullableText(record.format),
          record.part_type,
          nullableNumber(record.season_year),
          nullableText(record.cover_image),
          record.status,
          requiredNumber(record.progress, "progress"),
          nullableNumber(record.total_episodes),
          nullableText(record.created_at),
          nullableText(record.updated_at),
        ],
      );

      importedParts++;
      reportProgress();
    }
  });

  return {
    media: importedMedia,
    mediaParts: importedParts,
    franchises: 0,
    franchiseEntries: 0,
    cancelled: false,
  };
}
