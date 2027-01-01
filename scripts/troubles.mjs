/** Writes down everything that goes wrong on a page: errors, messages in the console, and missing files. A browser test fails on one, a measurement counts it. */
export function noteTroubles(page, troubles) {
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") troubles.push(`The console says: ${m.text()}`);
  });
  page.on("pageerror", (e) => troubles.push(`Uncaught error: ${e.message}`));
  page.on("response", (r) => {
    if (r.status() >= 400) troubles.push(`Missing file (${r.status()}): ${r.url()}`);
  });
}
