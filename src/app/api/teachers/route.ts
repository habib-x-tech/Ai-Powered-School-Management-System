import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, hashPassword, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.toLowerCase();

  let where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { profile: { name: { contains: search } } },
      { employeeNo: { contains: search } },
    ];
  }

  const rows = await db.teacher.findMany({
    where,
    include: { profile: true, classTeacherOf: true },
    orderBy: { employeeNo: "asc" },
  });

  const items = rows.map(t => ({
    id: t.id,
    employeeNo: t.employeeNo,
    designation: t.designation,
    qualifications: t.qualifications,
    joiningDate: t.joiningDate?.toISOString() ?? null,
    profile: {
      id: t.profile.id,
      email: t.profile.email,
      role: "teacher",
      name: t.profile.name,
      phone: t.profile.phone,
      photo: t.profile.photo,
      status: t.profile.status,
    },
    classTeacherOfId: t.classTeacherOfId,
    classTeacherOfName: t.classTeacherOf?.name ?? null,
  }));

  return Response.json({ items, total: items.length });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("admin");
    const body = await req.json();
    const { name, email, phone, password, employeeNo, designation, qualifications } = body;
    if (!name || !email || !password || !employeeNo) return Response.json({ error: "Missing required fields" }, { status: 400 });

    const existing = await db.profile.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return Response.json({ error: "Email already in use" }, { status: 400 });
    const existingEmp = await db.teacher.findUnique({ where: { employeeNo } });
    if (existingEmp) return Response.json({ error: "Employee number already exists" }, { status: 400 });

    const passwordHash = await hashPassword(password);
    const result = await db.$transaction(async (tx) => {
      const profile = await tx.profile.create({
        data: {
          authUserId: `t-${Date.now()}`,
          email: email.toLowerCase(),
          passwordHash,
          role: "teacher",
          name,
          phone,
          status: "active",
        },
      });
      const teacher = await tx.teacher.create({
        data: { profileId: profile.id, employeeNo, designation, qualifications, joiningDate: new Date() },
      });
      return teacher;
    });
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: "admin", action: "TEACHER_CREATED", entity: "teacher", entityId: result.id, metadata: { name, email, employeeNo } });
    return Response.json({ ok: true, id: result.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
