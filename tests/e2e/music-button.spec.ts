import { expect, test, type Page } from "@playwright/test";

const button = (page: Page) => page.getByRole("button", { name: /background music/ });

async function drag(page: Page, toX: number, toY: number) {
  const box = (await button(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(toX, toY, { steps: 12 });
  await page.mouse.up();
}

test("music button drags to each edge, stays there after reload, and still toggles", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.goto("/");
  await expect(button(page)).toHaveText(/Music: Off/);

  const box = async () => (await button(page).boundingBox())!;
  await drag(page, 120, 300);
  await expect.poll(async () => Math.round((await box()).x)).toBe(16);
  await drag(page, 500, 60);
  await expect.poll(async () => Math.round((await box()).y)).toBe(16);
  await drag(page, 920, 350);
  await expect
    .poll(async () => {
      const b = await box();
      const width = await page.evaluate(() => document.documentElement.clientWidth);
      return Math.round(width - b.x - b.width);
    })
    .toBe(16);
  await expect(button(page)).toHaveAttribute("aria-label", "Play background music");

  const before = await box();
  await page.reload();
  await expect.poll(async () => Math.round((await box()).y)).toBe(Math.round(before.y));

  await button(page).click();
  await expect(button(page)).toHaveAttribute("aria-label", "Mute background music");
});
