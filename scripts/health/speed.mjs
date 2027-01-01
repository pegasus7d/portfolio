/**
 * Opens the home page of the last build like a visitor with a slow phone, three times, and keeps the middle one:
 * how long until the biggest thing on the first screen is there, and how much was sent. No window opens.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { chromium, devices } from "@playwright/test";
import { freePort } from "./port.mjs";
import { home } from "./read.mjs";
import { save } from "./saved.mjs";

const port = await freePort(),
  url = `http://localhost:${port}/`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
  stdio: "ignore",
});
let browser;
try {
  for (
    let tries = 0;
    !(await fetch(url).then(
      (r) => r.ok,
      () => false,
    ));
    tries++
  ) {
    if (tries > 100) throw new Error("The built site did not start. Run `bun run build` first.");
    await new Promise((done) => setTimeout(done, 100));
  }
  browser = await chromium.launch({ headless: true });
  const visits = [];
  for (let visit = 0; visit < 3; visit++) {
    const page = await (await browser.newContext(devices["Pixel 7"])).newPage(),
      phone = await page.context().newCDPSession(page);
    let bytes = 0;
    phone.on("Network.loadingFinished", (file) => {
      bytes += file.encodedDataLength;
    });
    await phone.send("Network.enable");
    // The slow phone that Lighthouse uses too
    await phone.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: 1.6e6 / 8,
      uploadThroughput: 750e3 / 8,
    });
    await phone.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(url, { waitUntil: "networkidle" });
    const ms = await page.evaluate(
      () =>
        new Promise((done) => {
          new PerformanceObserver((list) => done(list.getEntries().at(-1).startTime)).observe({
            type: "largest-contentful-paint",
            buffered: true,
          });
        }),
    );
    visits.push({ seconds: Math.round(ms / 100) / 10, kb: Math.round(bytes / 1024) });
    await page.context().close();
  }
  const middle = (of) => visits.map(of).sort((a, b) => a - b)[1];
  const { homeKB } = JSON.parse(readFileSync(new URL("limits.json", import.meta.url), "utf8"));
  const result = home({ seconds: middle((v) => v.seconds), kb: middle((v) => v.kb) }, homeKB);
  save("home", result);
  console.log(`Home page: ${result.says}`);
} finally {
  await browser?.close();
  server.kill();
}
