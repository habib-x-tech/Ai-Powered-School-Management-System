import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { getAttendanceThreshold } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * GET /api/dashboard
 * Returns role-specific dashboard summary: stats, charts, recent activity
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  if (user.role === "admin") return adminDashboard();
  if (user.role === "teacher") return teacherDashboard(user.uid);
  return studentDashboard(user.uid);
}

async function adminDashboard() {
  const [studentCount, teacherCount, classCount, todaySessions, upcomingExams, pendingAnswerSheets, syllabusItems, recentAudits, recentAttendance, allClasses] = await Promise.all([
    db.student.count(),
    db.teacher.count(),
    db.class.count(),
    db.attendanceSession.findMany({
      where: { date: { gte: new Date(new Date().setHours(0, 0, 0, 0)), lte: new Date(new Date().setHours(23, 59, 59, 999)) } },
      include: { class: true },
    }),
    db.exam.findMany({ where: { startDate: { gte: new Date() } }, orderBy: { startDate: "asc" }, take: 5, include: { class: true } }),
    db.answerSheet.count({ where: { status: "pending" } }),
    db.syllabus.findMany({ include: { chapters: true, subject: true, class: true } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.attendanceSession.findMany({ orderBy: { createdAt: "desc" }, take: 14, include: { class: true, teacher: { include: { profile: true } } } }),
    db.class.findMany({ orderBy: { numeric: "asc" } }),
  ]);

  // Attendance trend last 7 days
  const trend: { date: string; present: number; total: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0);
    const next = new Date(d); next.setDate(d.getDate() + 1);
    const sessions = await db.attendanceSession.findMany({ where: { date: { gte: d, lt: next } } });
    const present = sessions.reduce((s, x) => s + x.presentCount, 0);
    const total = sessions.reduce((s, x) => s + x.totalCount, 0);
    trend.push({ date: d.toISOString(), present, total });
  }

  const syllabusProgress = syllabusItems.length === 0 ? 0 : Math.round(
    syllabusItems.reduce((acc, s) => {
      const total = s.chapters.length;
      const done = s.chapters.filter(c => c.status === "completed").length;
      return acc + (total === 0 ? 0 : done / total);
    }, 0) / syllabusItems.length * 100
  );

  // Class performance
  const classPerf = await Promise.all(allClasses.map(async c => {
    const results = await db.result.findMany({ where: { exam: { classId: c.id }, published: true } });
    const avg = results.length ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length) : 0;
    return { name: c.name, avg };
  }));

  const totalPresentToday = todaySessions.reduce((s, x) => s + x.presentCount, 0);
  const totalMarkedToday = todaySessions.reduce((s, x) => s + x.totalCount, 0);

  return Response.json({
    role: "admin",
    stats: {
      totalStudents: studentCount,
      totalTeachers: teacherCount,
      totalClasses: classCount,
      todayAttendance: totalMarkedToday > 0 ? Math.round((totalPresentToday / totalMarkedToday) * 100) : 0,
      upcomingExams: upcomingExams.length,
      pendingAnswerSheets,
      syllabusProgress,
      averagePerformance: classPerf.length ? Math.round(classPerf.reduce((s, c) => s + c.avg, 0) / classPerf.length) : 0,
    },
    trend,
    classPerformance: classPerf,
    upcomingExams: upcomingExams.map(e => ({ id: e.id, name: e.name, className: e.class.name, startDate: e.startDate?.toISOString() })),
    recentActivity: recentAudits.map(a => ({
      id: a.id, action: a.action, actorName: a.actorName, actorRole: a.actorRole,
      entity: a.entity, createdAt: a.createdAt.toISOString(),
    })),
    recentAttendance: recentAttendance.map(s => ({
      id: s.id, className: s.class.name, teacherName: s.teacher.profile.name,
      date: s.date.toISOString(), method: s.method, presentCount: s.presentCount, totalCount: s.totalCount,
    })),
  });
}

