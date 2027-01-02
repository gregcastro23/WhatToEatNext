/**
 * @file src/lib/security/__tests__/sanitizeSecretsText.test.ts
 */

import {
  sanitizeSecrets,
  sanitizeSecretsText,
  sanitizeUrlForTelemetry,
} from "../sanitizeSecretsText";

describe("sanitizeSecretsText", (): void => {
  it("scrubs known API key prefixes, JWTs, headers, URL params, and env assignments", (): void => {
    const sample = [
      "apikey_AbCdEf1234567890xyz",
      "sk-ant-api03-secretvalue12345",
      "sk-proj-anothersecret12345",
      "sk-live1234567890abcdef",
      "AIzaSyDummyKeyValue1234567890ab",
      "ghp_1234567890abcdefghijklmnop",
      "Authorization: Bearer super_secret_header_token",
      "token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123def456",
      "DATABASE_URL=postgres://admin:pass@db.internal:5432/wten",
      "INTERNAL_API_SECRET=my_super_secret_env_value",
      "https://alchm.kitchen/api/foo?token=secret123&api_key=abc987&tab=home",
    ].join("\n");

    const res = sanitizeSecretsText(sample);
    expect(res.scrubbedCount).toBeGreaterThanOrEqual(10);
    expect(res.text).not.toContain("apikey_AbCdEf");
    expect(res.text).not.toContain("sk-ant-api03");
    expect(res.text).not.toContain("sk-proj-another");
    expect(res.text).not.toContain("sk-live12345");
    expect(res.text).not.toContain("AIzaSyDummyKey");
    expect(res.text).not.toContain("ghp_1234567890");
    expect(res.text).not.toContain("super_secret_header_token");
    expect(res.text).not.toContain("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9");
    expect(res.text).not.toContain("postgres://admin:pass");
    expect(res.text).not.toContain("my_super_secret_env_value");
    expect(res.text).not.toContain("secret123");
    expect(res.text).not.toContain("abc987");
    expect(res.text).toContain("tab=home");
    expect(res.text).toContain("[REDACTED]");
  });

  it("preserves git SHAs, SHA-256 seals, Solana pubkeys, and long code identifiers", (): void => {
    const gitSha = "d8be6d30eb3700d90ce71614b886e726a3afdde3";
    const sealHash = "bb200ba7995615de86b586ca915a341a200896c589855e8d33e0fd002ff9d287";
    const solanaKey = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
    const longSymbol = "handleVeryLongComponentRenderLifecycleCallbackName";
    const snakeId = "fbd_3d_natal_transit_and_aspect_filaments";

    const res = sanitizeSecretsText(`${gitSha} ${sealHash} ${solanaKey} ${longSymbol} ${snakeId}`);
    expect(res.scrubbedCount).toBe(0);
    expect(res.text).toContain(gitSha);
    expect(res.text).toContain(sealHash);
    expect(res.text).toContain(solanaKey);
    expect(res.text).toContain(longSymbol);
    expect(res.text).toContain(snakeId);
  });

  it("scrubs URL userinfo credentials and sensitive query params", (): void => {
    const res = sanitizeUrlForTelemetry(
      "https://operator:pw123@alchm.kitchen/api/experiments?access_token=tok_abc&page=2",
    );
    expect(res.scrubbedCount).toBeGreaterThanOrEqual(2);
    expect(res.text).not.toContain("operator:pw123");
    expect(res.text).not.toContain("tok_abc");
    expect(res.text).toContain("access_token=[REDACTED]");
    expect(res.text).toContain("page=2");
  });

  it("supports maxLength cap via sanitizeSecrets helper", (): void => {
    const output = sanitizeSecrets("hello world ".repeat(20), 25);
    expect(output.length).toBeLessThanOrEqual(25);
  });
});
