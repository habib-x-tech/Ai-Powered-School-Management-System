import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) return Response.json({ user: null }, { status: 200 });

  const profile = await db.profile.findUnique({ where: { id: session.uid } });
  if (!profile || profile.status !== "active") {
    return Response.json({ user: null });
  }

  let extra: Record<string, unknown> = {};
  if (profile.role === "student") {
    const s = await db.student.findFirst({
      where: { profileId: profile.id },
      include: { class: true, section: true },
    });
    if (s) {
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
    }
  } else if (profile.role === "teacher") {
    const t = await db.teacher.findFirst({
      where: { profileId: profile.id },
      include: { classTeacherOf: true },
    });
    if (t) {
      extra = {
        teacherId: t.id,
        employeeNo: t.employeeNo,
        designation: t.designation,
        qualifications: t.qualifications,
        classTeacherOfId: t.classTeacherOfId,
        classTeacherOfName: t.classTeacherOf?.name ?? null,
      };
    }
  }

  return Response.json({
    user: {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      name: profile.name,
      phone: profile.phone,
      photo: profile.photo,
      status: profile.status,
      ...extra,
    },
  });
}
