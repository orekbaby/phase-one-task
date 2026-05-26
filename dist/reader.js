"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.readTaskFile = readTaskFile;
exports.readAllTaskFiles = readAllTaskFiles;
const promises_1 = require("fs/promises");
const path_1 = __importDefault(require("path"));
const validator_1 = require("./validator");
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
async function readTaskFile(filePath) {
    const fileName = path_1.default.basename(filePath);
    // ── Step 1: Read the raw file contents ──────────────────────────────────────
    let rawContent;
    try {
        rawContent = await (0, promises_1.readFile)(filePath, "utf8");
    }
    catch (err) {
        return {
            file: fileName,
            status: "error",
            validTasks: [],
            invalidCount: 0,
            error: `Could not read file: ${err.message}`,
        };
    }
    // ── Step 2: Parse JSON ────────────────────────────────────────────────────
    // tasks-malformed.json has a trailing comma before ] which is invalid JSON.
    // JSON.parse throws a SyntaxError — we catch it here.
    let parsed;
    try {
        parsed = JSON.parse(rawContent);
    }
    catch (err) {
        return {
            file: fileName,
            status: "error",
            validTasks: [],
            invalidCount: 0,
            error: `Malformed JSON — ${err.message}`,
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
    const validTasks = [];
    let invalidCount = 0;
    for (const item of parsed) {
        if ((0, validator_1.isValidTask)(item)) {
            validTasks.push(item);
        }
        else {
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
async function readAllTaskFiles(tasksDir) {
    let entries;
    try {
        entries = await (0, promises_1.readdir)(tasksDir);
    }
    catch (err) {
        throw new Error(`Cannot read tasks directory "${tasksDir}": ${err.message}`);
    }
    const jsonFiles = entries.filter((f) => f.endsWith(".json"));
    if (jsonFiles.length === 0) {
        throw new Error(`No JSON files found in "${tasksDir}"`);
    }
    const filePaths = jsonFiles.map((f) => path_1.default.join(tasksDir, f));
    // Promise.all — all file reads start at the same time.
    // Individual failures are handled inside readTaskFile (returns FileResult with status:"error")
    // so Promise.all itself will not reject here.
    const results = await Promise.all(filePaths.map((fp) => readTaskFile(fp)));
    return results;
}
