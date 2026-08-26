/** Shared domain types — kept framework-agnostic.
 *  Only exports that are actually imported elsewhere are kept. */

export type Role = "student" | "teacher" | "admin";

interface ProfileView {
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

export interface ExamView {
  id: string;
  name: string;
  type: string;
  classId?: string;
  className: string;
  sessionName: string;
  maxMarks: number;
  passingMarks: number;
  startDate: string | null;
  endDate: string | null;
  published: boolean;
  schedules?: { id: string; subjectName: string; date: string; startTime: string; endTime: string; room: string | null }[];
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
