"use client";
import { useState } from "react";
import { DashboardShell, type NavItem } from "@/components/kam/dashboard-shell";
import {
  LayoutDashboard, CalendarCheck, Users, BookOpen, BookMarked,
  Award, ClipboardCheck, BarChart3, Bell, User as UserIcon, Library, FileText,
} from "lucide-react";
import { TeacherOverview } from "@/components/kam/modules/teacher-overview";
import { TeacherAttendance } from "@/components/kam/modules/teacher-attendance";
import { TeacherStudents } from "@/components/kam/modules/teacher-students";
import { TeacherQuizzes } from "@/components/kam/modules/teacher-quizzes";
import { TeacherQuestionBank } from "@/components/kam/modules/teacher-question-bank";
import { TeacherSyllabus } from "@/components/kam/modules/teacher-syllabus";
import { TeacherExams } from "@/components/kam/modules/teacher-exams";
import { TeacherAnswerSheets } from "@/components/kam/modules/teacher-answer-sheets";
import { TeacherMarks } from "@/components/kam/modules/teacher-marks";
import { TeacherReports } from "@/components/kam/modules/teacher-reports";
import { TeacherNotices } from "@/components/kam/modules/teacher-notices";
import { ProfileView } from "@/components/kam/modules/profile";

const NAV: NavItem[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "attendance", label: "Attendance", icon: CalendarCheck },
  { key: "students", label: "Students", icon: Users },
  { key: "quizzes", label: "Quizzes", icon: BookOpen },
  { key: "question-bank", label: "Question Bank", icon: Library },
  { key: "syllabus", label: "Syllabus", icon: BookMarked },
  { key: "exams", label: "Exams", icon: Award },
  { key: "answer-sheets", label: "Answer Sheets", icon: ClipboardCheck },
  { key: "marks", label: "Marks", icon: FileText },
  { key: "reports", label: "Reports", icon: BarChart3 },
  { key: "notices", label: "Notices", icon: Bell },
  { key: "profile", label: "Profile", icon: UserIcon },
];

export function TeacherApp() {
  const [active, setActive] = useState("overview");
  return (
    <DashboardShell navItems={NAV} activeKey={active} onNavigate={setActive}>
      {active === "overview" && <TeacherOverview onNavigate={setActive} />}
      {active === "attendance" && <TeacherAttendance />}
      {active === "students" && <TeacherStudents />}
      {active === "quizzes" && <TeacherQuizzes />}
      {active === "question-bank" && <TeacherQuestionBank />}
      {active === "syllabus" && <TeacherSyllabus />}
      {active === "exams" && <TeacherExams />}
      {active === "answer-sheets" && <TeacherAnswerSheets />}
      {active === "marks" && <TeacherMarks />}
      {active === "reports" && <TeacherReports />}
      {active === "notices" && <TeacherNotices />}
      {active === "profile" && <ProfileView />}
    </DashboardShell>
  );
}
