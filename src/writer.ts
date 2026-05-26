import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { Summary } from "./types";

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
export async function writeSummary(
  summary: Summary,
  outputDir: string
): Promise<string> {
  await mkdir(outputDir, { recursive: true });

  const outputPath = path.join(outputDir, "summary.json");
  const content = JSON.stringify(summary, null, 2);

  await writeFile(outputPath, content, "utf8");

  return outputPath;
}
