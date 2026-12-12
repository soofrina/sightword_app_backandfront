import { parse } from "papaparse";

export type BulkCsvRow = { [column: string]: string };

export interface BulkCsvResult {
  rows: BulkCsvRow[];
  // Line number in the file for each row (the header is line 1)
  lines: number[];
  // Problems found, keyed by column so the popup can mark each check
  columnErrors: { [column: string]: string[] };
  // Problems that are not about one column (bad quotes, wrong number of cells)
  otherErrors: string[];
}

const LOWERCASE_COLUMNS = ["email", "role"];
const VALID_ROLES = ["teacher", "admin"];

/**
 * Parses a bulk import CSV.
 *
 * - Handles quoted values, so names like "Tan, Mary" stay in one cell
 * - Works with or without an empty line at the end of the file
 * - Skips blank lines, trims spaces, and lowercases email and role
 * - Reports missing columns, empty cells and unknown roles with their line number
 */
export const parseBulkImportCsv = (
  text: string,
  columns: string[],
): BulkCsvResult => {
  // Drop the byte order mark that Excel adds at the start of some files
  const cleaned = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const parsed = parse<BulkCsvRow>(cleaned, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  const columnErrors: { [column: string]: string[] } = {};
  columns.forEach((col) => (columnErrors[col] = []));
  const otherErrors: string[] = [];

  const headers = parsed.meta.fields ?? [];
  const missingColumns = columns.filter((col) => !headers.includes(col));
  missingColumns.forEach((col) => {
    columnErrors[col].push(`The file has no "${col}" column.`);
  });

  parsed.errors.forEach((error) => {
    const line = error.row !== undefined ? ` on line ${error.row + 2}` : "";
    otherErrors.push(`${error.message}${line}.`);
  });

  const rows: BulkCsvRow[] = [];
  const lines: number[] = [];

  parsed.data.forEach((raw, index) => {
    const line = index + 2;
    const row: BulkCsvRow = {};

    columns.forEach((col) => {
      let value = (raw[col] ?? "").toString().trim();
      if (LOWERCASE_COLUMNS.includes(col)) value = value.toLowerCase();
      row[col] = value;

      if (missingColumns.includes(col)) return;
      if (value === "") {
        columnErrors[col].push(`Line ${line}: ${col} is empty.`);
      } else if (col === "role" && !VALID_ROLES.includes(value)) {
        columnErrors[col].push(
          `Line ${line}: role must be teacher or admin, not "${value}".`,
        );
      }
    });

    rows.push(row);
    lines.push(line);
  });

  if (rows.length === 0 && missingColumns.length === 0) {
    otherErrors.push("The file has no rows under the header.");
  }

  return { rows, lines, columnErrors, otherErrors };
};

export const hasBulkCsvErrors = (result: BulkCsvResult): boolean =>
  result.otherErrors.length > 0 ||
  Object.values(result.columnErrors).some((errors) => errors.length > 0);

export const allBulkCsvErrors = (result: BulkCsvResult): string[] => [
  ...result.otherErrors,
  ...Object.values(result.columnErrors).flat(),
];

/**
 * Turns an error from the server into plain messages.
 * The server returns either a list of { index, message } for the rows it
 * rejected, or { message } for anything else.
 */
export const describeUploadError = (
  error: unknown,
  lines: number[],
): string[] => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = (error as any)?.response;
  const data = response?.data;

  if (Array.isArray(data) && data.length > 0) {
    return data.map((item) => {
      if (item && typeof item === "object" && "message" in item) {
        const index = typeof item.index === "number" ? item.index : undefined;
        const line =
          index !== undefined && lines[index] !== undefined
            ? `Line ${lines[index]}: `
            : "";
        return `${line}${String(item.message)}`;
      }
      return String(item);
    });
  }

  if (data && typeof data === "object" && "message" in data) {
    const message = data.message;
    if (Array.isArray(message)) return message.map(String);
    return [String(message)];
  }

  if (response?.status) {
    return [`The server refused the upload (error ${response.status}).`];
  }

  return ["The upload failed. Check your connection and try again."];
};
