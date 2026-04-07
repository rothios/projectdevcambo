import { describe, expect, it, beforeEach, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

// Mock the database module
vi.mock("./db", () => ({
  createMember: vi.fn(),
  getAllMembers: vi.fn(),
  getMemberByEmail: vi.fn(),
  getMemberByAccessKey: vi.fn(),
  deleteMember: vi.fn(),
  updateMemberExpiry: vi.fn(),
  createServer: vi.fn(),
  getAllServers: vi.fn(),
  getServerById: vi.fn(),
  updateServer: vi.fn(),
  deleteServer: vi.fn(),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("members router", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists all members", async () => {
    const mockMembers = [
      {
        id: "member_1",
        email: "user1@example.com",
        accessKey: "ROYAL-12345",
        expiry: Date.now() + 86400000,
        createdAt: new Date(),
        role: "member" as const,
      },
      {
        id: "member_2",
        email: "user2@example.com",
        accessKey: "ROYAL-67890",
        expiry: Date.now() + 172800000,
        createdAt: new Date(),
        role: "member" as const,
      },
    ];

    vi.mocked(db.getAllMembers).mockResolvedValue(mockMembers);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.members.list();

    expect(result).toEqual(mockMembers);
    expect(db.getAllMembers).toHaveBeenCalled();
  });

  it("invites a new member with generated access key", async () => {
    vi.mocked(db.getMemberByEmail).mockResolvedValue(undefined);
    vi.mocked(db.createMember).mockResolvedValue(undefined);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.members.invite({
      email: "newuser@example.com",
      expiryDays: 30,
    });

    expect(result.accessKey).toMatch(/^ROYAL-\d{5}$/);
    expect(result.memberId).toBeDefined();
    expect(db.getMemberByEmail).toHaveBeenCalledWith("newuser@example.com");
    expect(db.createMember).toHaveBeenCalled();

    const createCall = vi.mocked(db.createMember).mock.calls[0]?.[0];
    expect(createCall?.email).toBe("newuser@example.com");
    expect(createCall?.accessKey).toMatch(/^ROYAL-\d{5}$/);
    expect(createCall?.role).toBe("member");
  });

  it("prevents inviting existing member", async () => {
    const existingMember = {
      id: "member_1",
      email: "existing@example.com",
      accessKey: "ROYAL-12345",
      expiry: Date.now() + 86400000,
      createdAt: new Date(),
      role: "member" as const,
    };

    vi.mocked(db.getMemberByEmail).mockResolvedValue(existingMember);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.members.invite({
        email: "existing@example.com",
        expiryDays: 30,
      })
    ).rejects.toThrow("Member already exists");
  });

  it("deletes a member", async () => {
    vi.mocked(db.deleteMember).mockResolvedValue(undefined);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.members.delete({ id: "member_1" });

    expect(result).toEqual({ success: true });
    expect(db.deleteMember).toHaveBeenCalledWith("member_1");
  });

  it("updates member expiry", async () => {
    vi.mocked(db.updateMemberExpiry).mockResolvedValue(undefined);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.members.updateExpiry({
      id: "member_1",
      expiryDays: 60,
    });

    expect(result).toEqual({ success: true });
    expect(db.updateMemberExpiry).toHaveBeenCalled();

    const updateCall = vi.mocked(db.updateMemberExpiry).mock.calls[0];
    expect(updateCall?.[0]).toBe("member_1");
    // Verify expiry is roughly 60 days from now
    const expiryTime = updateCall?.[1];
    const expectedTime = Date.now() + 60 * 86400000;
    expect(expiryTime).toBeGreaterThan(expectedTime - 1000);
    expect(expiryTime).toBeLessThan(expectedTime + 1000);
  });
});

describe("servers router", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists all servers", async () => {
    const mockServers = [
      {
        id: "server_1",
        name: "V2-Metfone",
        link: "vless://config-link",
        category: "metfone",
        icon: "https://example.com/icon.png",
        status: "active",
        createdAt: new Date(),
      },
      {
        id: "server_2",
        name: "V2-Smart",
        link: "vless://config-link-2",
        category: "smart",
        icon: "https://example.com/icon2.png",
        status: "active",
        createdAt: new Date(),
      },
    ];

    vi.mocked(db.getAllServers).mockResolvedValue(mockServers);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.servers.list();

    expect(result).toEqual(mockServers);
    expect(db.getAllServers).toHaveBeenCalled();
  });

  it("creates a new server", async () => {
    vi.mocked(db.createServer).mockResolvedValue(undefined);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.servers.create({
      name: "New Server",
      link: "vless://new-config",
      category: "test",
      icon: "https://example.com/icon.png",
    });

    expect(result.serverId).toBeDefined();
    expect(db.createServer).toHaveBeenCalled();

    const createCall = vi.mocked(db.createServer).mock.calls[0]?.[0];
    expect(createCall?.name).toBe("New Server");
    expect(createCall?.link).toBe("vless://new-config");
    expect(createCall?.status).toBe("active");
  });

  it("updates a server", async () => {
    vi.mocked(db.updateServer).mockResolvedValue(undefined);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.servers.update({
      id: "server_1",
      name: "Updated Server",
      link: "vless://updated-config",
    });

    expect(result).toEqual({ success: true });
    expect(db.updateServer).toHaveBeenCalledWith("server_1", {
      name: "Updated Server",
      link: "vless://updated-config",
    });
  });

  it("deletes a server", async () => {
    vi.mocked(db.deleteServer).mockResolvedValue(undefined);

    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.servers.delete({ id: "server_1" });

    expect(result).toEqual({ success: true });
    expect(db.deleteServer).toHaveBeenCalledWith("server_1");
  });
});
