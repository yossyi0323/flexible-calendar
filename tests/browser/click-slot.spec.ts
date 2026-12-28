import { test, expect, type Page } from "@playwright/test";
import { minuteOfDay } from "../../src/core/index.js";

const TIME_ZONE = "UTC";
type Selection = { start: string; end: string; action: string };

async function setup(page: Page, options: Record<string, unknown> = {}) {
  await page.goto("/");
  await page.evaluate(
    ([options, timeZone]) => {
      const selections: Selection[] = [];
      Object.assign(window, { selections });
      window.demoCalendar.update({
        view: "day",
        resources: [],
        events: [],
        timeZone,
        ...options,
        onSelectSlot: ({ start, end, action }) =>
          selections.push({
            start: start.toISOString(),
            end: end.toISOString(),
            action,
          }),
      });
    },
    [options, TIME_ZONE] as const,
  );
}

async function point(page: Page, minute: number, min = 0) {
  await page.evaluate(
    (minute) => window.demoCalendar.scrollToTime(Math.max(0, minute - 120)),
    minute,
  );
  return page.locator(".fc-time-column").evaluate(
    (node, [minute, min]) => {
      const rect = node.getBoundingClientRect();
      return {
        x: rect.x + rect.width / 2,
        y: rect.y + ((minute - min) / (1440 - min)) * rect.height,
      };
    },
    [minute, min] as const,
  );
}

async function lastSelection(page: Page) {
  const selection = await page.evaluate(() =>
    (window as unknown as { selections: Selection[] }).selections.at(-1),
  );
  if (!selection) return undefined;
  return {
    start: minuteOfDay(new Date(selection.start), TIME_ZONE),
    durationMinutes:
      (Date.parse(selection.end) - Date.parse(selection.start)) / 60_000,
    action: selection.action,
  };
}

for (const { clicked, start } of [
  { clicked: 1230, start: 1230 },
  { clicked: 1232, start: 1230 },
  { clicked: 1244, start: 1230 },
  { clicked: 1246, start: 1230 },
  { clicked: 1258, start: 1230 },
  { clicked: 1262, start: 1260 },
  { clicked: 1439, start: 1410 },
])
  test(`a click at minute ${clicked} selects the slot starting at ${start}`, async ({
    page,
  }) => {
    await setup(page);
    const p = await point(page, clicked);
    await page.mouse.click(p.x, p.y);
    await expect
      .poll(() => lastSelection(page))
      .toEqual({
        start,
        durationMinutes: 30,
        action: "click",
      });
  });

test("click slots are aligned to minMinute", async ({ page }) => {
  await setup(page, { minMinute: 375 });
  const p = await point(page, 1260, 375);
  await page.mouse.click(p.x, p.y);
  await expect.poll(() => lastSelection(page)).toMatchObject({ start: 1245 });
});

test("a small pointer movement across a boundary keeps the pressed slot", async ({
  page,
}) => {
  await setup(page);
  const p = await point(page, 1258);
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x, p.y + 4);
  await page.mouse.up();
  await expect
    .poll(() => lastSelection(page))
    .toEqual({
      start: 1230,
      durationMinutes: 30,
      action: "click",
    });
});

test("a click selects the pressed slot when drags snap to the nearest boundary", async ({
  page,
}) => {
  await setup(page, { dragSelection: "nearest" });
  const p = await point(page, 1250);
  await page.mouse.click(p.x, p.y);
  await expect
    .poll(() => lastSelection(page))
    .toEqual({
      start: 1230,
      durationMinutes: 30,
      action: "click",
    });
});

for (const { dragSelection, from, to, start, durationMinutes } of [
  { from: 1250, to: 1310, start: 1230, durationMinutes: 90 },
  {
    dragSelection: "touched",
    from: 1250,
    to: 1310,
    start: 1230,
    durationMinutes: 90,
  },
  { from: 1310, to: 1250, start: 1230, durationMinutes: 90 },
  { from: 1235, to: 1255, start: 1230, durationMinutes: 30 },
  { from: 1230, to: 1290, start: 1230, durationMinutes: 60 },
  { from: 1290, to: 1230, start: 1230, durationMinutes: 60 },
  {
    dragSelection: "nearest",
    from: 1250,
    to: 1310,
    start: 1260,
    durationMinutes: 60,
  },
  {
    dragSelection: "nearest",
    from: 1310,
    to: 1250,
    start: 1260,
    durationMinutes: 60,
  },
  {
    dragSelection: "nearest",
    from: 1250,
    to: 1265,
    start: 1260,
    durationMinutes: 30,
  },
])
  test(`dragSelection ${dragSelection ?? "default"}: a drag from minute ${from} to ${to} selects ${durationMinutes} minutes from ${start}`, async ({
    page,
  }) => {
    await setup(page, dragSelection ? { dragSelection } : {});
    const origin = await point(page, from);
    const { height } = (await page.locator(".fc-time-column").boundingBox())!;
    await page.mouse.move(origin.x, origin.y);
    await page.mouse.down();
    await page.mouse.move(origin.x, origin.y + ((to - from) / 1440) * height, {
      steps: 4,
    });
    const preview = await page.locator(".fc-preview").boundingBox();
    expect(preview!.height).toBeCloseTo((durationMinutes / 1440) * height, 0);
    await page.mouse.up();
    await expect
      .poll(() => lastSelection(page))
      .toEqual({
        start,
        durationMinutes,
        action: "select",
      });
  });
