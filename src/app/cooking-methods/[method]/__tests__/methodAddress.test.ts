/**
 * @jest-environment node
 *
 * Which addresses under /cooking-methods/ name a method. Next passes the segment still
 * escaped, so a spaced spelling works only if the page unescapes it, and a name every
 * object inherits (`constructor`) must be a 404 rather than a crash.
 */
import { generateMetadata } from "@/app/cooking-methods/[method]/page";

const metadataFor = async (method: string): Promise<Awaited<ReturnType<typeof generateMetadata>>> =>
  generateMetadata({ params: Promise.resolve({ method }) });

describe("a cooking method's address", () => {
  it.each(["sous_vide", "sous-vide", "SOUS_VIDE", "sous%20vide", "sous%5Fvide"])("%s names sous vide", async (slug) => {
    await expect(metadataFor(slug)).resolves.toMatchObject({
      title: expect.stringContaining("Sous vide"),
      alternates: { canonical: "/cooking-methods/sous_vide" },
    });
  });

  it.each(["constructor", "__proto__", "toString", "hasOwnProperty", "nonsense", "%", "%E0%A4%A"])(
    "%s names no method",
    async (slug) => {
      await expect(metadataFor(slug)).resolves.toEqual({ title: "Cooking method not found" });
    },
  );
});
