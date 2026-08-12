import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, hashPassword, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";
import type { StudentView } from "@/types";

export const dynamic = "force-dynamic";

// GET /api/students — list students (admin: all; teacher: assigned classes; student: own only)
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const classId = url.searchParams.get("classId");
  const sectionId = url.searchParams.get("sectionId");
  const search = url.searchParams.get("search")?.toLowerCase();
  const page = parseInt(url.searchParams.get("page") || "1");
  const pageSize = parseInt(url.searchParams.get("pageSize") || "50");

  let where: Record<string, unknown> = {};
  if (classId) where.classId = classId;
  if (sectionId) where.sectionId = sectionId;
  if (search) {
    where.OR = [
      { profile: { name: { contains: search } } },
      { admissionNo: { contains: search } },
      { rollNumber: { contains: search } },
    ];
  }

  if (user.role === "student") {
    // students can only see their own record
    const me = await db.student.findFirst({ where: { profileId: user.uid } });
    if (!me) return Response.json({ items: [], total: 0 });
    return Response.json({ items: [await hydrateStudent(me.id)], total: 1 });
  }

  if (user.role === "teacher") {
    const teacher = await db.teacher.findFirst({ where: { profileId: user.uid } });
    if (!teacher) return Response.json({ items: [], total: 0 });
    // restrict to classes this teacher is assigned to
    const assignments = await db.subjectAssignment.findMany({ where: { teacherId: teacher.id }, select: { classId: true } });
    const classIds = assignments.map(a => a.classId);
    where.classId = classIds.length ? { in: classIds } : "___none___";
  }

  const [total, rows] = await Promise.all([
    db.student.count({ where }),
    db.student.findMany({
      where,
      include: { profile: true, class: true, section: true },
      orderBy: { rollNumber: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const items: StudentView[] = rows.map(s => ({
    id: s.id,
    admissionNo: s.admissionNo,
    rollNumber: s.rollNumber,
    profile: {
      id: s.profile.id,
      email: s.profile.email,
      role: "student",
      name: s.profile.name,
      phone: s.profile.phone,
      photo: s.profile.photo,
      status: s.profile.status,
    },
    classId: s.classId,
    className: s.class.name,
    sectionId: s.sectionId,
    sectionName: s.section?.name ?? null,
    guardianName: s.guardianName,
    guardianPhone: s.guardianPhone,
    guardianEmail: s.guardianEmail,
    dateOfBirth: s.dateOfBirth?.toISOString() ?? null,
    gender: s.gender,
    address: s.address,
    faceEnrolled: s.faceEnrolled,
  }));

  return Response.json({ items, total, page, pageSize });
}

async function hydrateStudent(studentId: string): Promise<StudentView> {
  const s = await db.student.findUniqueOrThrow({ where: { id: studentId }, include: { profile: true, class: true, section: true } });
  return {
    id: s.id,
    admissionNo: s.admissionNo,
    rollNumber: s.rollNumber,
    profile: {
      id: s.profile.id,
      email: s.profile.email,
      role: "student",
      name: s.profile.name,
      phone: s.profile.phone,
      photo: s.profile.photo,
      status: s.profile.status,
    },
    classId: s.classId,
    className: s.class.name,
    sectionId: s.sectionId,
    sectionName: s.section?.name ?? null,
    guardianName: s.guardianName,
    guardianPhone: s.guardianPhone,
    guardianEmail: s.guardianEmail,
    dateOfBirth: s.dateOfBirth?.toISOString() ?? null,
    gender: s.gender,
    address: s.address,
    faceEnrolled: s.faceEnrolled,
  };
}

// POST /api/students — admin creates a new student
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("admin");
    const body = await req.json();
    const { name, email, phone, password, admissionNo, rollNumber, classId, sectionId, guardianName, guardianPhone, guardianEmail, dateOfBirth, gender, address, bloodGroup } = body;

    if (!name || !email || !password || !admissionNo || !classId) {
      return Response.json({ error: "Missing required fields" }, { status: 400 });
    }
    const existing = await db.profile.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return Response.json({ error: "Email already in use" }, { status: 400 });
    const existingAdm = await db.student.findUnique({ where: { admissionNo } });
    if (existingAdm) return Response.json({ error: "Admission number already exists" }, { status: 400 });

    const passwordHash = await hashPassword(password);
    const result = await db.$transaction(async (tx) => {
      const profile = await tx.profile.create({
        data: {
          authUserId: `s-${Date.now()}`,
          email: email.toLowerCase(),
          passwordHash,
          role: "student",
          name,
          phone,
          status: "active",
        },
      });
      const student = await tx.student.create({
        data: {
          profileId: profile.id,
          admissionNo,
          rollNumber: rollNumber || "01",
          classId,
          sectionId: sectionId || null,
          guardianName,
          guardianPhone,
          guardianEmail,
          dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
          gender,
          address,
          bloodGroup,
        },
      });
      const session = await tx.academicSession.findFirst({ where: { isActive: true } });
      if (session) {
        await tx.enrollment.create({
          data: { studentId: student.id, classId, sectionId: sectionId || null, sessionId: session.id },
        });
      }
      return student;
    });

    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: "admin", action: "STUDENT_CREATED", entity: "student", entityId: result.id, metadata: { name, email, admissionNo } });
    return Response.json({ ok: true, id: result.id });
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
