/**
 * The provider wraps every page, the prebuilt ones too, and tells them whether
 * the sun is up. Their HTML can be opened on the other side of a sunrise.
 */
import { openPrebuilt, type OpenedPage } from "@/__tests__/helpers/openPrebuilt";
import { useAlchemical } from "../hooks";
import { AlchemicalProvider } from "../provider";
import type { JSX } from "react";

/** New York, the sky the app reads: noon, and seven hours later, after sunset. */
const NOON = "2026-12-16T17:00:00Z";
const EVENING = "2026-12-17T00:00:00Z";

let opened: OpenedPage;

function TimeOfDay(): JSX.Element {
  const { isDaytime } = useAlchemical();
  return <p>{isDaytime === null ? "not known yet" : isDaytime ? "day" : "night"}</p>;
}

async function open(builtAt: string, openedAt: string): Promise<OpenedPage> {
  const page = (
    <AlchemicalProvider>
      <TimeOfDay />
    </AlchemicalProvider>
  );
  opened = await openPrebuilt(page, { builtAt, openedAt });
  return opened;
}

afterEach(() => opened.close());

it.each([
  ["built by day, opened by day", NOON, NOON, "day"],
  ["built by day, opened at night", NOON, EVENING, "night"],
  ["built at night, opened by day", EVENING, NOON, "day"],
])("tells a page %s the visitor's time of day, once it is in the browser", async (_when, builtAt, openedAt, now) => {
  const { html, errors } = await open(builtAt, openedAt);
  expect(errors).toEqual([]);
  expect(html).toContain("not known yet");
  expect(document.body.textContent).toBe(now);
});