async function teacherDashboard(uid: string) {
  const teacher = await db.teacher.findFirstOrThrow({ where: { profileId: uid }, include: { classTeacherOf: true } });
  // Classes this teacher is assigned to
  const assignments = await db.subjectAssignment.findMany({
    where: { teacherId: teacher.id },
    include: { class: { include: { _count: { select: { students: true } } } }, subject: true },
  });
  const classIds = Array.from(new Set(assignments.map(a => a.classId)));

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
  const todaySessions = await db.attendanceSession.findMany({
    where: { teacherId: teacher.id, date: { gte: todayStart, lte: todayEnd } },
    include: { class: true },
  });

  const pendingAnswerSheets = await db.answerSheet.count({ where: { teacherId: teacher.id, status: "pending" } });
  const myQuizzes = await db.quiz.findMany({ where: { teacherId: teacher.id }, orderBy: { createdAt: "desc" }, take: 5, include: { class: true, _count: { select: { attempts: true } } } });
  const mySyllabi = await db.syllabus.findMany({ where: { teacherId: teacher.id }, include: { chapters: true, subject: true, class: true } });
  const syllabusProgress = mySyllabi.length === 0 ? 0 : Math.round(mySyllabi.reduce((acc, s) => {
    const total = s.chapters.length;
    const done = s.chapters.filter(c => c.status === "completed").length;
    return acc + (total === 0 ? 0 : done / total);
  }, 0) / mySyllabi.length * 100);

  // Average class performance
  const results = await db.result.findMany({ where: { exam: { classId: { in: classIds } }, published: true } });
  const avgPerf = results.length ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length) : 0;

  // Today's timetable
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayTimetable = await db.timetableSlot.findMany({
    where: { teacherId: teacher.id, day: today },
    include: { subject: true, class: true, section: true },
    orderBy: { period: "asc" },
  });

  return Response.json({
    role: "teacher",
    stats: {
      assignedClasses: classIds.length,
      totalStudents: assignments.reduce((s, a) => s + a.class._count.students, 0),
      todaySessions: todaySessions.length,
      todayAttendancePct: todaySessions.length ? Math.round(todaySessions.reduce((s, x) => s + (x.totalCount ? x.presentCount / x.totalCount : 0), 0) / todaySessions.length * 100) : 0,
      pendingAnswerSheets,
      syllabusProgress,
      averagePerformance: avgPerf,
      totalQuizzes: await db.quiz.count({ where: { teacherId: teacher.id } }),
    },
    assignments: assignments.map(a => ({ className: a.class.name, subjectName: a.subject.name, students: a.class._count.students })),
    todayTimetable: todayTimetable.map(t => ({
      period: t.period, subjectName: t.subject?.name ?? "—", className: t.class.name,
      section: t.section?.name ?? null, room: t.room, startTime: t.startTime, endTime: t.endTime,
    })),
    recentQuizzes: myQuizzes.map(q => ({
      id: q.id, title: q.title, className: q.class?.name ?? "—", attempts: q._count.attempts, status: q.status,
    })),
    classTeacherOf: teacher.classTeacherOf?.name ?? null,
  });
}

