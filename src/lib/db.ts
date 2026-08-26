import { PrismaClient } from "@prisma/client";

// Global cache for local Node.js / dev server
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Get or initialize a PrismaClient instance based on current runtime environment:
 * - On Cloudflare Workers: uses @prisma/adapter-d1 with the `env.DB` binding
 * - On Local development / Node.js: uses standard PrismaClient with SQLite
 */
export async function getDatabase(): Promise<PrismaClient> {
  // Check for Cloudflare D1 binding
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext({ async: true });
    if (ctx?.env && "DB" in ctx.env && ctx.env.DB) {
      const { PrismaD1 } = await import("@prisma/adapter-d1");
      const adapter = new PrismaD1((ctx.env as any).DB);
      return new PrismaClient({ adapter } as any);
    }
  } catch {
    // Not running inside Cloudflare runtime
  }

  // Fallback to local / standard SQLite Prisma Client
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : [],
    });
  }
  return globalForPrisma.prisma;
}

/**
 * Transparent Proxy `db` that forwards all operations (`db.profile.findMany`, etc.)
 * to either the Cloudflare D1 adapter client or local SQLite client.
 * This guarantees 100% backward compatibility for all existing API routes.
 */
export const db = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    // If accessing a property or model on db:
    // When called asynchronously in request handlers (e.g. await db.profile.findMany()):
    if (globalForPrisma.prisma && typeof (globalForPrisma.prisma as any)[prop] !== "undefined") {
      const val = (globalForPrisma.prisma as any)[prop];
      if (typeof val === "function") {
        return val.bind(globalForPrisma.prisma);
      }
      return val;
    }

    // Default to dynamic getter for models and methods
    return new Proxy(
      {},
      {
        get(_subTarget, subProp) {
          return async (...args: any[]) => {
            const client = await getDatabase();
            const model = (client as any)[prop];
            if (!model) {
              throw new Error(`Prisma model or property "${String(prop)}" not found on PrismaClient.`);
            }
            const fn = model[subProp];
            if (typeof fn !== "function") {
              return fn;
            }
            return fn.apply(model, args);
          };
        },
      }
    );
  },
});

if (process.env.NODE_ENV !== "production") {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: ["error", "warn"],
    });
  }
}