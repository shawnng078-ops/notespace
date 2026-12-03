import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

import { chromium } from "playwright-core";

const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:5173";
const title = "Phase 4 browser smoke";
const updatedTitle = "Phase 4 browser smoke updated";
const edgePath =
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const outputDirectory = path.resolve(
  process.env.E2E_SCREENSHOT_DIR ?? "test-results",
);
const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");

await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({
  executablePath: edgePath,
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const browserErrors = [];
const accessibilityAudits = [];

page.on("console", (message) => {
  if (message.type() === "error") {
    browserErrors.push(`console: ${message.text()}`);
  }
});
page.on("pageerror", (error) => browserErrors.push(`page: ${error.message}`));

async function cleanSmokeNotes() {
  const response = await page.request.get(`${baseUrl}/api/notes`);

  if (!response.ok()) {
    return;
  }

  const { notes } = await response.json();

  for (const note of notes) {
    if (note.title.startsWith("Phase 4 browser smoke")) {
      await page.request.delete(`${baseUrl}/api/notes/${note.id}`);
    }
  }
}

async function auditAccessibility(label) {
  if (!(await page.evaluate(() => Boolean(globalThis.axe)))) {
    await page.addScriptTag({ path: axePath });
  }

  const violations = await page.evaluate(async () => {
    const results = await globalThis.axe.run(document, {
      resultTypes: ["violations"],
    });

    return results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      description: violation.description,
      targets: violation.nodes.flatMap((node) => node.target),
    }));
  });

  accessibilityAudits.push(label);
  assert.deepEqual(violations, [], `${label} accessibility violations`);
}

