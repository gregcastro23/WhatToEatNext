/** Every prebuilt page carries the footer, so early in January its HTML can come from last year. */
import { openPrebuilt } from "@/__tests__/helpers/openPrebuilt";
import { RedesignedFooter } from "../RedesignedFooter";

it("keeps the year that came with the page once the browser's clock has passed New Year", async () => {
  const page = await openPrebuilt(<RedesignedFooter year={2026} />, {
    builtAt: "2026-12-30T17:00:00Z",
    openedAt: "2027-01-02T17:00:00Z",
  });
  expect(page.errors).toEqual([]);
  expect(document.body.textContent).toContain("© 2026 ALCHM KITCHEN");
  await page.close();
});
