import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";
import { faceRecognition } from "@/services/face-recognition";

export const dynamic = "force-dynamic";

/**
 * GET /api/attendance
 *   ?classId=...&date=YYYY-MM-DD  → session + per-student status for that day
 *   ?studentId=...&range=month    → student attendance for current month
 *   ?report=class&classId=...&from=...&to=... → aggregated report
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const classId = url.searchParams.get("classId");
  const studentId = url.searchParams.get("studentId");
  const dateStr = url.searchParams.get("date");
  const range = url.searchParams.get("range"); // "month" | "week" | "all"
  const report = url.searchParams.get("report");

  // ---- Class-wise session for a date ----
  const sectionId = url.searchParams.get("sectionId");
  if (classId && dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dayStart = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
    const dayEnd = new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999));

    const sessions = await db.attendanceSession.findMany({
      where: { classId, date: { gte: dayStart, lte: dayEnd } },
      include: { attendance: { include: { student: { include: { profile: true } } } }, teacher: { include: { profile: true } } },
      orderBy: { createdAt: "desc" },
    });

    // Build per-student status map (last session wins per student for that day)
    const studentWhere: { classId: string; sectionId?: string } = { classId };
    if (sectionId) studentWhere.sectionId = sectionId;

    const students = await db.student.findMany({
      where: studentWhere,
      include: { profile: true, section: true },
      orderBy: { rollNumber: "asc" },
    });
    const statusByStudent = new Map<string, { status: string; method: string; confidence: number | null }>();
    for (const s of sessions) {
      for (const a of s.attendance) {
        statusByStudent.set(a.studentId, { status: a.status, method: a.method, confidence: a.confidence });
      }
    }
    return Response.json({
      sessions: sessions.map(s => ({
        id: s.id,
        method: s.method,
        subjectId: s.subjectId,
        teacherName: s.teacher?.profile?.name ?? "Teacher",
        presentCount: s.presentCount,
        totalCount: s.totalCount,
        note: s.note,
        createdAt: s.createdAt,
      })),
      students: students.map(st => ({
        id: st.id,
        rollNumber: st.rollNumber,
        name: st.profile.name,
        sectionName: st.section?.name ?? null,
        photo: st.profile.photo,
        faceEnrolled: st.faceEnrolled,
        status: statusByStudent.get(st.id)?.status ?? "not-marked",
        method: statusByStudent.get(st.id)?.method ?? null,
        confidence: statusByStudent.get(st.id)?.confidence ?? null,
      })),
    });
  }

  // ---- Student personal attendance ----
  // Auto-detect: if a student is calling without studentId, use their own.
  if (studentId || user.role === "student") {
    let effectiveStudentId = studentId;
    if (user.role === "student") {
      const me = await db.student.findFirst({ where: { profileId: user.uid } });
      if (!me) return Response.json({ error: "Student profile not found" }, { status: 404 });
      // Students can only query their own attendance
      if (studentId && me.id !== studentId) return Response.json({ error: "Forbidden" }, { status: 403 });
      effectiveStudentId = me.id;
    }
    const now = new Date();
    let from: Date | undefined;
    let to: Date | undefined;
    if (range === "month") {
      from = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
      to = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999));
    } else if (range === "week") {
      from = new Date(now.getTime() - 7 * 86400000);
      to = now;
    }
    const where: Record<string, unknown> = { studentId: effectiveStudentId };
    if (from && to) where.date = { gte: from, lte: to };

    const records = await db.attendance.findMany({
      where,
      orderBy: { date: "desc" },
      include: { session: { include: { teacher: { include: { profile: true } } } } },
    });

    const total = records.length;
    const present = records.filter(r => r.status === "present").length;
    const absent = records.filter(r => r.status === "absent").length;
    const late = records.filter(r => r.status === "late").length;
    const percentage = total === 0 ? 0 : Math.round((present / total) * 100);

    // Subject-wise attendance
    const subjectMap = new Map<string, { subjectId: string; present: number; total: number }>();
    for (const r of records) {
      const sid = r.session?.subjectId ?? "general";
      const e = subjectMap.get(sid) || { subjectId: sid, present: 0, total: 0 };
      e.total++;
      if (r.status === "present") e.present++;
      subjectMap.set(sid, e);
    }
    const validSubjectIds = Array.from(subjectMap.keys()).filter(id => id !== "general");
    const subjects = validSubjectIds.length > 0 ? await db.subject.findMany({ where: { id: { in: validSubjectIds } } }) : [];
    const subjectWise = Array.from(subjectMap.values()).map(e => ({
      subjectName: e.subjectId === "general" ? "General / Homeroom" : (subjects.find(s => s.id === e.subjectId)?.name ?? "General"),
      present: e.present,
      total: e.total,
      percentage: e.total ? Math.round((e.present / e.total) * 100) : 0,
    }));

    return Response.json({
      total, present, absent, late, percentage,
      subjectWise,
      records: records.map(r => ({
        id: r.id,
        date: r.date.toISOString(),
        status: r.status,
        method: r.method,
        confidence: r.confidence,
        subjectId: r.session?.subjectId ?? null,
      })),
    });
  }

  // ---- Aggregated report (Class or All Classes) ----
  if (report === "class") {
    const fromStr = url.searchParams.get("from");
    const toStr = url.searchParams.get("to");
    const from = fromStr ? new Date(fromStr) : new Date(Date.now() - 30 * 86400000);
    const to = toStr ? new Date(toStr) : new Date();
    to.setHours(23, 59, 59, 999);

    const studentWhere: Record<string, unknown> = {};
    if (classId) studentWhere.classId = classId;

    const students = await db.student.findMany({
      where: studentWhere,
      include: { profile: true, section: true, class: true },
      orderBy: [{ classId: "asc" }, { rollNumber: "asc" }],
    });
    const rows = await Promise.all(students.map(async s => {
      const records = await db.attendance.findMany({
        where: { studentId: s.id, date: { gte: from, lte: to } },
      });
      const total = records.length;
      const present = records.filter(r => r.status === "present").length;
      const absent = records.filter(r => r.status === "absent").length;
      return {
        id: s.id,
        rollNumber: s.rollNumber,
        name: s.profile.name,
        section: s.section?.name ?? null,
        className: s.class?.name ?? "",
        total,
        present,
        absent: total > 0 ? (total - present) : 0,
        percentage: total ? Math.round((present / total) * 100) : 0,
      };
    }));
    return Response.json({ from: from.toISOString(), to: to.toISOString(), items: rows });
  }

  // ---- Teacher's recent sessions ----
  if (user.role === "teacher") {
    const teacher = await db.teacher.findFirst({ where: { profileId: user.uid } });
    if (!teacher) return Response.json({ items: [] });
    const sessions = await db.attendanceSession.findMany({
      where: { teacherId: teacher.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { class: true, _count: { select: { attendance: true } } },
    });
    return Response.json({
      items: sessions.map(s => ({
        id: s.id,
        classId: s.classId,
        className: s.class.name,
        date: s.date.toISOString(),
        method: s.method,
        presentCount: s.presentCount,
        totalCount: s.totalCount,
      })),
    });
  }

  // ---- Admin: recent sessions across all classes ----
  const sessions = await db.attendanceSession.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { class: true, teacher: { include: { profile: true } } },
  });
  return Response.json({
    items: sessions.map(s => ({
      id: s.id,
      classId: s.classId,
      className: s.class.name,
      date: s.date.toISOString(),
      method: s.method,
      teacherName: s.teacher?.profile?.name ?? "Teacher",
      presentCount: s.presentCount,
      totalCount: s.totalCount,
    })),
  });
}

/**
 * POST /api/attendance
 * Body:
 *  { classId, sectionId?, subjectId?, date, method, records: [{ studentId, status, confidence? }] }
 *  OR
 *  { classId, sectionId?, subjectId?, date, method: "photo"|"camera", imageData, gallery?: [...] }
 *    → returns detected matches; client must call again with method + records to confirm
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const body = await req.json();
    const { classId, sectionId, subjectId, date, method, records, imageData, action } = body;

    let teacher: { id: string } | null = null;
    if (user.role === "teacher") {
      teacher = await db.teacher.findFirst({ where: { profileId: user.uid } });
    }
    if (!teacher && classId) {
      const cls = await db.class.findUnique({ where: { id: classId }, include: { teacher: true } });
      teacher = cls?.teacher || await db.teacher.findFirst();
    } else if (!teacher) {
      teacher = await db.teacher.findFirst();
    }
    if (!teacher) return Response.json({ error: "Teacher profile missing" }, { status: 400 });

    // --- AI detect path (photo/camera): return matches for teacher confirmation ---
    if ((method === "photo" || method === "camera") && imageData && (action === "detect" || body.action_type === "detect")) {
      const students = await db.student.findMany({
        where: { classId, faceEnrolled: true },
        include: { profile: true, faceProfiles: true },
      });
      // Build gallery with pre-computed embeddings (preferred) — fall back to imagePath
      const gallery = students.flatMap(s => {
        return s.faceProfiles
          .filter(fp => fp.isActive && fp.imageData)
          .map(fp => {
            let embedding: number[] | undefined;
            if (fp.embedding && fp.embedding !== "[1.0]" && fp.embedding.length > 20) {
              try {
                embedding = JSON.parse(fp.embedding);
              } catch {
                embedding = undefined;
              }
            }
            return {
              studentId: s.id,
              studentName: s.profile.name,
              imagePath: fp.imageData,
              embedding,
            };
          });
      });
      const withEmbeddings = gallery.filter(g => g.embedding).length;
      console.log(`[Attendance] Detect: gallery has ${gallery.length} enrolled photos from ${students.length} students (${withEmbeddings} with pre-computed embeddings)`);
      const result = await faceRecognition.processClassroomImage(imageData, gallery);
      return Response.json({
        detections: result.detections.map((d, i) => ({
          faceIndex: i,
          confidence: d.confidence,
          bbox: d.bbox,
        })),
        matches: result.matches.map(m => ({
          studentId: m.studentId,
          studentName: m.studentName,
          confidence: m.confidence,
          distance: m.distance,
          faceIndex: m.faceIndex,
        })),
        unmatched: result.unmatched,
        faceCount: result.faceCount,
        description: result.description,
        enrolled: students.map(s => ({ id: s.id, name: s.profile.name, rollNumber: s.rollNumber })),
        note: "AI predictions are advisory only — teacher confirmation required before saving.",
      });
    }

    // --- Save path ---
    if (!classId || !date || !records || !Array.isArray(records)) {
      return Response.json({ error: "Missing required fields" }, { status: 400 });
    }

    const dateStr = String(date).slice(0, 10);
    const [y, m, d] = dateStr.includes("-") ? dateStr.split("-").map(Number) : [new Date(date).getFullYear(), new Date(date).getMonth() + 1, new Date(date).getDate()];
    const dayStart = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
    const dayEnd = new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999));
    const recordDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0, 0));

    // Delete prior sessions for same class+subject+date if exists (or create new)
    const existing = await db.attendanceSession.findFirst({
      where: { classId, date: { gte: dayStart, lte: dayEnd }, subjectId: subjectId ?? null },
    });

    const presentCount = records.filter((r: { status: string }) => r.status === "present").length;
    const totalCount = records.length;

    let sessionId: string;
    if (existing) {
      await db.attendance.deleteMany({ where: { sessionId: existing.id } });
      await db.attendanceSession.update({
        where: { id: existing.id },
        data: {
          method: method || "manual",
          subjectId: subjectId ?? null,
          sectionId: sectionId ?? null,
          teacherId: teacher.id,
          date: recordDate,
          presentCount,
          totalCount,
        },
      });
      sessionId = existing.id;
    } else {
      const newSession = await db.attendanceSession.create({
        data: {
          classId,
          sectionId: sectionId ?? null,
          subjectId: subjectId ?? null,
          teacherId: teacher.id,
          date: recordDate,
          method: method || "manual",
          presentCount,
          totalCount,
        },
      });
      sessionId = newSession.id;
    }

    await db.attendance.createMany({
      data: records.map((r: { studentId: string; status: string; confidence?: number }) => ({
        studentId: r.studentId,
        sessionId,
        classId,
        date: recordDate,
        status: r.status,
        method: method || "manual",
        confidence: r.confidence ?? null,
        teacherConfirmed: true,
      })),
    });

    await logAudit({
      actorId: user.uid,
      actorName: user.name,
      actorRole: user.role,
      action: "ATTENDANCE_SAVED",
      entity: "attendance",
      entityId: sessionId,
      metadata: { classId, method, presentCount, totalCount },
    });

    return Response.json({ ok: true, sessionId, presentCount, totalCount });
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
