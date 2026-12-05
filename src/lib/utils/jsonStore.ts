import fs from "fs/promises";
import path from "path";

if (typeof window !== "undefined") {
  throw new Error("jsonStore must only be imported and executed on the server.");
}

const DATA_DIR = path.join(process.cwd(), "data");

// In-process per-file lock queue to serialize mutations and prevent lost writes.
const fileLocks = new Map<string, Promise<unknown>>();

function getFilePath(fileName: string): string {
  const safeName = path.basename(fileName);
  return path.join(DATA_DIR, safeName);
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function withFileLock<T>(fileName: string, fn: () => Promise<T>): Promise<T> {
  const previous = fileLocks.get(fileName) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  const chained = previous.then(() => current);
  fileLocks.set(fileName, chained);

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (fileLocks.get(fileName) === chained) {
      fileLocks.delete(fileName);
    }
  }
}

/**
 * Safely reads a JSON array file from the local data directory.
 * Returns an empty array if the file does not exist or is empty.
 */
export async function readJsonFile<T>(fileName: string): Promise<T[]> {
  await ensureDataDir();
  const filePath = getFilePath(fileName);

  try {
    const raw = await fs.readFile(filePath, "utf8");
    const trimmed = raw.trim();
    if (!trimmed) {
      return [];
    }
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new Error(`Expected JSON array in ${fileName}`);
    }
    return parsed as T[];
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

/**
 * Atomically writes data to a JSON file using a temporary file + rename.
 */
async function writeJsonFileUnsafe<T>(fileName: string, data: T[]): Promise<void> {
  await ensureDataDir();
  const filePath = getFilePath(fileName);
  const tmpPath = path.join(
    DATA_DIR,
    `.${path.basename(fileName)}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
  );

  const payload = JSON.stringify(data, null, 2) + "\n";
  await fs.writeFile(tmpPath, payload, "utf8");

  // Retry rename briefly in case of transient Windows file-lock (EPERM/EBUSY)
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await fs.rename(tmpPath, filePath);
      return;
    } catch (err: unknown) {
      lastError = err;
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code !== "EPERM" && code !== "EBUSY") {
        break;
      }
      await new Promise((r) => setTimeout(r, 20 * (attempt + 1)));
    }
  }

  try {
    await fs.unlink(tmpPath);
  } catch {
    // ignore cleanup failure
  }
  throw lastError;
}

/**
 * Writes an entire array atomically under the file lock.
 */
export async function writeJsonFile<T>(fileName: string, data: T[]): Promise<void> {
  return withFileLock(fileName, () => writeJsonFileUnsafe(fileName, data));
}

/**
 * Performs an atomic read-modify-write cycle on a JSON collection under lock.
 */
export async function mutateJsonFile<T, R = T[]>(
  fileName: string,
  mutator: (records: T[]) => { nextRecords: T[]; result: R } | Promise<{ nextRecords: T[]; result: R }>
): Promise<R> {
  return withFileLock(fileName, async () => {
    const records = await readJsonFile<T>(fileName);
    const { nextRecords, result } = await mutator(records);
    await writeJsonFileUnsafe(fileName, nextRecords);
    return result;
  });
}
