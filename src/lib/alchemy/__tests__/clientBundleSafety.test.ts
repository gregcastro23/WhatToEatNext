/**
 * @jest-environment node
 *
 * Static import-graph safety guard: verifies that NO `'use client'` component
 * directly or transitively imports server-only Alchemy, ESMS minter/redeemer,
 * or Recipe-NFT minter modules, and no client code references secret Alchemy
 * env vars.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const SRC_ROOT = resolve(process.cwd(), "src");

const FORBIDDEN_CLIENT_SPECIFIERS = [
  "@alchemy/wallet-apis",
  "@/lib/alchemy/bso",
  "@/lib/alchemy/serverRpc",
  "@/lib/esms-chain/minter",
  "@/lib/esms-chain/redeemer",
  "@/lib/esms-chain/operatorWallet",
  "@/lib/esms-chain/contract",
  "@/lib/recipe-nft/minter",
  "@/lib/recipe-nft/contract",
];

const FORBIDDEN_CLIENT_FILES = new Set([
  resolve(SRC_ROOT, "lib/alchemy/bso.ts"),
  resolve(SRC_ROOT, "lib/alchemy/serverRpc.ts"),
  resolve(SRC_ROOT, "lib/esms-chain/minter.ts"),
  resolve(SRC_ROOT, "lib/esms-chain/redeemer.ts"),
  resolve(SRC_ROOT, "lib/esms-chain/operatorWallet.ts"),
  resolve(SRC_ROOT, "lib/esms-chain/contract.ts"),
  resolve(SRC_ROOT, "lib/recipe-nft/minter.ts"),
  resolve(SRC_ROOT, "lib/recipe-nft/contract.ts"),
]);

const FORBIDDEN_ENV_PATTERNS = [
  /\bALCHEMY_API_KEY\b/,
  /\bALCHEMY_ACCESS_TOKEN\b/,
  /\bALCHEMY_GAS_POLICY_ID/,
  /\bNEXT_PUBLIC_ALCHEMY_/,
];

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "__tests__" || entry === "node_modules") continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mts|mjs)$/.test(entry) && !/\.(test|spec)\./.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

function isClientFile(content: string): boolean {
  const head = content.slice(0, 512);
  return /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\n\s*)*(['"])use client\1\s*;?/m.test(head);
}

function extractSpecifiers(content: string): string[] {
  const specs: string[] = [];
  const staticImportRe =
    /(?:import|export)\s+(?!type\b)(?:[\s\S]*?\s+from\s+)?(['"])([^'"]+)\1/g;
  const dynamicImportRe = /import\(\s*(['"])([^'"]+)\1\s*\)/g;
  const requireRe = /require\(\s*(['"])([^'"]+)\1\s*\)/g;

  for (const re of [staticImportRe, dynamicImportRe, requireRe]) {
    let match: RegExpExecArray | null;
    while ((match = re.exec(content)) !== null) {
      const spec = match[2];
      if (spec) specs.push(spec);
    }
  }
  return specs;
}

function resolveLocalImport(fromFile: string, spec: string): string | null {
  let base: string | null = null;
  if (spec.startsWith("@/")) {
    base = resolve(SRC_ROOT, spec.slice(2));
  } else if (spec.startsWith("./") || spec.startsWith("../")) {
    base = resolve(dirname(fromFile), spec);
  }
  if (!base) return null;

  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.jsx`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
    join(base, "index.js"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

describe("client bundle Alchemy & server-signer safety", () => {
  it("never pulls @alchemy/wallet-apis, server RPC/BSO modules, or server Alchemy env vars into 'use client' graphs", () => {
    const allFiles = collectSourceFiles(SRC_ROOT);
    const clientEntries = allFiles.filter((file) =>
      isClientFile(readFileSync(file, "utf8")),
    );

    expect(clientEntries.length).toBeGreaterThan(0);

    const violations: string[] = [];

    for (const entry of clientEntries) {
      const queue = [entry];
      const visited = new Set<string>();

      while (queue.length > 0) {
        const current = queue.shift();
        if (!current || visited.has(current)) continue;
        visited.add(current);

        const content = readFileSync(current, "utf8");
        for (const pattern of FORBIDDEN_ENV_PATTERNS) {
          if (pattern.test(content)) {
            violations.push(
              `${entry} -> ${current} references forbidden env pattern ${pattern.source}`,
            );
          }
        }

        for (const spec of extractSpecifiers(content)) {
          if (FORBIDDEN_CLIENT_SPECIFIERS.includes(spec)) {
            violations.push(`${entry} -> ${current} imports forbidden specifier ${spec}`);
          }
          const resolved = resolveLocalImport(current, spec);
          if (!resolved) continue;
          if (FORBIDDEN_CLIENT_FILES.has(resolved)) {
            violations.push(`${entry} -> ${current} resolves to forbidden file ${resolved}`);
          }
          if (!visited.has(resolved)) {
            queue.push(resolved);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
