import { ensureAnimeFranchiseCached } from "@/features/anime/services/animeFranchiseCache";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { getDatabase } from "./database";

const EXPORT_FILE_NAME = "meditrack-export";

const CSV_HEADERS = [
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

/**
 * Deutsche Excel-Versionen speichern CSV oft mit Semikolon statt Komma.
 * Das Trennzeichen wird deshalb anhand der Kopfzeile erkannt.
 */
function detectDelimiter(csv: string): string {
  const firstLine = csv.split(/\r?\n/, 1)[0] ?? "";
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semicolons = (firstLine.match(/;/g) ?? []).length;

  return semicolons > commas ? ";" : ",";
}

/**
 * Ergänzt Datenbankfehler um den betroffenen Datensatz,
 * damit klar ist, welche Zeile den Import abgebrochen hat.
 */
async function withRowContext<T>(
  record: CsvRecord,
  action: () => Promise<T>,
): Promise<T> {
  try {
    return await action();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    throw new Error(
      `Fehler bei "${record.title}" (${record.record_type}, CSV-ID ${record.id}): ${message}`,
    );
  }
}

function parseCsv(csv: string, delimiter = ","): string[][] {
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
    } else if (char === delimiter && !insideQuotes) {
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
 * Teilen-Menü (iOS: enthält "In Dateien sichern").
 */
async function shareCsvFile(csv: string): Promise<void> {
  const fileUri = `${FileSystem.cacheDirectory}${EXPORT_FILE_NAME}.csv`;

  await FileSystem.writeAsStringAsync(fileUri, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: "text/csv",
      dialogTitle: "MediTrack CSV-Export",
      UTI: "public.comma-separated-values-text",
    });
  } else {
    throw new Error(
      "Teilen von Dateien wird auf diesem Gerät nicht unterstützt.",
    );
  }
}

/**
 * Android: Der Nutzer wählt über das Storage Access Framework einen Ordner
 * (z. B. Downloads), die Datei wird dort direkt gespeichert.
 * Gibt false zurück, wenn der Nutzer abbricht.
 */
