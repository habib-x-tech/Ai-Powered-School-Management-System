import { NextRequest } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { email } = await req.json() as { email?: string };
  if (!email) return Response.json({ error: "Email required" }, { status: 400 });
  const profile = await db.profile.findUnique({ where: { email: email.toLowerCase().trim() } });
  // Always respond with success to avoid account enumeration
  // In production, send an email with a reset link containing a signed token.
  // Here we just acknowledge the request.
  void profile;
  return Response.json({
    ok: true,
    message: "If an account exists for that email, password reset instructions have been sent.",
  });
}
