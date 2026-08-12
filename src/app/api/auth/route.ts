import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword, setSessionCookie, clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body as { email?: string; password?: string };
    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }
    const profile = await db.profile.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!profile || profile.status !== "active") {
      return Response.json({ error: "Invalid credentials or account inactive" }, { status: 401 });
    }
    const ok = await verifyPassword(password, profile.passwordHash);
    if (!ok) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }
    await db.profile.update({ where: { id: profile.id }, data: { lastLoginAt: new Date() } });
    await setSessionCookie({
      uid: profile.id,
      email: profile.email,
      role: profile.role as "student" | "teacher" | "admin",
      name: profile.name,
    });
    await logAudit({ actorId: profile.id, actorName: profile.name, actorRole: profile.role, action: "LOGIN", entity: "auth", entityId: profile.id, ipAddress: req.headers.get("x-forwarded-for") || undefined });
    return Response.json({
      user: {
        id: profile.id,
        email: profile.email,
        role: profile.role,
        name: profile.name,
        phone: profile.phone,
        photo: profile.photo,
        status: profile.status,
      },
    });
  } catch (e) {
    console.error("login error", e);
    return Response.json({ error: "Login failed" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const u = await getCurrentUser();
    if (u) {
      await logAudit({ actorId: u.uid, actorName: u.name, actorRole: u.role, action: "LOGOUT", entity: "auth", entityId: u.uid });
    }
    await clearSessionCookie();
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: "Logout failed" }, { status: 500 });
  }
}

export async function GET() {
  // Returns current session user (or null)
  // Implemented in /api/auth/me — but support GET here for convenience
  return Response.json({ ok: true });
}