async function saveCsvOnAndroid(csv: string): Promise<boolean> {
  const permissions =
    await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

  if (!permissions.granted) {
    return false;
  }

  // Ohne Dateiendung übergeben: Android ergänzt ".csv" anhand des MIME-Types.
  const targetUri = await FileSystem.StorageAccessFramework.createFileAsync(
    permissions.directoryUri,
    EXPORT_FILE_NAME,
    "text/csv",
  );

  await FileSystem.writeAsStringAsync(targetUri, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return true;
}

export async function exportDatabaseToCsv(): Promise<void> {
  const db = await getDatabase();

  const media = await db.getAllAsync<any>(
    "SELECT * FROM media ORDER BY id ASC",
  );

  const mediaParts = await db.getAllAsync<any>(
    "SELECT * FROM media_parts ORDER BY id ASC",
  );

  const rows: string[] = [CSV_HEADERS.join(",")];

  for (const item of media) {
    rows.push(
      createCsvRow([
        "media",
        item.id,
        "",
        item.external_id,
        item.source,
        item.title,
        item.category,
        item.cover_image,
        item.format,
        "",
        item.season_year,
        item.status,
        item.progress,
        item.total_episodes,
        item.created_at,
        item.updated_at,
      ]),
    );
  }

  for (const item of mediaParts) {
    rows.push(
      createCsvRow([
        "media_part",
        item.id,
        item.media_id,
        item.external_id,
        item.source,
        item.title,
        "",
        item.cover_image,
        item.format,
        item.part_type,
        item.season_year,
        item.status,
        item.progress,
        item.total_episodes,
        item.created_at,
        item.updated_at,
      ]),
    );
  }

  const csv = "\uFEFF" + rows.join("\n");

  if (Platform.OS === "web") {
    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${EXPORT_FILE_NAME}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    return;
  }

  if (Platform.OS === "android") {
    try {
      await saveCsvOnAndroid(csv);
      return;
    } catch (error) {
      // Falls SAF fehlschlägt (z. B. auf manchen Geräten/ROMs),
      // auf das Teilen-Menü ausweichen.
      console.warn(
        "Speichern über das Storage Access Framework fehlgeschlagen, " +
          "weiche auf das Teilen-Menü aus:",
        error,
      );
    }
  }

  await shareCsvFile(csv);
}

/**
 * Liest eine ausgewählte Datei (content:// oder file://) als Text.
 * Erst über expo-file-system, bei Fehlern über fetch.
 */
async function readNativeFileAsText(uri: string): Promise<string> {
  try {
    return await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
  } catch (primaryError) {
    try {
      const response = await fetch(uri);
      return await response.text();
    } catch {
      // Ursprünglichen Fehler weiterreichen, er ist aussagekräftiger.
      throw primaryError;
    }
  }
}

export async function importDatabaseFromCsv(
  onProgress?: (progress: ImportProgress) => void,
): Promise<{
  media: number;
  mediaParts: number;
  franchisesProcessed: number;
  franchisesFailed: number;
  franchisesSkipped: number;
}> {
  const emptyResult = {
    media: 0,
    mediaParts: 0,
    franchisesProcessed: 0,
    franchisesFailed: 0,
    franchisesSkipped: 0,
  };

  const result = await DocumentPicker.getDocumentAsync({
    // Android meldet CSV-Dateien je nach Gerät mit unterschiedlichen MIME-Types
    // (z. B. application/vnd.ms-excel oder application/octet-stream).
    // Die Datei wird danach ohnehin streng validiert.
    type: "*/*",
    // Die Cache-Kopie ist unter Android teilweise nicht lesbar
    // ("Location ... isn't readable"). Daher direkt von der Original-URI lesen.
    copyToCacheDirectory: false,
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
  } else {
    csv = await readNativeFileAsText(asset.uri);
  }

  csv = csv.replace(/^\uFEFF/, "");

  const delimiter = detectDelimiter(csv);
  const parsedRows = parseCsv(csv, delimiter);

  if (parsedRows.length < 2) {
    throw new Error("Die CSV-Datei enthält keine Datensätze.");
  }

  const headers = parsedRows[0].map((header) => header.trim());

  const missingHeaders = CSV_HEADERS.filter(
    (header) => !headers.includes(header),
  );

  if (missingHeaders.length > 0) {
    throw new Error(
      `Die CSV-Datei besitzt ein ungültiges Format. Fehlende Spalten: ${missingHeaders.join(", ")}.`,
    );
  }

  const columnIndex = new Map<string, number>(
    headers.map((header, index) => [header, index] as [string, number]),
  );

  const records: CsvRecord[] = parsedRows.slice(1).map((row) => {
    const record: CsvRecord = {};

    CSV_HEADERS.forEach((header) => {
      record[header] = row[columnIndex.get(header)!] ?? "";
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
        continue;
      }

      const insertResult = await withRowContext(record, () =>
        db.runAsync(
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
        ),
      );

      mediaIdMap.set(record.id, insertResult.lastInsertRowId);
      importedMedia++;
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

      if (existing) continue;

      await withRowContext(record, () =>
        db.runAsync(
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
        ),
      );

      importedParts++;
    }
  });

  // Nur eindeutige AniList-IDs aus der CSV-Datei berücksichtigen.
  // Der Cache überspringt Franchises, die bereits vollständig gespeichert sind.
  const anilistIds = [
    ...new Set(
      partRecords
        .filter((record) => record.source === "anilist")
        .map((record) => requiredNumber(record.external_id, "external_id")),
    ),
  ];

  let franchisesProcessed = 0;
  let franchisesFailed = 0;
  let franchisesSkipped = 0;

  onProgress?.({
    current: 0,
    total: anilistIds.length,
  });

  // Wichtig: Keine parallelen Requests starten.
  // Bei einem Fehler abbrechen, damit die AniList-API nicht weiter belastet wird.
  for (let index = 0; index < anilistIds.length; index++) {
    const animeId = anilistIds[index];

    try {
      await ensureAnimeFranchiseCached(animeId);
      franchisesProcessed++;

      onProgress?.({
        current: index + 1,
        total: anilistIds.length,
      });
    } catch (error) {
      franchisesFailed++;
      franchisesSkipped = anilistIds.length - index - 1;

      console.warn(
        `Franchise für AniList-ID ${animeId} konnte nicht geladen werden. ` +
          "Weitere Franchise-Abfragen werden abgebrochen:",
        error,
      );

      break;
    }
  }

  return {
    media: importedMedia,
    mediaParts: importedParts,
    franchisesProcessed,
    franchisesFailed,
    franchisesSkipped,
  };
}
