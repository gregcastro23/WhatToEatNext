/**
 * Stands in for opening a prebuilt page: the HTML is rendered at one moment, and
 * a browser takes it over at another. A clock read during the first browser
 * render then shows up as a hydration error (#418 in production).
 */

import { act, type ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

export interface OpenedPage {
  /** The HTML as it was built, before the browser took over. */
  html: string;
  /** Empty when the first browser render repeated that HTML. */
  errors: string[];
  close: () => Promise<void>;
}

/** Change what the clock says and nothing else, so React, promises and timers keep working. */
function setClock(at: string): void {
  jest.useFakeTimers({
    now: new Date(at),
    doNotFake: [
      "hrtime", "nextTick", "performance", "queueMicrotask", "requestAnimationFrame", "cancelAnimationFrame",
      "requestIdleCallback", "cancelIdleCallback", "setImmediate", "clearImmediate", "setInterval", "clearInterval",
      "setTimeout", "clearTimeout",
    ],
  });
}

/** Build `page` at `builtAt` into an empty document, then open it at `openedAt`. Close it after the test. */
export async function openPrebuilt(
  page: ReactElement,
  { builtAt, openedAt }: { builtAt: string; openedAt: string },
): Promise<OpenedPage> {
  setClock(builtAt);
  const html = renderToString(page);
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.replaceChildren(container);

  setClock(openedAt);
  const errors: string[] = [];
  const root = await act(async () =>
    hydrateRoot(container, page, {
      onRecoverableError: (error) => errors.push(error instanceof Error ? error.message : String(error)),
    }),
  );
  const close = async (): Promise<void> => {
    await act(async () => root.unmount());
    jest.useRealTimers();
  };
  return { html, errors, close };
}