try {
  await cleanSmokeNotes();
  await page.route("**/api/notes", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        error: {
          code: "INTERNAL_ERROR",
          message: "Temporary load failure for browser verification.",
        },
      }),
    });
  });
  await page.goto(baseUrl, { waitUntil: "networkidle" });

  await page.getByRole("heading", {
    name: "We couldn’t load your notes",
  }).waitFor();
  assert.equal(
    await page.getByText("Temporary load failure for browser verification.").isVisible(),
    true,
  );
  await auditAccessibility("load error");
  await page.unroute("**/api/notes");
  browserErrors.length = 0;
  await page.getByRole("button", { name: "Try again" }).click();

  await page.getByRole("heading", { name: "Notes", exact: true }).waitFor();
  await page.getByText("A quiet place for your thoughts").waitFor();
  assert.equal(await page.getByText("0 notes").isVisible(), true);
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Notes", exact: true }).waitFor();
  await page.keyboard.press("Tab");
  assert.equal(
    await page.getByRole("link", { name: "Skip to notes" }).evaluate(
      (element) => element === document.activeElement,
    ),
    true,
  );
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator("#main-content").evaluate(
      (element) => element === document.activeElement,
    ),
    true,
  );
  await auditAccessibility("empty state");

  await page.getByRole("button", { name: "New note" }).click();
  const editor = page.getByRole("dialog", {
    name: "Capture something worth keeping",
  });
  await editor.waitFor();
  assert.equal(
    await page.locator("#note-title").evaluate((element) =>
      element === document.activeElement,
    ),
    true,
  );
  await page.keyboard.press("Shift+Tab");
  assert.equal(
    await editor.getByRole("button", { name: "Close note editor" }).evaluate(
      (element) => element === document.activeElement,
    ),
    true,
  );
  await page.keyboard.press("Tab");
  assert.equal(
    await page.locator("#note-title").evaluate(
      (element) => element === document.activeElement,
    ),
    true,
  );
  await auditAccessibility("note editor");

  await page.locator("#note-title").fill("   ");
  await editor.getByRole("button", { name: "Create note" }).click();
  assert.equal(await page.getByText("Enter a title before saving.").isVisible(), true);

  await page.locator("#note-title").fill(title);
  await page
    .locator("#note-content")
    .fill("First line\nSecond line\n<script>plain text</script>");
  await page.route("**/api/notes", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: "INTERNAL_ERROR",
            message: "Temporary save failure for browser verification.",
          },
        }),
      });
      return;
    }

    await route.continue();
  });
  await editor.getByRole("button", { name: "Create note" }).click();
  assert.equal(
    await page.getByText("Temporary save failure for browser verification.").isVisible(),
    true,
  );
  assert.equal(await page.locator("#note-title").inputValue(), title);
  assert.equal(
    await page.locator("#note-content").inputValue(),
    "First line\nSecond line\n<script>plain text</script>",
  );
  await page.unroute("**/api/notes");
  browserErrors.length = 0;
  await editor.getByRole("button", { name: "Create note" }).click();

  await page.getByRole("heading", { name: title }).waitFor();
  assert.equal(await page.getByText("1 note").isVisible(), true);
  assert.equal(await page.getByText("Note created.").isVisible(), true);

  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: title }).waitFor();
  assert.equal(
    await page.getByText("<script>plain text</script>").isVisible(),
    true,
  );
  await auditAccessibility("note collection");

  await page.getByRole("button", { name: `Edit ${title}` }).click();
  const editDialog = page.getByRole("dialog", { name: "Refine your note" });
  await editDialog.waitFor();
  assert.equal(await page.locator("#note-title").inputValue(), title);
  await page.locator("#note-title").fill(updatedTitle);
  await page.locator("#note-content").fill("Updated through the browser.");
  await editDialog.getByRole("button", { name: "Save changes" }).click();

  await page.getByRole("heading", { name: updatedTitle }).waitFor();
  assert.equal(await page.getByText("Note updated.").isVisible(), true);

  const search = page.getByRole("searchbox", { name: "Search notes" });
  await search.fill("browser");
  assert.equal(await page.getByText("1 of 1 note").isVisible(), true);
  await search.fill("no matching note");
  await page.getByRole("heading", {
    name: "No notes match “no matching note”",
  }).waitFor();
  assert.equal(await page.getByText("0 of 1 note").isVisible(), true);
  await auditAccessibility("no search results");
  await page.locator(".empty-state").getByRole("button", {
    name: "Clear search",
  }).click();
  await page.getByRole("heading", { name: updatedTitle }).waitFor();
  assert.equal(await search.inputValue(), "");
  await search.fill("UPDATED");
  await search.press("Escape");
  assert.equal(await search.inputValue(), "");
  assert.equal(
    await search.evaluate((element) => element === document.activeElement),
    true,
  );

  await page.screenshot({
    path: path.join(outputDirectory, "notespace-desktop.png"),
    fullPage: true,
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: updatedTitle }).waitFor();
  const mobileDimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  assert.ok(mobileDimensions.scrollWidth <= mobileDimensions.clientWidth);
  await auditAccessibility("mobile note collection");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reducedMotionDuration = await page.locator(".note-card").evaluate(
    (element) => getComputedStyle(element).transitionDuration,
  );
  assert.match(reducedMotionDuration, /0\.01ms|0s|1e-05s/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.screenshot({
    path: path.join(outputDirectory, "notespace-mobile.png"),
    fullPage: true,
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload({ waitUntil: "networkidle" });

  await page.getByRole("button", { name: "New note" }).click();
  await page.locator("#note-title").fill("Unsaved draft");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#note-title").inputValue(), "Unsaved draft");
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("dialog", { name: "Capture something worth keeping" })
    .getByRole("button", { name: "Cancel" })
    .click();
  await page.locator("#note-title").waitFor({ state: "detached" });

  const deleteButton = page.getByRole("button", {
    name: `Delete ${updatedTitle}`,
  });
  await deleteButton.click();
  const deleteDialog = page.getByRole("dialog", {
    name: `Delete “${updatedTitle}”?`,
  });
  await deleteDialog.waitFor();
  await auditAccessibility("delete confirmation");
  assert.equal(
    await deleteDialog.getByRole("button", { name: "Cancel" }).evaluate(
      (element) => element === document.activeElement,
    ),
    true,
  );
  await deleteDialog.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("heading", { name: updatedTitle }).waitFor();

  await page
    .getByRole("button", { name: `Delete ${updatedTitle}` })
    .click();
  const retryDeleteDialog = page.getByRole("dialog", {
    name: `Delete “${updatedTitle}”?`,
  });
  await page.route("**/api/notes/*", async (route) => {
    if (route.request().method() === "DELETE") {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: "INTERNAL_ERROR",
            message: "Temporary delete failure for browser verification.",
          },
        }),
      });
      return;
    }

    await route.continue();
  });
  await retryDeleteDialog.getByRole("button", { name: "Delete note" }).click();
  assert.equal(
    await page.getByText("Temporary delete failure for browser verification.").isVisible(),
    true,
  );
  assert.equal(await retryDeleteDialog.isVisible(), true);
  await page.unroute("**/api/notes/*");
  browserErrors.length = 0;
  await retryDeleteDialog.getByRole("button", { name: "Delete note" }).click();

  await page.getByText("A quiet place for your thoughts").waitFor();
  assert.equal(await page.getByText("0 notes").isVisible(), true);
  assert.equal(
    await page.locator("#collection-title").evaluate(
      (element) => element === document.activeElement,
    ),
    true,
  );
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.getByText("0 notes").isVisible(), true);
  await page.goto(`${baseUrl}/notes/frontend-refresh`, {
    waitUntil: "networkidle",
  });
  assert.equal(
    await page.getByRole("heading", { name: "Notes", exact: true }).isVisible(),
    true,
  );
  const unknownApiResponse = await page.request.get(
    `${baseUrl}/api/not-a-real-endpoint`,
  );
  assert.equal(unknownApiResponse.status(), 404);
  assert.equal(
    (await unknownApiResponse.json()).error.code,
    "NOT_FOUND",
  );
  assert.deepEqual(browserErrors, []);

  process.stdout.write(
    `${JSON.stringify(
      {
        status: "passed",
        baseUrl,
        desktopScreenshot: path.join(outputDirectory, "notespace-desktop.png"),
        mobileScreenshot: path.join(outputDirectory, "notespace-mobile.png"),
        consoleErrors: browserErrors.length,
        accessibilityAudits,
      },
      null,
      2,
    )}\n`,
  );
} finally {
  await cleanSmokeNotes();
  await browser.close();
}

