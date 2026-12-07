/**
 * @jest-environment node
 *
 * Admin access comes from the allow-list, never from the text of an address,
 * and a stored admin role counts only for an allowlisted address.
 */
import { NextRequest } from "next/server";
import { ADMIN_EMAILS } from "@/lib/auth/adminEmails";

type Callback = (params: Record<string, unknown>) => unknown;
interface CapturedCallbacks {
  session: Callback;
  jwt: Callback;
}

let mockCallbacks: CapturedCallbacks | null = null;
const isCaptured = (value: unknown): value is { callbacks: CapturedCallbacks } =>
  typeof value === "object" && value !== null && "callbacks" in value;

jest.mock("next-auth", () => ({
  __esModule: true,
  default: (options: unknown) => {
    if (isCaptured(options)) mockCallbacks = options.callbacks;
    return { handlers: {}, signIn: jest.fn(), signOut: jest.fn(), auth: jest.fn() };
  },
}));
jest.mock("next-auth/providers/google", () => ({
  __esModule: true,
  default: () => ({ id: "google", name: "Google", type: "oauth" }),
}));
jest.mock("jose", () => ({
  jwtVerify: jest.fn(),
  errors: {
    JWTExpired: class extends Error {},
    JWSInvalid: class extends Error {},
    JWTInvalid: class extends Error {},
  },
}));
jest.mock("@/services/authEventsService", () => ({ logAuthEvent: async () => {} }));
jest.mock("@/lib/database", () => ({ executeQuery: async () => ({ rows: [] }) }));

const mockGetUserByEmail = jest.fn();
jest.mock("@/services/userDatabaseService", () => ({
  userDatabase: {
    getUserByEmail: (email: string) => mockGetUserByEmail(email),
    createUser: jest.fn(),
    updateUserRole: jest.fn(),
  },
}));

import { jwtVerify } from "jose";
import "../auth";
import {
  __resetValidateRequestTestLoaders,
  __setValidateRequestTestLoaders,
  getDatabaseUserFromRequest,
  validateAdminRequest,
  validateRequest,
} from "../validateRequest";

const ALLOWLISTED = ADMIN_EMAILS.at(-1) ?? "";
const OFF_LIST = "kitchen.admin@example.com";

function callbacks(): CapturedCallbacks {
  if (!mockCallbacks) throw new Error("NextAuth was not configured");
  return mockCallbacks;
}

const sessionFor = async (email: string, role: string): Promise<unknown> =>
  callbacks().session({ session: { user: {} }, token: { userId: "u1", email, role } });

describe("the session callback", () => {
  it("drops the admin role for an address off the allow-list", async () => {
    expect(await sessionFor(OFF_LIST, "admin")).toMatchObject({ user: { role: "user" } });
  });

  it("keeps the admin role for an allowlisted address, in any case", async () => {
    expect(await sessionFor(ALLOWLISTED.toUpperCase(), "admin")).toMatchObject({ user: { role: "admin" } });
  });

  it("does not grant a role the token lacks", async () => {
    expect(await sessionFor(ALLOWLISTED, "user")).toMatchObject({ user: { role: "user" } });
  });
});

describe("signing in with a stored admin role", () => {
  let signIns = 0;
  const tokenAfterSignIn = async (email: string): Promise<unknown> => {
    signIns += 1;
    // A fresh address per sign-in keeps the short-lived user cache out of the way.
    const address = email.replace("@", `+${signIns}@`);
    mockGetUserByEmail.mockResolvedValue({
      id: "u1", email, roles: ["admin", "user"], profile: { onboardingComplete: true },
    });
    return callbacks().jwt({ token: { email: address }, user: { email: address }, trigger: "signIn" });
  };

  it("issues an ordinary session for an address off the allow-list", async () => {
    expect(await tokenAfterSignIn(OFF_LIST)).toMatchObject({ role: "user" });
  });

  it("issues an admin session for an allowlisted address", async () => {
    expect(await tokenAfterSignIn(ALLOWLISTED)).toMatchObject({ role: "admin" });
  });
});

describe("request validation", () => {
  const auth = jest.fn();
  const userDb = {
    getUserById: jest.fn(),
    getUserByEmail: jest.fn(),
    createUser: jest.fn(),
    isUserActiveById: jest.fn(),
  };
  const request = (headers: Record<string, string> = {}) =>
    new NextRequest("http://localhost/api/anything", { headers });
  const rolesOf = async (headers: Record<string, string> = {}): Promise<unknown> => {
    const result = await validateRequest(request(headers));
    return "user" in result ? result.user.roles : null;
  };
  const previousSecret = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = "unit-test-only-value";
  });
  afterAll(() => {
    process.env.JWT_SECRET = previousSecret;
  });
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
    __setValidateRequestTestLoaders({
      authLoader: async () => auth,
      userDatabaseLoader: async () => userDb,
    });
  });
  afterEach(() => {
    __resetValidateRequestTestLoaders();
    jest.restoreAllMocks();
  });

  it.each([
    [OFF_LIST, ["user"]],
    [ALLOWLISTED, ["admin", "user"]],
  ])("gives an admin session for %s the roles %j", async (email, roles) => {
    auth.mockResolvedValue({ user: { id: "u1", email, role: "admin" } });
    expect(await rolesOf()).toEqual(roles);
  });

  it("drops the admin role a token claims for an address off the allow-list", async () => {
    auth.mockResolvedValue(null);
    userDb.isUserActiveById.mockResolvedValue(true);
    jest.mocked(jwtVerify).mockResolvedValue({
      payload: { userId: "u1", email: OFF_LIST, roles: ["admin", "user"] },
      protectedHeader: { alg: "HS256" },
      key: new Uint8Array(),
    });
    expect(await rolesOf({ authorization: "Bearer test" })).toEqual(["user"]);
    const admin = await validateAdminRequest(request({ authorization: "Bearer test" }));
    expect("error" in admin && admin.error.status).toBe(403);
  });

  it.each([
    [OFF_LIST, ["user"]],
    ["admin@example.com", ["user"]],
    [ALLOWLISTED, ["admin", "user"]],
  ])("creates a missing account for %s with the roles %j", async (email, roles) => {
    auth.mockResolvedValue({ user: { id: "oauth-sub", email, name: "Cook" } });
    userDb.getUserById.mockResolvedValue(null);
    userDb.getUserByEmail.mockResolvedValue(null);
    userDb.createUser.mockResolvedValue({ id: "created" });
    await getDatabaseUserFromRequest(request());
    expect(userDb.createUser).toHaveBeenCalledWith(expect.objectContaining({ email, roles }));
  });
});
