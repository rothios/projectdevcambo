import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, members, servers, InsertMember, InsertServer } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ─── Members Queries ─────────────────────────────────────────────────────────

export async function createMember(member: InsertMember) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  await db.insert(members).values(member);
}

export async function getAllMembers() {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  return await db.select().from(members);
}

export async function getMemberByEmail(email: string) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  const result = await db.select().from(members).where(eq(members.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getMemberByAccessKey(accessKey: string) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  const result = await db.select().from(members).where(eq(members.accessKey, accessKey)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function deleteMember(id: string) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  await db.delete(members).where(eq(members.id, id));
}

export async function updateMemberExpiry(id: string, expiry: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  await db.update(members).set({ expiry }).where(eq(members.id, id));
}

// ─── Servers Queries ─────────────────────────────────────────────────────────

export async function createServer(server: InsertServer) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  await db.insert(servers).values(server);
}

export async function getAllServers() {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  return await db.select().from(servers);
}

export async function getServerById(id: string) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  const result = await db.select().from(servers).where(eq(servers.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateServer(id: string, data: Partial<InsertServer>) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  await db.update(servers).set(data).where(eq(servers.id, id));
}

export async function deleteServer(id: string) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  await db.delete(servers).where(eq(servers.id, id));
}
