import type { Page } from "@playwright/test";
import { bringUp, demoOn, expect, jumpTo, playUntil, test } from "./site";

/** Everything a visitor can press, pick, drag or type themselves. The guided runs are in demos.e2e.ts. */

const press = (page: Page, name: string | RegExp) =>
  demoOn(page)
    .getByRole("button", { name, exact: typeof name === "string" })
    .click();

/** The keyboard is still somewhere in the demo */
const keyboardIsIn = (page: Page, when: string) =>
  expect
    .poll(
      () => demoOn(page).evaluate((el) => el.contains(document.activeElement)),
      `The demo lost the keyboard ${when}`,
    )
    .toBe(true);

test.describe("the shop", () => {
  test("a message goes only to the people who were picked, in the visitor's own words", async ({ page }) => {
    await page.clock.install();
    await page.goto("/projects/cimba");
    const demo = demoOn(page);
    await press(page, "Connect all three");
    await page.clock.runFor(2000);
    await press(page, "Ask a question");
    await press(page, "What sold best this week?");
    await page.clock.runFor(1500);
    await expect(demo.getByText("Maple candles sold best this week")).toBeVisible();
    await press(page, "Write to them for me");
    await demo.getByRole("textbox").fill("Hello {name}, the candles are back.");
    for (const name of ["Asha", "Ben", "Carla", "Dev", "Elena"]) await press(page, name);
    await expect(demo.getByText("First one: “Hello Farid, the candles are back.”")).toBeVisible();
    await press(page, "Farid");
    await expect(demo.getByRole("button", { name: "Choose someone first" })).toBeDisabled();
    await press(page, "Farid");
    await press(page, "Approve and send 1");
    await page.clock.runFor(1500);
    await expect(demo.getByText("Delivered once, by server A")).toHaveCount(1);
    // Sending again, now with a server that fails
    await press(page, "Send again and switch it off");
    await press(page, "Switch off server A");
    await page.clock.runFor(3500);
    await expect(demo.getByText("Delivered once, by server B")).toHaveCount(1);
    await press(page, "See the results");
    await press(page, "Refresh");
    await expect(demo.getByText("Up to date.")).toBeVisible();
    // Looking back at an earlier step changes nothing
    await demo.getByRole("navigation", { name: "Demo steps" }).getByRole("button", { name: "Ask" }).click();
    await expect(demo.getByText("Step 2 of 5")).toBeVisible();
    await demo.getByRole("navigation", { name: "Demo steps" }).getByRole("button", { name: "Results" }).click();
    await press(page, "Start the day again");
    await expect(demo.getByText("Step 1 of 5")).toBeVisible();
  });
});

test("an app can be unplugged again, and an admin decides what the AI may see", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/integrations");
  const demo = demoOn(page),
    said = (words: string) => expect(demo.getByText(words)).toBeVisible();
  await press(page, "Slack");
  await page.clock.runFor(4000);
  await said("What are people asking about today?");
  await press(page, "Google Ads");
  await press(page, "Shopify");
  await page.clock.runFor(4000);
  await said("Did the ads pay for themselves?");
  await press(page, "Shopify");
  await said("Which campaign costs the most per sale?");
  await demo.getByRole("switch", { name: "See Google Ads" }).click();
  await said("I cannot see Google Ads. An admin switched that off.");
});

test("the judge can be tried again from the start, and a wrong mark costs a point", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/ask-cimba-tests");
  await press(page, "Right");
  await press(page, "Next answer");
  await press(page, "Wrong");
  await press(page, "Next answer");
  await press(page, "Wrong");
  await press(page, "Run the full suite");
  await expect(demoOn(page).getByText("You agreed with the judge on 2 of 3.")).toBeVisible();
  await page.clock.runFor(4000);
  await press(page, "Run only the failed ones");
  await expect(demoOn(page).getByText("Both passed.")).toBeVisible();
  await press(page, "Start again");
  await expect(demoOn(page).getByText("1 of 3")).toBeVisible();
});

