"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectDuplicateIds = detectDuplicateIds;
exports.generateSummary = generateSummary;
/**
 * Finds IDs that appear more than once across the combined task list.
 *
 * tasks-duplicate-ids.json contains id:1, which also exists in tasks-1.json.
 * This function detects that cross-file collision.
 *
 * Why a Set instead of nested loops?
 * A Set gives us O(1) lookups. Nested loops would be O(n²).
 * For this task size it makes no practical difference, but the habit matters.
 *
 * Returns a sorted array so the output is deterministic and easy to read.
 */
function detectDuplicateIds(tasks) {
    const seen = new Set();
    const duplicates = new Set();
    for (const task of tasks) {
        if (seen.has(task.id)) {
            duplicates.add(task.id);
        }
        else {
            seen.add(task.id);
        }
    }
    return Array.from(duplicates).sort((a, b) => a - b);
}
/**
 * Builds the final Summary from all FileResults.
 *
 * This function is pure — it reads inputs and returns a value.
 * No file I/O, no console output, no side effects.
 * Keeping it pure makes it easy to test in isolation.
 *
 * flatMap vs map + flat:
 * Array.flatMap(r => r.validTasks) is a single-pass operation that maps each
 * result to its task array and flattens one level — cleaner than chaining
 * .map(...).flat().
 *
 * totalItemsEncountered = valid + invalid across all files.
 * This gives reviewers an honest count of everything the processor saw,
 * not just what passed validation.
 */
function generateSummary(fileResults, tasksDir) {
    const allValidTasks = fileResults.flatMap((r) => r.validTasks);
    const totalInvalid = fileResults.reduce((sum, r) => sum + r.invalidCount, 0);
    const duplicateIds = detectDuplicateIds(allValidTasks);
    return {
        processedAt: new Date().toISOString(),
        tasksDirectory: tasksDir,
        totalFilesFound: fileResults.length,
        filesSuccessfullyRead: fileResults.filter((r) => r.status === "success").length,
        filesWithErrors: fileResults.filter((r) => r.status === "error").length,
        emptyFiles: fileResults.filter((r) => r.status === "empty").length,
        totalItemsEncountered: allValidTasks.length + totalInvalid,
        validTasksCount: allValidTasks.length,
        invalidTasksCount: totalInvalid,
        completedTasksCount: allValidTasks.filter((t) => t.completed).length,
        pendingTasksCount: allValidTasks.filter((t) => !t.completed).length,
        duplicateIdsDetected: duplicateIds,
        fileResults,
        tasks: allValidTasks,
    };
}
