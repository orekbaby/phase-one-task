"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidTask = isValidTask;
/**
 * Type guard for a single Task.
 *
 * Why each check exists:
 *
 *   typeof item !== "object"  — rejects null, numbers, strings, booleans
 *   item === null             — typeof null === "object" in JS, so this must be explicit
 *   Array.isArray(item)       — arrays pass the object check but are not tasks
 *
 *   typeof obj.id === "number"        — tasks-invalid-shape.json uses "10" (string); rejected
 *   typeof obj.title === "string"     — tasks-partial-valid.json uses 12345 (number); rejected
 *   typeof obj.completed === "boolean"— tasks-invalid-shape.json uses "yes" (string); rejected
 *
 * We deliberately do NOT use Number.isFinite or integer checks here.
 * The spec only says id:number. Adding extra constraints is scope creep.
 *
 * The `item is Task` return type tells TypeScript:
 * "if this function returns true, treat item as Task from that point forward."
 * This is a type guard — it narrows the type at the call site.
 */
function isValidTask(item) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
        return false;
    }
    // Cast to a loose record so we can inspect properties without TS errors.
    // We use Record<string, unknown> — not any — so each property read is still unknown.
    const obj = item;
    return (typeof obj.id === "number" &&
        typeof obj.title === "string" &&
        typeof obj.completed === "boolean");
}
