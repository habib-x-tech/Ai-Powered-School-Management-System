import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { token, email, password } = await req.json() as { token?: string; email?: string; password?: string };
    if (!email || !password) return Response.json({ error: "Email and new password are required" }, { status: 400 });
    if (password.length < 6) return Response.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    // In production, validate `token` (signed JWT) before allowing the reset.
    void token;
    const profile = await db.profile.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!profile) return Response.json({ error: "Account not found" }, { status: 404 });
    const passwordHash = await hashPassword(password);
    await db.profile.update({ where: { id: profile.id }, data: { passwordHash } });
    await logAudit({ actorId: profile.id, actorName: profile.name, actorRole: profile.role, action: "PASSWORD_RESET", entity: "auth", entityId: profile.id });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: "Reset failed" }, { status: 500 });
  }
}