test("a plan only runs after a yes, also from the keyboard", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/intentflow");
  const demo = demoOn(page),
    said = (words: string) => expect(demo.getByText(words)).toBeVisible();
  await press(page, "Send a report");
  await expect(demo.getByText("Find the March invoices")).toBeVisible();
  await press(page, "Compile");
  // Too early: there is no plan to agree to yet
  await page.keyboard.press("y");
  await said("The AI reads the sentence once and writes a plan.");
  await page.clock.runFor(2500);
  await said("Nothing has run yet. Run this plan?");
  await page.keyboard.press("n");
  await said("Stopped. No files were touched.");
  await press(page, "Compile again");
  await page.clock.runFor(2500);
  await demo.getByRole("button", { name: "Stop" }).click();
  await said("Stopped. No files were touched.");
  await press(page, "Compile again");
  await page.clock.runFor(2500);
  await page.keyboard.press("y");
  await page.clock.runFor(3500);
  await said("Done. Steps that didn't depend on each other ran at the same time.");
});

/** Buttons that turn busy under the finger: what is pressed on the way there, the button itself, and what it says then */
const BUSY = [
  { what: "a plan is written", path: "/projects/intentflow", first: [], press: "Compile", then: "Compiling…" },
  { what: "a skill runs", path: "/projects/cimba", which: 1, first: [], press: "Run it", then: "Run again" },
  {
    what: "the failed tests ran again",
    path: "/projects/ask-cimba-tests",
    first: ["Right", "Next answer", "Wrong", "Next answer", "Wrong", "Run the full suite"],
    press: "Run only the failed ones",
    then: "Both passed this time",
  },
];
for (const { what, path, which = 0, first, press: name, then } of BUSY)
  test(`the keyboard stays on its button while ${what}, and a second press does nothing`, async ({ page }) => {
    await page.clock.install({ time: 0 });
    await page.goto(path);
    const demo = demoOn(page, which),
      button = (says: string) => demo.getByRole("button", { name: says, exact: true });
    await bringUp(demo);
    await page.clock.pauseAt(60_000);
    for (const step of first) await button(step).click();
    await page.clock.runFor(3000);
    await button(name).press("Enter");
    await page.clock.runFor(700);
    await expect(button(then)).toBeDisabled();
    await expect(button(then), "Use <BusyButton>: the browser takes the keyboard from a disabled one").toBeFocused();
    const before = await demo.innerHTML();
    await page.keyboard.press("Enter");
    expect(await demo.innerHTML(), "A press on a busy button should change nothing").toBe(before);
  });

test("the keyboard stays in the shop from the first button to the last", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/cimba");
  const demo = demoOn(page),
    button = (name: string | RegExp) => demo.getByRole("button", { name });
  await button("Connect all three").press("Enter");
  await expect(button("Connecting…")).toBeFocused();
  await page.clock.runFor(2000);
  await expect(button("Ask a question")).toBeFocused();
  await page.keyboard.press("Enter");
  await button("What sold best this week?").press("Enter");
  await expect(button("What sold best this week?")).toBeFocused();
  await page.clock.runFor(1500);
  await expect(button("Write to them for me")).toBeVisible();
  await keyboardIsIn(page, "when the answer came");
  await button("Write to them for me").press("Enter");
  await button("Approve and send 6").press("Enter");
  await button("Switch off server A").press("Enter");
  await expect(button("Server A is off")).toBeFocused();
  await page.clock.runFor(10_000);
  await expect(button("See the results")).toBeVisible();
  await keyboardIsIn(page, "when all was sent");
});

