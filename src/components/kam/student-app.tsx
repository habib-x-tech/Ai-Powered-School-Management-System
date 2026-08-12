"use client";
import { useState } from "react";
import { DashboardShell, type NavItem } from "@/components/kam/dashboard-shell";
import {
  LayoutDashboard, CalendarCheck, GraduationCap, Award, BookOpen,
  BookMarked, CalendarDays, Bell, User as UserIcon, ClipboardList,
} from "lucide-react";
import { StudentOverview } from "@/components/kam/modules/student-overview";
import { StudentAttendance } from "@/components/kam/modules/student-attendance";
import { StudentAcademics } from "@/components/kam/modules/student-academics";
import { StudentResults } from "@/components/kam/modules/student-results";
import { StudentQuizzes } from "@/components/kam/modules/student-quizzes";
import { StudentSyllabus } from "@/components/kam/modules/student-syllabus";
import { StudentSchedule } from "@/components/kam/modules/student-schedule";
import { StudentNotices } from "@/components/kam/modules/student-notices";
import { ProfileView } from "@/components/kam/modules/profile";

const NAV: NavItem[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "attendance", label: "Attendance", icon: CalendarCheck },
  { key: "academics", label: "Academics", icon: GraduationCap },
  { key: "results", label: "Results", icon: Award },
  { key: "quizzes", label: "Quizzes", icon: BookOpen },
  { key: "syllabus", label: "Syllabus", icon: BookMarked },
  { key: "schedule", label: "Schedule", icon: CalendarDays },
  { key: "notices", label: "Notices", icon: Bell },
  { key: "profile", label: "Profile", icon: UserIcon },
];

export function StudentApp() {
  const [active, setActive] = useState("overview");
  return (
    <DashboardShell navItems={NAV} activeKey={active} onNavigate={setActive}>
      {active === "overview" && <StudentOverview onNavigate={setActive} />}
      {active === "attendance" && <StudentAttendance />}
      {active === "academics" && <StudentAcademics />}
      {active === "results" && <StudentResults />}
      {active === "quizzes" && <StudentQuizzes />}
      {active === "syllabus" && <StudentSyllabus />}
      {active === "schedule" && <StudentSchedule />}
      {active === "notices" && <StudentNotices />}
      {active === "profile" && <ProfileView />}
    </DashboardShell>
  );
}

void ClipboardList;