async function studentDashboard(uid: string) {
  const student = await db.student.findFirstOrThrow({
    where: { profileId: uid },
    include: { class: true, section: true, profile: true },
  });

  // Attendance
  const attendanceRecords = await db.attendance.findMany({ where: { studentId: student.id } });
  const totalAtt = attendanceRecords.length;
  const presentAtt = attendanceRecords.filter(r => r.status === "present").length;
  const attendancePct = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 0;

  // Marks
  const marks = await db.mark.findMany({ where: { studentId: student.id }, include: { exam: true, subject: true } });
  const avgMarks = marks.length ? Math.round(marks.reduce((s, m) => s + (m.marks / m.maxMarks) * 100, 0) / marks.length) : 0;

  // Quiz attempts
  const attempts = await db.quizAttempt.findMany({ where: { studentId: student.id, submittedAt: { not: null } }, include: { quiz: true } });
  const avgQuiz = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0;

  // Syllabus
  const syllabi = await db.syllabus.findMany({ where: { classId: student.classId }, include: { chapters: true, subject: true } });
  const syllabusPct = syllabi.length === 0 ? 0 : Math.round(syllabi.reduce((acc, s) => {
    const total = s.chapters.length;
    const done = s.chapters.filter(c => c.status === "completed").length;
    return acc + (total === 0 ? 0 : done / total);
  }, 0) / syllabi.length * 100);

  // Upcoming quizzes
  const upcomingQuizzes = await db.quiz.findMany({
    where: { classId: student.classId, status: "published", startTime: { lte: new Date() }, endTime: { gte: new Date() } },
    include: { _count: { select: { questions: true } } },
    take: 5,
  });
  const upcomingSubjectIds = Array.from(new Set(upcomingQuizzes.map(q => q.subjectId).filter(Boolean) as string[]));
  const upcomingSubjects = upcomingSubjectIds.length ? await db.subject.findMany({ where: { id: { in: upcomingSubjectIds } } }) : [];
  const attemptedQuizIds = new Set(attempts.map(a => a.quizId));

  // Recent results
  const recentResults = await db.result.findMany({
    where: { studentId: student.id, published: true },
    include: { exam: { include: { class: true } } },
    orderBy: { exam: { createdAt: "desc" } },
    take: 5,
  });

  // Today's timetable
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayTimetable = await db.timetableSlot.findMany({
    where: { classId: student.classId, sectionId: student.sectionId ?? undefined, day: today },
    include: { subject: true, teacher: { include: { profile: true } } },
    orderBy: { period: "asc" },
  });

  // Notices
  const notices = await db.notice.findMany({
    where: {
      OR: [{ audience: "all" }, { audience: "students" }, { audience: "class", classId: student.classId }],
      publishDate: { lte: new Date() },
    },
    orderBy: [{ pinned: "desc" }, { publishDate: "desc" }],
    take: 5,
  });

  const threshold = await getAttendanceThreshold();
  const attendanceWarning = attendancePct < threshold;

  return Response.json({
    role: "student",
    student: {
      name: student.profile.name,
      className: student.class.name,
      sectionName: student.section?.name ?? null,
      rollNumber: student.rollNumber,
      admissionNo: student.admissionNo,
      photo: student.profile.photo,
    },
    stats: {
      attendancePct,
      attendanceWarning,
      avgMarks,
      avgQuiz,
      syllabusPct,
      totalQuizzes: attempts.length,
      upcomingQuizzes: upcomingQuizzes.filter(q => !attemptedQuizIds.has(q.id)).length,
    },
    attendance: {
      present: presentAtt,
      absent: totalAtt - presentAtt,
      total: totalAtt,
      percentage: attendancePct,
    },
    upcomingQuizzes: upcomingQuizzes.map(q => ({
      id: q.id, title: q.title, subjectName: upcomingSubjects.find(s => s.id === q.subjectId)?.name ?? null,
      duration: q.duration, endTime: q.endTime.toISOString(),
      questions: q._count.questions, attempted: attemptedQuizIds.has(q.id),
    })),
    recentResults: recentResults.map(r => ({
      id: r.id, examName: r.exam.name, examType: r.exam.type,
      percentage: r.percentage, grade: r.grade, rank: r.rank, status: r.status,
    })),
    todayTimetable: todayTimetable.map(t => ({
      period: t.period, subjectName: t.subject?.name ?? "—",
      teacherName: t.teacher?.profile.name ?? "—", room: t.room,
      startTime: t.startTime, endTime: t.endTime,
    })),
    notices: notices.map(n => ({
      id: n.id, title: n.title, category: n.category, pinned: n.pinned,
      publishDate: n.publishDate.toISOString(),
    })),
  });
}
