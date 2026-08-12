/** Shared domain types — kept framework-agnostic */

export type Role = "student" | "teacher" | "admin";

export interface ProfileView {
  id: string;
  email: string;
  role: Role;
  name: string;
  phone: string | null;
  photo: string | null;
  status: string;
}

export interface StudentView {
  id: string;
  admissionNo: string;
  rollNumber: string;
  profile: ProfileView;
  classId: string;
  className: string;
  sectionId: string | null;
  sectionName: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  guardianEmail: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  address: string | null;
  faceEnrolled: boolean;
}

export interface TeacherView {
  id: string;
  employeeNo: string;
  designation: string | null;
  qualifications: string | null;
  joiningDate: string | null;
  profile: ProfileView;
  classTeacherOf: string | null;
}

export interface ClassView {
  id: string;
  name: string;
  numeric: number;
  sections: { id: string; name: string }[];
  studentCount: number;
  classTeacherName: string | null;
}

export interface SubjectView {
  id: string;
  name: string;
  code: string;
  description: string | null;
}

export interface AttendanceView {
  id: string;
  date: string;
  status: string;
  method: string;
  confidence: number | null;
  studentId: string;
  studentName: string;
  rollNumber: string;
  className: string;
}

export interface QuizView {
  id: string;
  title: string;
  description: string | null;
  subjectName: string | null;
  className: string | null;
  duration: number;
  startTime: string;
  endTime: string;
  totalMarks: number;
  negativeMark: number;
  status: string;
  questionCount: number;
  attemptStatus?: "not-started" | "in-progress" | "submitted" | "auto-submitted";
  lastScore?: number;
}

export interface ExamView {
  id: string;
  name: string;
  type: string;
  className: string;
  sessionName: string;
  maxMarks: number;
  passingMarks: number;
  startDate: string | null;
  endDate: string | null;
  published: boolean;
  schedules?: ExamScheduleView[];
}

export interface ExamScheduleView {
  id: string;
  subjectName: string;
  date: string;
  startTime: string;
  endTime: string;
  room: string | null;
}

export interface ResultView {
  id: string;
  examName: string;
  examType: string;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  grade: string;
  rank: number | null;
  status: string;
  published: boolean;
  remarks: string | null;
  subjectMarks?: {
    subjectName: string;
    marks: number;
    maxMarks: number;
    grade: string;
  }[];
}

export interface SyllabusView {
  id: string;
  subjectName: string;
  className: string;
  teacherName: string | null;
  title: string;
  description: string | null;
  progress: number; // 0..100
  chapters: {
    id: string;
    title: string;
    description: string | null;
    status: string;
    plannedDate: string | null;
    completedDate: string | null;
  }[];
}

export interface NoticeView {
  id: string;
  title: string;
  content: string;
  audience: string;
  category: string;
  pinned: boolean;
  publishDate: string;
  expiryDate: string | null;
  authorName: string | null;
  attachment: string | null;
  className?: string | null;
}

export interface NotificationView {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface TimetableSlotView {
  id: string;
  day: string;
  period: number;
  subjectName: string | null;
  teacherName: string | null;
  room: string | null;
  startTime: string;
  endTime: string;
}

export interface DashboardStat {
  label: string;
  value: string | number;
  change?: string;
  trend?: "up" | "down" | "neutral";
  icon?: string;
}

export interface GradeRule {
  minPercentage: number;
  maxPercentage: number;
  grade: string;
  description: string;
  isPassing: boolean;
}

export const DEFAULT_GRADE_RULES: GradeRule[] = [
  { minPercentage: 90, maxPercentage: 100, grade: "A+", description: "Outstanding", isPassing: true },
  { minPercentage: 80, maxPercentage: 89.99, grade: "A", description: "Excellent", isPassing: true },
  { minPercentage: 70, maxPercentage: 79.99, grade: "B+", description: "Very Good", isPassing: true },
  { minPercentage: 60, maxPercentage: 69.99, grade: "B", description: "Good", isPassing: true },
  { minPercentage: 50, maxPercentage: 59.99, grade: "C", description: "Satisfactory", isPassing: true },
  { minPercentage: 40, maxPercentage: 49.99, grade: "D", description: "Pass", isPassing: true },
  { minPercentage: 0, maxPercentage: 39.99, grade: "F", description: "Fail", isPassing: false },
];

export function gradeForPercentage(pct: number, rules: GradeRule[] = DEFAULT_GRADE_RULES): GradeRule {
  return rules.find(r => pct >= r.minPercentage && pct <= r.maxPercentage) || rules[rules.length - 1];
}
