/**
 * @jest-environment node
 *
 * Keeps upload-pages-artifact and deploy-pages in separate jobs so deploy-pages
 * never races GitHub Actions' ArtifactService listing (actions/deploy-pages#451)
 * or collides on re-run (actions/deploy-pages#338).
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../../..");
const workflow = readFileSync(
  path.join(root, ".github/workflows/gh-pages.yml"),
  "utf8",
);

function jobBlock(id: string): string {
  const body = workflow.slice(workflow.indexOf("\njobs:\n"));
  const heads = [...body.matchAll(/^ {2}([A-Za-z0-9_-]+):\s*$/gm)];
  const idx = heads.findIndex((h) => h[1] === id);
  if (idx === -1) throw new Error(`gh-pages.yml has no "${id}" job`);
  return body.slice(heads[idx]?.index, heads[idx + 1]?.index);
}

describe("gh-pages workflow contract", () => {
  it("scopes top-level permissions to contents: read only", () => {
    const header = workflow.slice(0, workflow.indexOf("\njobs:\n"));
    expect(header).toMatch(/^permissions:\n {2}contents: read\n/m);
    expect(header).not.toContain("pages: write");
    expect(header).not.toContain("id-token: write");
  });

  it("separates artifact upload (build) from deployment (deploy)", () => {
    const build = jobBlock("build");
    const deploy = jobBlock("deploy");

    expect(build).toContain("actions/upload-pages-artifact@");
    expect(build).not.toContain("actions/deploy-pages@");

    expect(deploy).toContain("needs: build");
    expect(deploy).toContain("actions/deploy-pages@");
    expect(deploy).not.toContain("actions/upload-pages-artifact@");
    expect(deploy).toContain("pages: write");
    expect(deploy).toContain("id-token: write");
  });

  it("pins every action to a 40-char commit SHA and triggers on workflow edits", () => {
    const usesLines = [...workflow.matchAll(/uses:\s+([^\s]+)/g)].map((m) => m[1]);
    expect(usesLines.length).toBeGreaterThanOrEqual(4);
    for (const ref of usesLines) {
      expect(ref).toMatch(/@[0-9a-f]{40}$/);
    }
    expect(workflow).toContain('- "docs/**"');
    expect(workflow).toContain('- ".github/workflows/gh-pages.yml"');
  });
});
