import { render, screen } from "@testing-library/react";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ALCHEMICAL_METHOD_PROFILES } from "@/data/cooking/profiles";
import { CUISINES_METADATA } from "@/data/cuisines/index";
import { PUBLIC_CUISINE_TRADITIONS } from "@/lib/cuisines/culturalCoherence";
import {
  CookingMethodPhotoThumb,
  formatCookingMethodAlt,
  resolveCookingMethodPhotoSrc,
} from "../CookingMethodPhotoThumb";

describe("CookingMethodPhotoThumb", () => {
  it("resolves deterministic /images/methods/<slug>.webp when imageUrl is omitted", () => {
    expect(resolveCookingMethodPhotoSrc("sous_vide")).toBe("/images/methods/sous_vide.webp");
    expect(resolveCookingMethodPhotoSrc("stir_frying")).toBe("/images/methods/stir_frying.webp");
  });

  it("uses explicit imageUrl override when provided", () => {
    expect(resolveCookingMethodPhotoSrc("braising", "/images/methods/roasting.webp")).toBe(
      "/images/methods/roasting.webp",
    );
  });

  it("renders next/image with normalized alt text and readable filename", () => {
    render(<CookingMethodPhotoThumb methodId="sous_vide" methodName="Sous_vide" />);
    const img = screen.getByRole("img", {
      name: formatCookingMethodAlt("Sous_vide"),
    });
    expect(decodeURIComponent(img.getAttribute("src") ?? "")).toContain(
      "/images/methods/sous_vide.webp",
    );
  });

  it("backs all 27 ALCHEMICAL_METHOD_PROFILES with 960x720 WebP photographs on disk", async () => {
    const publicRoot = path.join(process.cwd(), "public");
    const entries = Object.entries(ALCHEMICAL_METHOD_PROFILES);
    expect(entries).toHaveLength(27);
    for (const [id, profile] of entries) {
      const expected = `/images/methods/${id}.webp`;
      expect(profile.image).toBe(expected);
      const absPath = path.join(publicRoot, expected.slice(1));
      expect(existsSync(absPath)).toBe(true);
      const meta = await sharp(absPath).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.width).toBe(960);
      expect(meta.height).toBe(720);
    }
  });

  it("backs all 15 public cuisines with 960x720 WebP photographs on disk", async () => {
    const publicRoot = path.join(process.cwd(), "public");
    expect(PUBLIC_CUISINE_TRADITIONS).toHaveLength(15);
    for (const tradition of PUBLIC_CUISINE_TRADITIONS) {
      const metaKey = tradition.name.replace(/\s+/g, "");
      const img = CUISINES_METADATA[metaKey]?.imageUrl;
      expect(img).toMatch(/^\/images\/cuisines\/[a-z_]+\.webp$/);
      const absPath = path.join(publicRoot, (img ?? "").slice(1));
      expect(existsSync(absPath)).toBe(true);
      const meta = await sharp(absPath).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.width).toBe(960);
      expect(meta.height).toBe(720);
    }
  });
});
