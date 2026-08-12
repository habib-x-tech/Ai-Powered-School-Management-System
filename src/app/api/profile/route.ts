import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET /api/profile — current user profile + role-specific data */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await db.profile.findUniqueOrThrow({ where: { id: user.uid } });
  let extra: Record<string, unknown> = {};
  if (profile.role === "student") {
    const s = await db.student.findFirstOrThrow({
      where: { profileId: profile.id },
      include: { class: true, section: true },
    });
    extra = {
      studentId: s.id,
      admissionNo: s.admissionNo,
      rollNumber: s.rollNumber,
      classId: s.classId,
      className: s.class.name,
      sectionId: s.sectionId,
      sectionName: s.section?.name ?? null,
      guardianName: s.guardianName,
      guardianPhone: s.guardianPhone,
      guardianEmail: s.guardianEmail,
      dateOfBirth: s.dateOfBirth,
      gender: s.gender,
      address: s.address,
      bloodGroup: s.bloodGroup,
      faceEnrolled: s.faceEnrolled,
    };
  } else if (profile.role === "teacher") {
    const t = await db.teacher.findFirstOrThrow({
      where: { profileId: profile.id },
      include: { classTeacherOf: true },
    });
    extra = {
      teacherId: t.id,
      employeeNo: t.employeeNo,
      designation: t.designation,
      qualifications: t.qualifications,
      joiningDate: t.joiningDate,
      classTeacherOfId: t.classTeacherOfId,
      classTeacherOfName: t.classTeacherOf?.name ?? null,
    };
  }

  return Response.json({
    profile: {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      name: profile.name,
      phone: profile.phone,
      photo: profile.photo,
      status: profile.status,
      lastLoginAt: profile.lastLoginAt,
      createdAt: profile.createdAt,
      ...extra,
    },
  });
}

/** PATCH /api/profile — update name, phone, photo */
export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { name, phone, photo } = body;
  const updated = await db.profile.update({
    where: { id: user.uid },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(phone !== undefined ? { phone } : {}),
      ...(photo !== undefined ? { photo } : {}),
    },
  });
  return Response.json({ ok: true, profile: { id: updated.id, name: updated.name, phone: updated.phone, photo: updated.photo } });
}
