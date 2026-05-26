"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.writeSummary = writeSummary;
const promises_1 = require("fs/promises");
const path_1 = __importDefault(require("path"));
/**
 * Writes the summary to output/summary.json.
 *
 * Why mkdir with { recursive: true }?
 * If the output/ directory does not exist yet, writeFile would throw ENOENT.
 * mkdir with recursive:true creates the directory (and any missing parents) if
 * needed, and silently succeeds if it already exists. This makes the writer
 * self-contained — callers do not need to pre-create the directory.
 *
 * Why JSON.stringify(summary, null, 2)?
 * The second argument (null) means no replacer — include all properties.
 * The third argument (2) means 2-space indentation — human-readable output.
 * A minified single-line JSON would be technically correct but harder to review.
 */
async function writeSummary(summary, outputDir) {
    await (0, promises_1.mkdir)(outputDir, { recursive: true });
    const outputPath = path_1.default.join(outputDir, "summary.json");
    const content = JSON.stringify(summary, null, 2);
    await (0, promises_1.writeFile)(outputPath, content, "utf8");
    return outputPath;
}
