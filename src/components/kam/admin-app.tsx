"use client";
import { useState } from "react";
import { DashboardShell, type NavItem } from "@/components/kam/dashboard-shell";
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, BookMarked,
  Award, CalendarCheck, Bell, BarChart3, Settings, ScrollText, CalendarDays,
} from "lucide-react";
import { AdminOverview } from "@/components/kam/modules/admin-overview";
import { AdminStudents } from "@/components/kam/modules/admin-students";
import { AdminTeachers } from "@/components/kam/modules/admin-teachers";
import { AdminClasses } from "@/components/kam/modules/admin-classes";
import { AdminSubjects } from "@/components/kam/modules/admin-subjects";
import { AdminSessions } from "@/components/kam/modules/admin-sessions";
import { AdminAttendance } from "@/components/kam/modules/admin-attendance";
import { AdminExams } from "@/components/kam/modules/admin-exams";
import { AdminResults } from "@/components/kam/modules/admin-results";
import { AdminQuizzes } from "@/components/kam/modules/admin-quizzes";
import { AdminSyllabus } from "@/components/kam/modules/admin-syllabus";
import { AdminNotices } from "@/components/kam/modules/admin-notices";
import { AdminReports } from "@/components/kam/modules/admin-reports";
import { AdminSettings } from "@/components/kam/modules/admin-settings";
import { AdminAudit } from "@/components/kam/modules/admin-audit";

const NAV: NavItem[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "students", label: "Students", icon: Users },
  { key: "teachers", label: "Teachers", icon: GraduationCap },
  { key: "classes", label: "Classes", icon: BookOpen },
  { key: "subjects", label: "Subjects", icon: BookMarked },
  { key: "sessions", label: "Sessions", icon: CalendarDays },
  { key: "attendance", label: "Attendance", icon: CalendarCheck },
  { key: "exams", label: "Exams", icon: Award },
  { key: "results", label: "Results", icon: ScrollText },
  { key: "quizzes", label: "Quizzes", icon: BookMarked },
  { key: "syllabus", label: "Syllabus", icon: BookOpen },
  { key: "notices", label: "Notices", icon: Bell },
  { key: "reports", label: "Reports", icon: BarChart3 },
  { key: "audit", label: "Audit Log", icon: ScrollText },
  { key: "settings", label: "Settings", icon: Settings },
];

export function AdminApp() {
  const [active, setActive] = useState("overview");
  return (
    <DashboardShell navItems={NAV} activeKey={active} onNavigate={setActive}>
      {active === "overview" && <AdminOverview onNavigate={setActive} />}
      {active === "students" && <AdminStudents />}
      {active === "teachers" && <AdminTeachers />}
      {active === "classes" && <AdminClasses />}
      {active === "subjects" && <AdminSubjects />}
      {active === "sessions" && <AdminSessions />}
      {active === "attendance" && <AdminAttendance />}
      {active === "exams" && <AdminExams />}
      {active === "results" && <AdminResults />}
      {active === "quizzes" && <AdminQuizzes />}
      {active === "syllabus" && <AdminSyllabus />}
      {active === "notices" && <AdminNotices />}
      {active === "reports" && <AdminReports />}
      {active === "audit" && <AdminAudit />}
      {active === "settings" && <AdminSettings />}
    </DashboardShell>
  );
}
