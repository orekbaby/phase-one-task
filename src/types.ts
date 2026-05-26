// ─── Domain types ────────────────────────────────────────────────────────────

/**
 * A valid, fully-typed task.
 * id must be a number (not a string like "10"), title a string, completed a boolean.
 * These three constraints are what the validator enforces.
 */
export interface Task {
  id: number;
  title: string;
  completed: boolean;
}

// ─── Per-file processing result ───────────────────────────────────────────────

/**
 * What we learn after attempting to process one JSON file.
 *
 * status meanings:
 *   "success" — file was readable, valid JSON, and contained at least one item
 *   "empty"   — file was readable, valid JSON, but the array was []
 *   "error"   — file could not be read OR its JSON was malformed
 */
export interface FileResult {
  file: string;
  status: "success" | "empty" | "error";
  validTasks: Task[];
  invalidCount: number;    // items that failed shape validation inside this file
  error?: string;          // only set when status === "error"
}

// ─── Final output written to output/summary.json ─────────────────────────────

export interface Summary {
  processedAt: string;           // ISO 8601 timestamp
  tasksDirectory: string;        // resolved absolute path used
  totalFilesFound: number;
  filesSuccessfullyRead: number; // status === "success" (non-empty, valid JSON)
  filesWithErrors: number;       // status === "error"
  emptyFiles: number;            // status === "empty"
  totalItemsEncountered: number; // all items across all arrays (valid + invalid)
  validTasksCount: number;
  invalidTasksCount: number;
  completedTasksCount: number;
  pendingTasksCount: number;
  duplicateIdsDetected: number[];
  fileResults: FileResult[];
  tasks: Task[];                 // all valid tasks combined, in file-read order
}
