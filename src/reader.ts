import { readdir, readFile } from "fs/promises";
import path from "path";
import { FileResult, Task } from "./types";
import { isValidTask } from "./validator";

/**
 * Reads and processes a single JSON file.
 *
 * This function NEVER throws. All failure modes — unreadable file, malformed
 * JSON, non-array content — are converted into a FileResult with status "error".
 * This is the key design decision that makes the whole processor resilient:
 * one broken file cannot crash the run.
 *
 * Why two separate try/catch blocks?
 * The first guards the filesystem read. The second guards JSON.parse.
 * Combining them would hide which operation failed, making logs less useful.
 */
export async function readTaskFile(filePath: string): Promise<FileResult> {
  const fileName = path.basename(filePath);

  // ── Step 1: Read the raw file contents ──────────────────────────────────────
  let rawContent: string;

  try {
    rawContent = await readFile(filePath, "utf8");
  } catch (err) {
    return {
      file: fileName,
      status: "error",
      validTasks: [],
      invalidCount: 0,
      error: `Could not read file: ${(err as Error).message}`,
    };
  }

  // ── Step 2: Parse JSON ────────────────────────────────────────────────────
  // tasks-malformed.json has a trailing comma before ] which is invalid JSON.
  // JSON.parse throws a SyntaxError — we catch it here.
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawContent);
  } catch (err) {
    return {
      file: fileName,
      status: "error",
      validTasks: [],
      invalidCount: 0,
      error: `Malformed JSON — ${(err as Error).message}`,
    };
  }

  // ── Step 3: Confirm root shape is an array ────────────────────────────────
  // The spec says files contain arrays of tasks. A top-level object or primitive
  // is structurally wrong for this use case.
  if (!Array.isArray(parsed)) {
    return {
      file: fileName,
      status: "error",
      validTasks: [],
      invalidCount: 0,
      error: "File content is not a JSON array",
    };
  }

  // ── Step 4: Handle empty arrays ────────────────────────────────────────────
  // tasks-empty.json is [] — not an error, just nothing to process.
  // We keep it distinct so the summary can report it separately.
  if (parsed.length === 0) {
    return {
      file: fileName,
      status: "empty",
      validTasks: [],
      invalidCount: 0,
    };
  }

  // ── Step 5: Validate each item individually ───────────────────────────────
  // Valid items become Task objects. Invalid items increment the counter.
  // This lets tasks-partial-valid.json and tasks-weird-values.json contribute
  // their good tasks while bad items are counted and discarded.
  const validTasks: Task[] = [];
  let invalidCount = 0;

  for (const item of parsed) {
    if (isValidTask(item)) {
      validTasks.push(item);
    } else {
      invalidCount++;
    }
  }

  return {
    file: fileName,
    status: "success",
    validTasks,
    invalidCount,
  };
}

/**
 * Reads all .json files from the given directory in parallel using Promise.all.
 *
 * Why Promise.all and not a sequential loop?
 * Each file read is independent — no file needs another's result before it can
 * start. Promise.all fires all reads simultaneously and waits for the slowest
 * one. With 10 files this is roughly 10x faster than sequential awaiting.
 *
 * This function DOES throw if the directory itself cannot be read or is empty —
 * that is a fatal, unrecoverable situation for the whole processor.
 */
export async function readAllTaskFiles(tasksDir: string): Promise<FileResult[]> {
  let entries: string[];

  try {
    entries = await readdir(tasksDir);
  } catch (err) {
    throw new Error(
      `Cannot read tasks directory "${tasksDir}": ${(err as Error).message}`
    );
  }

  const jsonFiles = entries.filter((f) => f.endsWith(".json"));

  if (jsonFiles.length === 0) {
    throw new Error(`No JSON files found in "${tasksDir}"`);
  }

  const filePaths = jsonFiles.map((f) => path.join(tasksDir, f));

  // Promise.all — all file reads start at the same time.
  // Individual failures are handled inside readTaskFile (returns FileResult with status:"error")
  // so Promise.all itself will not reject here.
  const results = await Promise.all(filePaths.map((fp) => readTaskFile(fp)));

  return results;
}
