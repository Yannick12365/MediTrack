import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import DirectFileReader from "../../modules/direct-file-reader/src/DirectFileReaderModule";
import { getDatabase } from "./database";
import { addAnimeIdsToFranchiseQueue } from "./franchiseImportQueueRepository";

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

  // Browser-Export
  if (Platform.OS === "web") {
    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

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

  // Android: Speicherort über SAF auswählen
  if (Platform.OS === "android") {
    return saveCsvOnAndroid(csv);
  }

  // iOS: Datei über das Teilen-Menü exportieren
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

  throw new Error(
    "Teilen von Dateien wird auf diesem Gerät nicht unterstützt.",
  );
}

/**
 * Importiert Medien und Medienteile aus einer CSV-Datei.
 * Franchise-IDs werden anschließend dauerhaft in die SQLite-Warteschlange
 * geschrieben. Die eigentliche Verarbeitung übernimmt der Hintergrunddienst.
 */
export async function importDatabaseFromCsv(
  onProgress?: (progress: ImportProgress) => void,
): Promise<{
  media: number;
  mediaParts: number;
  franchisesQueued: number;
  franchiseBatchId: string;
}> {
  const emptyResult = {
    media: 0,
    mediaParts: 0,
    franchisesQueued: 0,
    franchiseBatchId: "",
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

  if (
    headers.length !== CSV_HEADERS.length ||
    !CSV_HEADERS.every((header, index) => headers[index] === header)
  ) {
    throw new Error("Die CSV-Datei besitzt ein ungültiges Format.");
  }

  const records: CsvRecord[] = parsedRows.slice(1).map((row) => {
    const record: CsvRecord = {};

    CSV_HEADERS.forEach((header, index) => {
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
    }
  });

  // Eindeutige AniList-IDs aus der CSV-Datei sammeln.
  const anilistIds = [
    ...new Set(
      partRecords
        .filter((record) => record.source === "anilist")
        .map((record) => requiredNumber(record.external_id, "external_id")),
    ),
  ];

  // Franchise-Importe dauerhaft in SQLite vormerken.
  const franchiseBatch = await addAnimeIdsToFranchiseQueue(anilistIds);

  onProgress?.({
    current: 0,
    total: anilistIds.length,
  });

  return {
    media: importedMedia,
    mediaParts: importedParts,
    franchisesQueued: franchiseBatch.total,
    franchiseBatchId: franchiseBatch.batchId,
  };
}
