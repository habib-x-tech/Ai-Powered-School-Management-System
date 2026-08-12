/**
 * Seed script for Kaliachak Abasik Mission — creates demo accounts, classes,
 * subjects, students, teachers, quizzes, exams, syllabus, attendance, and
 * results so the app is fully explorable on first run.
 *
 * Run with: bun run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Kaliachak Abasik Mission demo data...");

  // ---------- Academic session ----------
  const session = await db.academicSession.upsert({
    where: { name: "2025-2026" },
    update: { isActive: true },
    create: {
      name: "2025-2026",
      startDate: new Date("2025-04-01"),
      endDate: new Date("2026-03-31"),
      isActive: true,
    },
  });

  // ---------- Subjects ----------
  const subjectDefs = [
    { name: "Mathematics", code: "MATH", description: "Numbers, algebra, geometry, calculus" },
    { name: "Science", code: "SCI", description: "Physical, life, and earth science" },
    { name: "English", code: "ENG", description: "Language and literature" },
    { name: "Bengali", code: "BEN", description: "Bengali language and literature" },
    { name: "Social Science", code: "SOC", description: "History, civics, geography" },
    { name: "Computer", code: "CMP", description: "Computer science and applications" },
  ];
  const subjects = await Promise.all(
    subjectDefs.map(s => db.subject.upsert({ where: { code: s.code }, update: {}, create: s }))
  );
  const subjectByCode = Object.fromEntries(subjects.map(s => [s.code, s]));

  // ---------- Classes & sections ----------
  const classDefs = [
    { name: "V", numeric: 5 },
    { name: "VI", numeric: 6 },
    { name: "VII", numeric: 7 },
    { name: "VIII", numeric: 8 },
    { name: "IX", numeric: 9 },
    { name: "X", numeric: 10 },
  ];
  const classes = await Promise.all(
    classDefs.map(c => db.class.upsert({ where: { name: c.name }, update: {}, create: c }))
  );
  const sections = await Promise.all(
    classes.flatMap(cls =>
      ["A", "B"].map(secName =>
        db.section.upsert({
          where: { name_classId: { name: secName, classId: cls.id } },
          update: {},
          create: { name: secName, classId: cls.id },
        })
      )
    )
  );

  // ---------- Admin ----------
  const adminPw = await bcrypt.hash("admin123", 10);
  const adminProfile = await db.profile.upsert({
    where: { email: "admin@kaliachakmission.edu.in" },
    update: {},
    create: {
      authUserId: "admin-001",
      email: "admin@kaliachakmission.edu.in",
      passwordHash: adminPw,
      role: "admin",
      name: "Dr. Anirban Sengupta",
      phone: "+91 90000 10000",
      status: "active",
    },
  });

  // ---------- Teachers ----------
  const teacherDefs = [
    { name: "Smt. Rina Karmakar", email: "rina.k@kaliachakmission.edu.in", empNo: "T-1001", designation: "Senior Teacher", subjects: ["MATH", "SCI"], classTeacher: "VIII-A" },
    { name: "Sri. Pradip Mandal", email: "pradip.m@kaliachakmission.edu.in", empNo: "T-1002", designation: "Asst. Teacher", subjects: ["ENG", "BEN"], classTeacher: "IX-A" },
    { name: "Smt. Sangita Das", email: "sangita.d@kaliachakmission.edu.in", empNo: "T-1003", designation: "Teacher", subjects: ["SOC", "BEN"], classTeacher: "X-A" },
    { name: "Sri. Arif Hossain", email: "arif.h@kaliachakmission.edu.in", empNo: "T-1004", designation: "Computer Teacher", subjects: ["CMP"], classTeacher: "VII-B" },
    { name: "Smt. Lila Roy", email: "lila.r@kaliachakmission.edu.in", empNo: "T-1005", designation: "Senior Teacher", subjects: ["MATH"], classTeacher: "VI-A" },
  ];
  const teacherPw = await bcrypt.hash("teacher123", 10);
  const teachers: { id: string; name: string; profileId: string; subjectCodes: string[] }[] = [];
  for (const t of teacherDefs) {
    const profile = await db.profile.upsert({
      where: { email: t.email },
      update: {},
      create: {
        authUserId: `t-${t.empNo}`,
        email: t.email,
        passwordHash: teacherPw,
        role: "teacher",
        name: t.name,
        phone: `+91 90000 ${10000 + teachers.length + 1}`,
        status: "active",
      },
    });
    const teacher = await db.teacher.upsert({
      where: { employeeNo: t.empNo },
      update: {},
      create: {
        profileId: profile.id,
        employeeNo: t.empNo,
        designation: t.designation,
        qualifications: "M.A., B.Ed.",
        joiningDate: new Date("2018-07-01"),
        subjects: t.subjects.join(","),
      },
    });
    teachers.push({ id: teacher.id, name: t.name, profileId: profile.id, subjectCodes: t.subjects });

    // Assign class teacher
    if (t.classTeacher) {
      const [className] = t.classTeacher.split("-");
      const cls = classes.find(c => c.name === className);
      if (cls) {
        await db.class.update({ where: { id: cls.id }, data: { teacher: { connect: { id: teacher.id } } } });
        for (const code of t.subjects) {
          const subject = subjectByCode[code];
          await db.subjectAssignment.upsert({
            where: { classId_subjectId: { classId: cls.id, subjectId: subject.id } },
            update: { teacherId: teacher.id },
            create: { classId: cls.id, subjectId: subject.id, teacherId: teacher.id },
          });
        }
      }
    }
  }

  // Assign subjects to all classes
  for (const cls of classes) {
    for (const subject of subjects) {
      await db.subjectAssignment.upsert({
        where: { classId_subjectId: { classId: cls.id, subjectId: subject.id } },
        update: {},
        create: { classId: cls.id, subjectId: subject.id },
      });
    }
  }

  // ---------- Students ----------
  const firstNames = ["Aarav", "Saanvi", "Vivaan", "Ananya", "Aditya", "Diya", "Arjun", "Ishaan", "Myra", "Kabir", "Anika", "Reyansh", "Pari", "Veer", "Aanya", "Krishna", "Sara", "Ira", "Rohan", "Tara"];
  const lastNames = ["Mondal", "Sheikh", "Das", "Roy", "Karmakar", "Biswas", "Sarkar", "Haldar", "Mandal", "Sk", "Chowdhury", "Ghosh", "Paul", "Saha"];
  const studentPw = await bcrypt.hash("student123", 10);

  let studentCounter = 0;
  const studentEmail = "student@kaliachakmission.edu.in";

  const demoStudentProfile = await db.profile.upsert({
    where: { email: studentEmail },
    update: {},
    create: {
      authUserId: "student-demo",
      email: studentEmail,
      passwordHash: studentPw,
      role: "student",
      name: "Aarav Mandal",
      phone: "+91 99000 12345",
      status: "active",
    },
  });

  const cls8 = classes.find(c => c.name === "VIII")!;
  const secA8 = sections.find(s => s.classId === cls8.id && s.name === "A")!;
  const demoStudent = await db.student.create({
    data: {
      profileId: demoStudentProfile.id,
      admissionNo: "KAM-2025-0001",
      rollNumber: "01",
      classId: cls8.id,
      sectionId: secA8.id,
      guardianName: "Sri Rahul Mandal",
      guardianPhone: "+91 99000 12346",
      guardianEmail: "rahul.mondal@example.com",
      dateOfBirth: new Date("2011-05-12"),
      gender: "male",
      address: "Kaliachak, Malda, West Bengal",
      bloodGroup: "B+",
      faceEnrolled: false,
    },
  });
  await db.enrollment.create({
    data: { studentId: demoStudent.id, classId: cls8.id, sectionId: secA8.id, sessionId: session.id },
  });

  for (let i = 1; i < 24; i++) {
    const first = firstNames[i % firstNames.length];
    const last = lastNames[i % lastNames.length];
    const name = `${first} ${last}`;
    const email = `s${String(i).padStart(2, "0")}@kaliachakmission.edu.in`;
    const profile = await db.profile.upsert({
      where: { email },
      update: {},
      create: {
        authUserId: `student-${i}`,
        email,
        passwordHash: studentPw,
        role: "student",
        name,
        phone: `+91 99000 ${20000 + i}`,
        status: "active",
      },
    });
    const student = await db.student.create({
      data: {
        profileId: profile.id,
        admissionNo: `KAM-2025-${String(i + 1).padStart(4, "0")}`,
        rollNumber: String(i + 1).padStart(2, "0"),
        classId: cls8.id,
        sectionId: secA8.id,
        guardianName: `Guardian of ${first}`,
        guardianPhone: `+91 99000 ${30000 + i}`,
        dateOfBirth: new Date(2011, i % 12, (i % 27) + 1),
        gender: i % 2 === 0 ? "female" : "male",
        address: "Kaliachak, Malda, West Bengal",
        faceEnrolled: false,
      },
    });
    await db.enrollment.create({
      data: { studentId: student.id, classId: cls8.id, sectionId: secA8.id, sessionId: session.id },
    });
    studentCounter++;
  }

  for (const cls of classes.filter(c => c.name !== "VIII")) {
    const sec = sections.find(s => s.classId === cls.id)!;
    for (let i = 0; i < 5; i++) {
      const idx = studentCounter++;
      const first = firstNames[idx % firstNames.length];
      const last = lastNames[idx % lastNames.length];
      const email = `s-${cls.name.toLowerCase()}-${i}@kaliachakmission.edu.in`;
      const profile = await db.profile.upsert({
        where: { email },
        update: {},
        create: {
          authUserId: `student-${cls.name}-${i}`,
          email,
          passwordHash: studentPw,
          role: "student",
          name: `${first} ${last}`,
          phone: `+91 99000 ${40000 + idx}`,
          status: "active",
        },
      });
      const student = await db.student.create({
        data: {
          profileId: profile.id,
          admissionNo: `KAM-2025-${String(100 + idx).padStart(4, "0")}`,
          rollNumber: String(i + 1).padStart(2, "0"),
          classId: cls.id,
          sectionId: sec.id,
          guardianName: `Guardian of ${first}`,
          guardianPhone: `+91 99000 ${50000 + idx}`,
          dateOfBirth: new Date(2010 + (10 - cls.numeric), idx % 12, (idx % 27) + 1),
          gender: i % 2 === 0 ? "female" : "male",
          address: "Kaliachak, Malda, West Bengal",
        },
      });
      await db.enrollment.create({
        data: { studentId: student.id, classId: cls.id, sectionId: sec.id, sessionId: session.id },
      });
    }
  }

  // ---------- Timetable for class VIII-A ----------
  const teacherBySubjCode = (code: string) => teachers.find(t => t.subjectCodes.includes(code))!;
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const periods = [
    { period: 1, start: "09:00", end: "09:45" },
    { period: 2, start: "09:45", end: "10:30" },
    { period: 3, start: "10:45", end: "11:30" },
    { period: 4, start: "11:30", end: "12:15" },
    { period: 5, start: "13:00", end: "13:45" },
    { period: 6, start: "13:45", end: "14:30" },
  ];
  const subjectSeq = ["MATH", "ENG", "SCI", "SOC", "BEN", "CMP"];
  for (const day of days) {
    for (const p of periods) {
      const code = subjectSeq[(p.period + day.length) % subjectSeq.length];
      const teacher = teacherBySubjCode(code);
      await db.timetableSlot.create({
        data: {
          classId: cls8.id,
          sectionId: secA8.id,
          day,
          period: p.period,
          subjectId: subjectByCode[code].id,
          teacherId: teacher.id,
          room: `R-${101 + p.period}`,
          startTime: p.start,
          endTime: p.end,
        },
      });
    }
  }

  // ---------- Syllabus ----------
  for (const subject of subjects) {
    const teacher = teachers.find(t => t.subjectCodes.includes(subject.code)) || teachers[0];
    const syllabus = await db.syllabus.create({
      data: {
        classId: cls8.id,
        subjectId: subject.id,
        teacherId: teacher.id,
        title: `${subject.name} — Class VIII`,
        description: `Annual syllabus for ${subject.name}`,
      },
    });
    const chapterCount = 6 + (subject.code.length % 3);
    for (let i = 0; i < chapterCount; i++) {
      const status = i < chapterCount / 2 ? "completed" : i < chapterCount * 0.75 ? "in-progress" : "not-started";
      await db.syllabusChapter.create({
        data: {
          syllabusId: syllabus.id,
          title: `Chapter ${i + 1}: ${chapterTitle(subject.code, i)}`,
          description: "Topics, exercises, and activities aligned with the WBBSE curriculum.",
          plannedDate: new Date(2025, 3 + i, 15),
          completedDate: status === "completed" ? new Date(2025, 3 + i, 20) : null,
          status,
          order: i,
        },
      });
    }
  }

  // ---------- Attendance for last 30 working days ----------
  const students8 = await db.student.findMany({ where: { classId: cls8.id } });
  for (let d = 0; d < 30; d++) {
    const date = new Date();
    date.setDate(date.getDate() - d);
    if (date.getDay() === 0) continue;
    const subject = subjects[d % subjects.length];
    const teacher = teachers.find(t => t.subjectCodes.includes(subject.code)) || teachers[0];
    const session_ = await db.attendanceSession.create({
      data: {
        classId: cls8.id,
        sectionId: secA8.id,
        subjectId: subject.id,
        teacherId: teacher.id,
        date,
        method: "manual",
        totalCount: students8.length,
        presentCount: Math.round(students8.length * (0.82 + (d % 5) / 30)),
      },
    });
    let presentCount = 0;
    for (const s of students8) {
      const isDemo = s.id === demoStudent.id;
      const present = isDemo ? (d % 6 !== 0) : (Math.random() > 0.18);
      if (present) presentCount++;
      await db.attendance.create({
        data: {
          studentId: s.id,
          sessionId: session_.id,
          classId: cls8.id,
          date,
          status: present ? "present" : "absent",
          method: "manual",
          teacherConfirmed: true,
        },
      });
    }
    await db.attendanceSession.update({ where: { id: session_.id }, data: { presentCount } });
  }

  // ---------- Quizzes ----------
  const mathSubject = subjectByCode["MATH"];
  const engSubject = subjectByCode["ENG"];

  const quiz1 = await db.quiz.create({
    data: {
      title: "Algebra Basics — Quick Test",
      description: "Linear equations, polynomials, and exponents.",
      subjectId: mathSubject.id,
      classId: cls8.id,
      teacherId: teachers.find(t => t.subjectCodes.includes("MATH"))!.id,
      duration: 20,
      startTime: new Date(Date.now() - 86400000),
      endTime: new Date(Date.now() + 7 * 86400000),
      totalMarks: 6,
      negativeMark: 0,
      status: "published",
      showResult: true,
    },
  });
  const q1 = await db.quizQuestion.create({ data: { quizId: quiz1.id, type: "mcq", text: "If 2x + 3 = 11, the value of x is:", marks: 2, difficulty: "easy", order: 0, explanation: "2x = 8 → x = 4" } });
  await Promise.all([
    db.quizOption.create({ data: { questionId: q1.id, text: "3", isCorrect: false, order: 0 } }),
    db.quizOption.create({ data: { questionId: q1.id, text: "4", isCorrect: true, order: 1 } }),
    db.quizOption.create({ data: { questionId: q1.id, text: "5", isCorrect: false, order: 2 } }),
    db.quizOption.create({ data: { questionId: q1.id, text: "6", isCorrect: false, order: 3 } }),
  ]);
  const q2 = await db.quizQuestion.create({ data: { quizId: quiz1.id, type: "mcq", text: "The exponent of x in x² · x³ is:", marks: 2, difficulty: "easy", order: 1 } });
  await Promise.all([
    db.quizOption.create({ data: { questionId: q2.id, text: "x⁵", isCorrect: true, order: 0 } }),
    db.quizOption.create({ data: { questionId: q2.id, text: "x⁶", isCorrect: false, order: 1 } }),
    db.quizOption.create({ data: { questionId: q2.id, text: "x⁸", isCorrect: false, order: 2 } }),
  ]);
  const q3 = await db.quizQuestion.create({ data: { quizId: quiz1.id, type: "truefalse", text: "A polynomial of degree 1 is called a linear polynomial.", marks: 2, difficulty: "easy", order: 2 } });
  await Promise.all([
    db.quizOption.create({ data: { questionId: q3.id, text: "True", isCorrect: true, order: 0 } }),
    db.quizOption.create({ data: { questionId: q3.id, text: "False", isCorrect: false, order: 1 } }),
  ]);

  // Demo student attempt for quiz1
  const correctOpt1 = await db.quizOption.findFirst({ where: { questionId: q1.id, isCorrect: true } });
  const correctOpt2 = await db.quizOption.findFirst({ where: { questionId: q2.id, isCorrect: true } });
  const correctOpt3 = await db.quizOption.findFirst({ where: { questionId: q3.id, isCorrect: true } });
  const attempt1 = await db.quizAttempt.create({
    data: {
      quizId: quiz1.id,
      studentId: demoStudent.id,
      submittedAt: new Date(Date.now() - 3600000),
      timeSpentSec: 540,
      score: 6,
      maxScore: 6,
      percentage: 100,
      status: "submitted",
    },
  });
  if (correctOpt1) await db.quizAnswer.create({ data: { attemptId: attempt1.id, questionId: q1.id, selectedOptions: JSON.stringify([correctOpt1.id]), isCorrect: true, marksAwarded: 2 } });
  if (correctOpt2) await db.quizAnswer.create({ data: { attemptId: attempt1.id, questionId: q2.id, selectedOptions: JSON.stringify([correctOpt2.id]), isCorrect: true, marksAwarded: 2 } });
  if (correctOpt3) await db.quizAnswer.create({ data: { attemptId: attempt1.id, questionId: q3.id, selectedOptions: JSON.stringify([correctOpt3.id]), isCorrect: true, marksAwarded: 2 } });

  const quiz2 = await db.quiz.create({
    data: {
      title: "English Grammar — Tenses",
      description: "Test your understanding of present, past, and future tenses.",
      subjectId: engSubject.id,
      classId: cls8.id,
      teacherId: teachers.find(t => t.subjectCodes.includes("ENG"))!.id,
      duration: 15,
      startTime: new Date(Date.now() + 86400000),
      endTime: new Date(Date.now() + 8 * 86400000),
      totalMarks: 2,
      negativeMark: 0,
      status: "published",
      showResult: true,
    },
  });
  const q4 = await db.quizQuestion.create({ data: { quizId: quiz2.id, type: "mcq", text: "She ____ to school every day.", marks: 2, difficulty: "easy", order: 0 } });
  await Promise.all([
    db.quizOption.create({ data: { questionId: q4.id, text: "go", isCorrect: false, order: 0 } }),
    db.quizOption.create({ data: { questionId: q4.id, text: "goes", isCorrect: true, order: 1 } }),
    db.quizOption.create({ data: { questionId: q4.id, text: "going", isCorrect: false, order: 2 } }),
    db.quizOption.create({ data: { questionId: q4.id, text: "gone", isCorrect: false, order: 3 } }),
  ]);

  // ---------- Exam + Marks + Result ----------
  const exam = await db.exam.create({
    data: {
      name: "Half-Yearly Examination 2025",
      sessionId: session.id,
      classId: cls8.id,
      type: "half-yearly",
      maxMarks: 600,
      passingMarks: 240,
      startDate: new Date(Date.now() - 30 * 86400000),
      endDate: new Date(Date.now() - 25 * 86400000),
      published: true,
    },
  });
  for (const subject of subjects) {
    await db.examSchedule.create({
      data: {
        examId: exam.id,
        subjectId: subject.id,
        date: new Date(Date.now() - 30 * 86400000 + subjects.indexOf(subject) * 86400000),
        startTime: new Date(Date.now() - 30 * 86400000 + subjects.indexOf(subject) * 86400000),
        endTime: new Date(Date.now() - 30 * 86400000 + subjects.indexOf(subject) * 86400000 + 3 * 3600000),
        room: "Hall A",
      },
    });
  }
  let total = 0;
  const maxPerSubject = 100;
  for (const subject of subjects) {
    const score = 70 + (subject.code.length * 3) + (Math.floor(Math.random() * 20));
    const teacher = teachers.find(t => t.subjectCodes.includes(subject.code)) || teachers[0];
    await db.mark.create({
      data: {
        examId: exam.id,
        studentId: demoStudent.id,
        subjectId: subject.id,
        teacherId: teacher.id,
        marks: score,
        maxMarks: maxPerSubject,
        grade: gradeFor(score),
        remarks: "Good performance",
      },
    });
    total += score;
  }
  const pct = (total / (subjects.length * maxPerSubject)) * 100;
  await db.result.create({
    data: {
      examId: exam.id,
      studentId: demoStudent.id,
      totalMarks: total,
      maxMarks: subjects.length * maxPerSubject,
      percentage: pct,
      grade: gradeFor(pct),
      rank: 3,
      status: "pass",
      published: true,
      remarks: "Commendable performance across all subjects.",
    },
  });

  // ---------- Notices ----------
  await db.notice.create({
    data: {
      title: "Annual Sports Day — 15 December 2025",
      content: "All students are informed that the Annual Sports Day will be held on 15 December 2025 at the school playground from 9 AM. Participants must report by 8:30 AM in proper sports uniform.",
      audience: "all",
      category: "event",
      pinned: true,
      publishDate: new Date(),
      authorId: adminProfile.id,
    },
  });
  await db.notice.create({
    data: {
      title: "Half-Yearly Result Published",
      content: "The Half-Yearly Examination 2025 results have been published. Students can view their results in the Results section of their dashboard. For queries, contact the class teacher.",
      audience: "all",
      category: "exam",
      pinned: false,
      publishDate: new Date(Date.now() - 86400000),
      authorId: adminProfile.id,
    },
  });
  await db.notice.create({
    data: {
      title: "Holiday Notice — Winter Break",
      content: "School will remain closed from 24 December 2025 to 1 January 2026 for the winter break. Classes will resume on 2 January 2026.",
      audience: "all",
      category: "holiday",
      pinned: false,
      publishDate: new Date(),
      expiryDate: new Date(Date.now() + 30 * 86400000),
      authorId: adminProfile.id,
    },
  });

  // ---------- Notifications for demo student ----------
  await db.notification.create({
    data: { userId: demoStudentProfile.id, title: "Quiz submitted", message: "Your Algebra Basics quiz has been submitted. Score: 6/6 (100%).", type: "quiz", read: false },
  });
  await db.notification.create({
    data: { userId: demoStudentProfile.id, title: "Result published", message: "Half-Yearly Examination 2025 results are now available.", type: "result", read: false, link: "results" },
  });
  await db.notification.create({
    data: { userId: demoStudentProfile.id, title: "New notice", message: "Annual Sports Day — 15 December 2025", type: "notice", read: true },
  });

  // ---------- Audit logs ----------
  await db.auditLog.create({ data: { actorId: adminProfile.id, actorName: adminProfile.name, actorRole: "admin", action: "SEED_RUN", entity: "system", metadata: "{}" } });

  // ---------- Settings defaults ----------
  await db.schoolSetting.upsert({ where: { key: "grade.rules" }, update: {}, create: { key: "grade.rules", value: JSON.stringify([
    { minPercentage: 90, maxPercentage: 100, grade: "A+", description: "Outstanding", isPassing: true },
    { minPercentage: 80, maxPercentage: 89.99, grade: "A", description: "Excellent", isPassing: true },
    { minPercentage: 70, maxPercentage: 79.99, grade: "B+", description: "Very Good", isPassing: true },
    { minPercentage: 60, maxPercentage: 69.99, grade: "B", description: "Good", isPassing: true },
    { minPercentage: 50, maxPercentage: 59.99, grade: "C", description: "Satisfactory", isPassing: true },
    { minPercentage: 40, maxPercentage: 49.99, grade: "D", description: "Pass", isPassing: true },
    { minPercentage: 0, maxPercentage: 39.99, grade: "F", description: "Fail", isPassing: false },
  ]) } });
  await db.schoolSetting.upsert({ where: { key: "attendance.threshold" }, update: {}, create: { key: "attendance.threshold", value: "75" } });
  await db.schoolSetting.upsert({ where: { key: "ai.attendance.enabled" }, update: {}, create: { key: "ai.attendance.enabled", value: "false" } });

  console.log("✅ Seed completed.");
  console.log("   Demo logins:");
  console.log("   Admin  : admin@kaliachakmission.edu.in / admin123");
  console.log("   Teacher: rina.k@kaliachakmission.edu.in / teacher123");
  console.log("   Student: student@kaliachakmission.edu.in / student123");
}

function gradeFor(pct: number): string {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 40) return "D";
  return "F";
}

function chapterTitle(code: string, i: number): string {
  const map: Record<string, string[]> = {
    MATH: ["Rational Numbers", "Linear Equations", "Understanding Quadrilaterals", "Data Handling", "Squares and Square Roots", "Algebraic Expressions", "Mensuration", "Factorisation"],
    SCI: ["Crop Production", "Microorganisms", "Synthetic Fibres", "Metals and Non-Metals", "Coal and Petroleum", "Combustion", "Conservation", "Cell Structure"],
    ENG: ["The Best Christmas Present", "The Tsunami", "Glimpses of the Past", "Bepin Choudhury's Lapse", "The Summit Within", "This is Jody's Fawn"],
    BEN: ["বাংলা ভাষা", "কবিতা সংকলন", "গদ্য পাঠ", "নাটক", "রচনা", "ব্যাকরণ"],
    SOC: ["How, When and Where", "From Trade to Territory", "Ruling the Countryside", "Tribals, Dikus", "When People Rebel", "Colonialism and the City"],
    CMP: ["Introduction to Computers", "Operating Systems", "Word Processing", "Spreadsheets", "Internet and Email", "Programming Basics"],
  };
  return (map[code] || ["Chapter"])[i] || `Chapter ${i + 1}`;
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
