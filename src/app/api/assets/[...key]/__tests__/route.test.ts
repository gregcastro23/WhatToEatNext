const mockSend = jest.fn();

jest.mock("@aws-sdk/client-s3", () => ({
  S3Client: jest.fn(() => ({ send: mockSend })),
  GetObjectCommand: jest.fn((input: { Bucket: string; Key: string }) => ({ input })),
}));

import { GET } from "../route";

function makeBody(bytes: Uint8Array) {
  return {
    transformToByteArray: async () => bytes,
  };
}

function makeRequest(parts: string[]): [Request, { params: Promise<{ key: string[] }> }] {
  return [
    new Request(`http://localhost/api/assets/${parts.join("/")}`),
    { params: Promise.resolve({ key: parts }) },
  ];
}

describe("GET /api/assets/[...key]", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      CLOUDFLARE_ACCOUNT_ID: "acct-test",
      R2_ACCESS_KEY_ID: "key-test",
      R2_SECRET_ACCESS_KEY: "secret-test",
      R2_BUCKET_NAME: "bucket-test",
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("prefers the .webp sibling when a .png asset is requested", async () => {
    const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3]);
    mockSend.mockResolvedValueOnce({
      ContentType: "image/webp",
      Body: makeBody(webpBytes),
    });

    const [req, ctx] = makeRequest(["ingredients", "garlic.png"]);
    const res = await GET(req, ctx);

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/webp");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
    expect(mockSend).toHaveBeenCalledTimes(1);
    expect(mockSend.mock.calls[0]?.[0]).toEqual({
      input: { Bucket: "bucket-test", Key: "ingredients/garlic.webp" },
    });
  });

  it("falls back to the legacy .png object when .webp sibling is missing in R2", async () => {
    const notFoundErr = Object.assign(new Error("NoSuchKey"), {
      name: "NoSuchKey",
      $metadata: { httpStatusCode: 404 },
    });
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1]);
    mockSend.mockRejectedValueOnce(notFoundErr).mockResolvedValueOnce({
      ContentType: "image/png",
      Body: makeBody(pngBytes),
    });

    const [req, ctx] = makeRequest(["ingredients", "legacy.png"]);
    const res = await GET(req, ctx);

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Cache-Control")).toContain("max-age=604800");
    expect(mockSend).toHaveBeenCalledTimes(2);
    expect(mockSend.mock.calls[1]?.[0]).toEqual({
      input: { Bucket: "bucket-test", Key: "ingredients/legacy.png" },
    });
  });

  it("serves direct .webp requests with immutable cache headers", async () => {
    const webpBytes = new Uint8Array([1, 2, 3, 4]);
    mockSend.mockResolvedValueOnce({
      Body: makeBody(webpBytes),
    });

    const [req, ctx] = makeRequest(["recipes", "1234.webp"]);
    const res = await GET(req, ctx);

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/webp");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
  });

  it("rejects path traversal and empty keys with 400", async () => {
    const [reqTraversal, ctxTraversal] = makeRequest(["ingredients", "..", "secret.webp"]);
    const resTraversal = await GET(reqTraversal, ctxTraversal);
    expect(resTraversal.status).toBe(400);

    const [reqLeadingSlash, ctxLeadingSlash] = makeRequest(["/etc", "passwd"]);
    const resLeadingSlash = await GET(reqLeadingSlash, ctxLeadingSlash);
    expect(resLeadingSlash.status).toBe(400);

    const [reqEmpty, ctxEmpty] = makeRequest([]);
    const resEmpty = await GET(reqEmpty, ctxEmpty);
    expect(resEmpty.status).toBe(400);
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("returns 502 on non-404 R2 upstream failures", async () => {
    mockSend.mockRejectedValueOnce(new Error("R2 connection reset"));

    const [req, ctx] = makeRequest(["ingredients", "garlic.png"]);
    const res = await GET(req, ctx);

    expect(res.status).toBe(502);
  });
});