test("after an answer is judged the keyboard goes on to what comes next", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/ask-cimba-tests");
  const button = (name: string) => demoOn(page).getByRole("button", { name, exact: true });
  /** The pressed button goes away. The keyboard stays in the demo, and Tab leads to the first button there. */
  const leadsOn = async (pressed: string, next: string) => {
    await button(pressed).press("Enter");
    await keyboardIsIn(page, `after "${pressed}"`);
    await page.keyboard.press("Tab");
    await expect(button(next)).toBeFocused();
  };
  await button("Right").press("Enter");
  await leadsOn("Next answer", "Right");
  await page.keyboard.press("Enter");
  await leadsOn("Next answer", "Right");
  await page.keyboard.press("Enter");
  await leadsOn("Run the full suite", "Run only the failed ones");
  await page.clock.runFor(4000);
  await leadsOn("Start again", "Right");
});

test("the yes to a plan keeps the keyboard, and so does the no", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/intentflow");
  const demo = demoOn(page),
    button = (says: string | RegExp) => demo.getByRole("button", { name: says });
  await button("Compile").press("Enter");
  await page.clock.runFor(2500);
  await button("Run it").press("Enter");
  await expect(button("Running…")).toBeFocused();
  await page.clock.runFor(3500);
  await expect(button("Compile again")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.clock.runFor(2500);
  await button("Stop").press("Enter");
  // The button for no is gone now, so the demo itself has the keyboard
  await expect(demo.getByRole("group", { name: "Turn a sentence into a plan" })).toBeFocused();
});

test("nothing is sent before the visitor says so, and a cleared board is empty", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/command-center");
  const demo = demoOn(page);
  await press(page, "Write tests for search");
  await press(page, "Update the setup guide");
  await page.clock.runFor(20_000);
  await demo.getByRole("button", { name: "Send", exact: true }).first().click();
  await expect(demo.getByText("Sent. You approved it.")).toHaveCount(1);
  await demo.getByRole("button", { name: "Not yet" }).first().click();
  await expect(demo.getByText("Kept here. Nothing was sent.")).toHaveCount(1);
  await press(page, "Clear the board");
  await expect(demo.getByText("No workers running.")).toBeVisible();
});

test("without scaling all five machines stay on and wait", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/distributed-encode");
  const demo = demoOn(page),
    waste = async () => Number((await demo.getByRole("definition").last().innerText()).replace("%", ""));
  await press(page, "Add a video");
  await page.clock.runFor(30_000);
  await expect(demo.getByText("Switched off")).toHaveCount(4);
  await press(page, "Off");
  await page.clock.runFor(30_000);
  await expect(demo.getByText("Switched off")).toHaveCount(0);
  await expect.poll(waste).toBeGreaterThan(90);
  // The count of the waste starts again after a long while, so it follows what happens now
  await page.clock.runFor(200_000);
  await expect.poll(waste).toBeGreaterThan(90);
});

test("a skill can be run again after it has finished", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/cimba");
  const skills = demoOn(page, 1),
    lines = skills.getByRole("list").getByRole("listitem");
  await skills.getByRole("button", { name: "Run it" }).click();
  await page.clock.runFor(5000);
  await expect(lines).toHaveCount(5);
  await skills.getByRole("button", { name: "Run again" }).click();
  await expect(lines).toHaveCount(1);
});

test("what takes less time is done first, and a share shows what is missing", async ({ page }) => {
  await page.goto("/projects/usage-insights");
  const again = page.getByRole("button", { name: "Watch again" });
  await bringUp(again);
  const slices = page.locator(".pf-slice"); // by class: two dials, only drawn
  /** How long each dial runs, in seconds: now, and before */
  const runs = () => slices.evaluateAll((all) => all.map((el) => parseFloat(getComputedStyle(el).animationDuration)));
  const share = async () => {
    const [now = NaN, before = NaN] = await runs();
    return now / before;
  };
  await expect.poll(share, "The new time has to end first, by its true share").toBeCloseTo(55 / 210, 2);
  await again.click();
  await expect.poll(() => slices.first().evaluate((el) => el.getAnimations()[0]?.playState)).toBe("running");
  const lit = (part: string) => page.locator(`.pf ${part} .pf-bit[data-on]`); // by class: squares, only drawn
  await expect(lit("[data-now]"), "80% must not look like all of it").toHaveCount(80);
  await expect(lit("dd:not([data-now])")).toHaveCount(10);

  // Less waste is not quicker, so nothing runs here and nothing is done first: of a hundred squares 35 are gone
  await page.goto("/projects/distributed-encode");
  await expect(lit("[data-now]")).toHaveCount(65);
  await expect(lit("dd:not([data-now])")).toHaveCount(100);
  await expect(slices, "Only the time to set up a machine is a time").toHaveCount(2);
});

