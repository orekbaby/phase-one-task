"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const path_1 = __importDefault(require("path"));
const reader_1 = require("./reader");
const processor_1 = require("./processor");
const writer_1 = require("./writer");
/**
 * Resolves the tasks directory from the environment variable TASKS_DIR.
 * Falls back to ./tasks if not set.
 * path.resolve turns a relative path into an absolute one — no ambiguity
 * about what directory Node.js was launched from.
 */
const TASKS_DIR = path_1.default.resolve(process.env.TASKS_DIR ?? "./tasks");
const OUTPUT_DIR = path_1.default.resolve(process.env.OUTPUT_DIR ?? "./output");
/**
 * The main pipeline. Four steps — each clearly separated:
 *
 *   1. Read all JSON files from TASKS_DIR in parallel
 *   2. Log per-file status to the console for immediate feedback
 *   3. Generate the summary report from all results
 *   4. Write summary.json to OUTPUT_DIR
 *
 * Why is this an async function rather than top-level await?
 * The project uses CommonJS (the default for Node.js without "type":"module").
 * Top-level await is only available in ES Modules.
 * Wrapping in an async function and calling it immediately is the correct
 * pattern for CommonJS entry points.
 *
 * The outer try/catch handles only fatal errors — situations where the pipeline
 * cannot continue at all (e.g. tasks directory does not exist).
 * Per-file errors are handled inside reader.ts and never reach here.
 */
async function main() {
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("  Task Processor");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`  Tasks dir : ${TASKS_DIR}`);
    console.log(`  Output dir: ${OUTPUT_DIR}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    try {
        // ── Step 1: Read all files in parallel ──────────────────────────────────
        console.log("Reading files...\n");
        const fileResults = await (0, reader_1.readAllTaskFiles)(TASKS_DIR);
        // ── Step 2: Per-file console output ─────────────────────────────────────
        for (const result of fileResults) {
            if (result.status === "error") {
                console.log(`  ✖ [ERROR]   ${result.file}`);
                console.log(`             ${result.error}`);
            }
            else if (result.status === "empty") {
                console.log(`  ○ [EMPTY]   ${result.file}`);
            }
            else {
                const valid = result.validTasks.length;
                const invalid = result.invalidCount;
                console.log(`  ✔ [OK]      ${result.file} — ${valid} valid, ${invalid} invalid`);
            }
        }
        // ── Step 3: Generate summary ─────────────────────────────────────────────
        const summary = (0, processor_1.generateSummary)(fileResults, TASKS_DIR);
        // ── Step 4: Print summary to console ────────────────────────────────────
        console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log("  Summary");
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log(`  Files found          : ${summary.totalFilesFound}`);
        console.log(`  Successfully read    : ${summary.filesSuccessfullyRead}`);
        console.log(`  Files with errors    : ${summary.filesWithErrors}`);
        console.log(`  Empty files          : ${summary.emptyFiles}`);
        console.log(`  Total items seen     : ${summary.totalItemsEncountered}`);
        console.log(`  Valid tasks          : ${summary.validTasksCount}`);
        console.log(`  Invalid tasks        : ${summary.invalidTasksCount}`);
        console.log(`  Completed            : ${summary.completedTasksCount}`);
        console.log(`  Pending              : ${summary.pendingTasksCount}`);
        if (summary.duplicateIdsDetected.length > 0) {
            console.log(`  Duplicate IDs        : ${summary.duplicateIdsDetected.join(", ")}`);
        }
        else {
            console.log(`  Duplicate IDs        : none`);
        }
        // ── Step 5: Write output file ────────────────────────────────────────────
        const outputPath = await (0, writer_1.writeSummary)(summary, OUTPUT_DIR);
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log(`\n  Report saved → ${outputPath}\n`);
    }
    catch (err) {
        // Fatal errors only reach here — e.g. tasks directory does not exist.
        // Per-file errors are handled inside readTaskFile and never throw.
        console.error("\n  FATAL:", err.message);
        process.exit(1);
    }
}
main();
