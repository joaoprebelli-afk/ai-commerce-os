import fs from "node:fs/promises";
import path from "node:path";
import Papa from "papaparse";

export type CsvRecord = Record<string, string>;

export class CsvRepository {
  constructor(
    private readonly repoRoot: string,
    private readonly relativePath: string
  ) {}

  async headers(): Promise<string[]> {
    const content = await this.readRaw();
    const firstLine = content.split(/\r?\n/, 1)[0] ?? "";
    return firstLine.split(",").filter(Boolean);
  }

  async all(): Promise<CsvRecord[]> {
    const content = await this.readRaw();
    const parsed = Papa.parse<CsvRecord>(content, {
      header: true,
      skipEmptyLines: true
    });

    if (parsed.errors.length > 0) {
      throw new Error(`CSV parse failed for ${this.relativePath}: ${parsed.errors[0].message}`);
    }

    return parsed.data.map((row) => this.normalizeRow(row));
  }

  async replaceAll(rows: CsvRecord[]): Promise<void> {
    const fields = await this.headers();
    const csv = Papa.unparse(rows, { columns: fields, newline: "\r\n" });
    await fs.writeFile(this.absolutePath(), `${csv}\r\n`, "utf8");
  }

  async append(row: CsvRecord): Promise<void> {
    const rows = await this.all();
    rows.push(row);
    await this.replaceAll(rows);
  }

  private async readRaw(): Promise<string> {
    return fs.readFile(this.absolutePath(), "utf8");
  }

  private absolutePath(): string {
    return path.join(this.repoRoot, this.relativePath);
  }

  private normalizeRow(row: CsvRecord): CsvRecord {
    return Object.fromEntries(
      Object.entries(row).map(([key, value]) => [key, value == null ? "" : String(value)])
    );
  }
}
