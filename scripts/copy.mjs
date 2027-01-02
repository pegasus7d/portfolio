/** Copies of the project in the temporary folder, for scripts that change something or build it a second time. Your own files are never touched. */
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** An empty folder that goes away by itself when the script ends */
export function shortFolder(name) {
  const folder = mkdtempSync(path.join(tmpdir(), `portfolio-${name}-`));
  process.on("exit", () => rmSync(folder, { recursive: true, force: true }));
  return folder;
}
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(1));

/** All of the project, or only some names in it, without its history and its last build */
export function copyProject(folder, names = readdirSync(".")) {
  for (const name of names) {
    if ([".git", ".next"].includes(name)) continue;
    // On a Mac this takes no extra space: both folders share the files until one is changed
    if (process.platform === "darwin") spawnSync("cp", ["-Rc", name, folder]);
    else cpSync(name, path.join(folder, name), { recursive: true, verbatimSymlinks: true });
  }
}
