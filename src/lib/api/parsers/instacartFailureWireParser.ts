/**
 * Wire parser for a non-ok body from the Instacart proxy routes, read by
 * `InstacartService`.
 *
 * Producers: `src/app/api/instacart/shopping-list/route.ts` and `recipe/route.ts`
 * answer `{ error }` or `{ error, details }`. `details` is a string for upstream
 * failures (`src/lib/instacart/idpClient.ts:81-104`) but zod output on a 400
 * (`shopping-list/route.ts:126-129`), so it is returned as sent, not narrowed.
 *
 * @file src/lib/api/parsers/instacartFailureWireParser.ts
 */

import { isPlainObject } from "./wirePrimitives";

/** The first truthy of `details` and `error`, else `HTTP <status>`. Never throws. */
export function readInstacartFailureDetail(body: unknown, status: number): unknown {
  if (isPlainObject(body)) {
    if (body.details) return body.details;
    if (body.error) return body.error;
  }
  return `HTTP ${status}`;
}