test("the story and the chapters of a project stay where the visitor puts them", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/cimba");
  for (const [group, name] of [
    ["The story in three steps", "Now"],
    ["Chapters", "Jan to Jun 2026"],
  ] as const) {
    const parts = page.getByRole("group", { name: group });
    await bringUp(parts);
    await parts.getByRole("button", { name }).click();
    await page.clock.runFor(9000);
    await expect(parts.getByRole("button", { name, pressed: true })).toBeVisible();
  }
});

test("a sentence of a post opens its detail, one at a time", async ({ page }) => {
  await page.goto("/blog/ask-cimba-test-infra");
  const second = page.getByRole("button", { name: "One old script" });
  await second.click();
  await expect(second).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { expanded: true })).toHaveCount(1);
  await second.click();
  await expect(page.getByRole("button", { expanded: true })).toHaveCount(0);
});

test("the film of a post can be paused, and then shows its end", async ({ page }) => {
  await page.goto("/blog");
  await page
    .getByRole("button", { name: /^Pause the film/ })
    .first()
    .click();
  await expect(page.getByRole("button", { name: /^Play the film/ })).toHaveCount(1);
  await expect(page.getByText(/still going/i).first()).toBeVisible();
});

test.describe("on the home page", () => {
  test("every demo can be picked, with its own way to the project", async ({ page }) => {
    await page.goto("/");
    await page.getByText("Play with all nine demos here").click();
    const tabs = page.getByRole("group", { name: "Choose a demo" });
    for (const [name, words, path] of [
      ["Find the bad day", "Something went wrong one afternoon.", "/projects/usage-insights"],
      ["Run my Claude skills", "Pick a skill and watch it work.", "/projects/cimba#skills"],
    ] as const) {
      await tabs.getByRole("button", { name }).click();
      await expect(page.getByText(words)).toBeVisible();
      await expect(page.getByRole("link", { name: "How I built this" })).toHaveAttribute("href", path);
    }
  });

  test("the three projects turn by themselves until somebody picks one", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await jumpTo(page, "#projects");
    const tabs = page.getByRole("group", { name: "My three best projects" }),
      now = (name: string) => tabs.getByRole("button", { name, pressed: true });
    await expect(now("AI Workspace")).toBeVisible();
    await page.clock.runFor(8500);
    await expect(now("Integrations")).toBeVisible();
    await tabs.getByRole("button", { name: "Stop turning" }).click();
    await page.clock.runFor(20_000);
    await expect(now("Integrations")).toBeVisible();
    await tabs.getByRole("button", { name: "AI Video Studio" }).click();
    await page.clock.runFor(20_000);
    await expect(now("AI Video Studio")).toBeVisible();
  });

  test("a system waits while the resume is open, and shows any part that is pressed", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await jumpTo(page, "#graph");
    const chapter = page.locator("#graph"),
      said = (words: string) => expect(chapter.getByText(words)).toBeVisible();
    await chapter.getByRole("button", { name: "Answer a question" }).click();
    await chapter.getByRole("button", { name: /^Permission:/ }).click();
    await expect(chapter.getByRole("button", { name: /^Permission:/ })).toHaveAttribute("aria-current", "step");
    await chapter.getByRole("button", { name: "Ask the question" }).click();
    await page.getByRole("banner").getByRole("link", { name: "Resume", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Resume" })).toBeVisible();
    await page.clock.runFor(10_000);
    const lit = chapter.locator("li[data-here]"); // by class: which part has the light is only drawn
    await expect(lit, "The system went on behind the open resume").toContainText("Question");
    await page.keyboard.press("Escape");
    await page.clock.runFor(12_000);
    await expect(lit).toContainText("Answer");
    await chapter.getByRole("button", { name: /^What if/ }).click();
    await page.clock.runFor(8000);
    await said("So it stops here and says so. No data was read.");
  });

  test("the boat sails from port to port by itself, and begins again after the last one", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await jumpTo(page, "#about");
    const slider = page.getByRole("slider", { name: "Sail through my career" }),
      calls = [0, 1, 2, 3, 0];
    for (const port of calls)
      await playUntil(
        page,
        15,
        async () => Number(await slider.inputValue()) === port,
        `The boat never came to port ${port + 1}. See next() in components/play/Voyage.tsx.`,
      );
    await expect(slider).toHaveValue("0");
  });

  test("the boat follows a drag, the slider and the pause button", async ({ page }) => {
    await page.goto("/");
    await jumpTo(page, "#about");
    const slider = page.getByRole("slider", { name: "Sail through my career" }),
      at = () => slider.evaluate((el: HTMLInputElement) => Number(el.value));
    await page.getByRole("button", { name: "Pause the voyage" }).click();
    await expect(page.getByRole("button", { name: "Play the voyage" })).toBeVisible();
    await slider.fill("1");
    await expect.poll(at).toBe(1);
    // A press in the middle, between two ports: the boat goes on into the nearest one
    await slider.click();
    await expect.poll(async () => (await at()) % 1).toBe(0);
    // From the open water near the first port to the last one
    const chart = page.locator(".vy-chart"); // by class: a drawing that is dragged
    await bringUp(chart);
    const sea = await chart.boundingBox();
    if (!sea) throw new Error("The chart is not on the screen");
    await page.mouse.move(sea.x + sea.width * 0.15, sea.y + sea.height * 0.55);
    await page.mouse.down();
    await page.mouse.move(sea.x + sea.width * 0.86, sea.y + sea.height * 0.25, { steps: 8 });
    await page.mouse.up();
    await expect.poll(at, "Let go, the boat sails on into the nearest port").toBe(3);
    await page.getByRole("button", { name: "OneLot" }).click();
    await expect.poll(at).toBe(1);
    await page.getByRole("button", { name: "Play the voyage" }).click();
    await expect(page.getByRole("button", { name: "Pause the voyage" })).toBeVisible();
    // Whoever reads or tries something on the card wants to stay there
    await page.getByRole("group", { name: "What I did at each port" }).click({ position: { x: 5, y: 5 } });
    await expect(page.getByRole("button", { name: "Play the voyage" })).toBeVisible();
  });

  test("a single skill or a ship's name changes the answer below", async ({ page }) => {
    await page.goto("/");
    await jumpTo(page, "#skills");
    const answer = page.locator("#skills [aria-live]").first(),
      ships = page.getByRole("group", { name: "Projects, best match first" });
    await page.getByRole("button", { name: "Backend", exact: true }).click();
    const second = ships.getByRole("button").filter({ has: page.locator("i", { hasText: /^2$/ }) });
    const name = await second.locator("b").innerText();
    await second.click();
    await expect(answer).toContainText(name);
    await page.getByText("Need something else? Pick single skills").click();
    for (const skill of ["Java", "PostgreSQL", "Redis", "REST APIs"])
      await page.locator("#skills details").getByRole("button", { name: skill, exact: true }).click();
    await expect(page.locator("#skills").getByText("Pick a skill below to bring a ship in.")).toBeVisible();
    await page.locator("#skills details").getByRole("button", { name: "Go", exact: true }).click();
    await expect(answer).toContainText("IntentFlow used 1 of the 1 skills you need");
  });

  /** Each port, what its small demo shows on the way and when it has played by itself, and what a visitor's own choice gives */
  const PORTS = [
    {
      port: /^IIT/,
      slider: "Month",
      on: "studying physics",
      ends: "Two internships during the degree",
      value: "31",
      gives: "studying, and working at Ittiam",
    },
    {
      port: /^OneLot/,
      slider: "",
      on: "digits to go",
      ends: "Looks right.",
      value: "98x",
      gives: "A phone number can only have digits.",
    },
    {
      port: /^Ittiam/,
      press: "Send a rush of videos",
      on: "5 on, all busy",
      ends: "5 on for nothing",
      gives: "3 on for nothing",
    },
    {
      port: /^Cimba.ai/,
      press: "Leo",
      on: "Still looking",
      ends: "155 ms later",
      gives: "Found",
    },
  ];
  for (const { port, slider, press = "", on, ends, value = "", gives } of PORTS) {
    test(`the small demo of the port ${String(port).slice(2, -1)} plays by itself, and then follows the visitor`, async ({
      page,
    }) => {
      // The page's clock stands still between the steps. The race of Cimba.ai is over in four seconds, and on a busy computer
      // that was sooner than the first look after the click
      await page.clock.install({ time: 0 });
      await page.goto("/");
      await page.clock.pauseAt(60_000);
      await jumpTo(page, "#about");
      // The browser tells the page in real time that the map is on screen. Then the boat goes to the first port
      await expect(page.getByRole("button", { name: /^IIT/ })).toHaveAttribute("aria-pressed", "true");
      const mark = page.getByRole("button", { name: port });
      await mark.click();
      const card = page.getByRole("group", { name: "What I did at each port" }),
        field = press
          ? card.getByRole("button", { name: press })
          : slider
            ? card.getByRole("slider", { name: slider })
            : card.getByRole("textbox", { name: "Made-up phone number" });
      await playUntil(
        page,
        5,
        async () => (await mark.getAttribute("aria-pressed")) === "true",
        "The boat never gets to this port. See components/play/Voyage.tsx.",
      );
      // Its card fades in, and a fade takes real time. The page's clock waits for that
      await bringUp(field);
      await playUntil(
        page,
        15,
        () => card.getByText(on).first().isVisible(),
        `The demo never shows "${on}", so it does not play. See components/play/JobDemos.tsx.`,
      );
      await playUntil(
        page,
        15,
        () => card.getByText(ends).first().isVisible(),
        `The demo never shows "${ends}". See components/play/JobDemos.tsx.`,
      );
      await (press ? field.click() : field.fill(value));
      await page.clock.runFor(3000);
      await expect(
        card.getByText(gives).first(),
        "The demo goes on by itself over what the visitor chose",
      ).toBeVisible();
    });
  }

  test("a card leans towards the mouse and lies flat again when it leaves", async ({ page }) => {
    await page.goto("/");
    await page.getByText(/^See all \d+ projects$/).click();
    const card = page.locator("[data-project-slug=intentflow] > div"); // by class: only the box inside the link leans
    await bringUp(card);
    const lean = () => card.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m13);
    await card.hover({ position: { x: 20, y: 60 } });
    await expect.poll(async () => Math.abs(await lean())).toBeGreaterThan(0.01);
    await page.mouse.move(1, 1);
    await expect.poll(async () => Math.abs(await lean())).toBeLessThan(0.001);
    // A finger has no place to hover, so a swipe over the card may not tip it
    await card.dispatchEvent("pointermove", { pointerType: "touch", clientX: 1, clientY: 1 });
    expect(Math.abs(await lean())).toBeLessThan(0.001);
  });
});
