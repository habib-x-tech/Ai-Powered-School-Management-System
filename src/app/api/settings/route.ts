import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  await requireRole("admin");
  const settings = await db.schoolSetting.findMany();
  const map: Record<string, string> = {};
  for (const s of settings) map[s.key] = s.value;
  return Response.json({ settings: map });
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole("admin");
    const body = await req.json();
    // body is a partial record of settings
    for (const [key, value] of Object.entries(body)) {
      await db.schoolSetting.upsert({
        where: { key },
        create: { key, value: String(value) },
        update: { value: String(value) },
      });
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
