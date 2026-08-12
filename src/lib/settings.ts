import { db } from "@/lib/db";
import { DEFAULT_GRADE_RULES, type GradeRule } from "@/types";

export type SettingKey =
  | "school.name" | "school.tagline" | "school.address" | "school.phone" | "school.email"
  | "school.logo" | "school.favicon" | "academic.session"
  | "attendance.threshold" | "ai.attendance.enabled"
  | "grade.rules" | "quiz.defaultDuration"
  | "notification.newQuiz" | "notification.resultPublished" | "notification.examReminder"
  | "notification.attendanceWarning" | "notification.newNotice" | "notification.syllabusUpdate";

const DEFAULTS: Record<string, string> = {
  "school.name": "Kaliachak Abasik Mission",
  "school.tagline": "Knowledge • Discipline • Character",
  "school.address": "Kaliachak, Malda District, West Bengal 732201, India",
  "school.phone": "+91 00000 00000",
  "school.email": "info@kaliachakmission.edu.in",
  "school.logo": "/kam-logo.svg",
  "school.favicon": "/kam-logo.svg",
  "academic.session": "2025-2026",
  "attendance.threshold": "75",
  "ai.attendance.enabled": "false",
  "grade.rules": JSON.stringify(DEFAULT_GRADE_RULES),
  "quiz.defaultDuration": "30",
  "notification.newQuiz": "true",
  "notification.resultPublished": "true",
  "notification.examReminder": "true",
  "notification.attendanceWarning": "true",
  "notification.newNotice": "true",
  "notification.syllabusUpdate": "true",
};

export async function getSetting(key: SettingKey | string): Promise<string> {
  const row = await db.schoolSetting.findUnique({ where: { key } });
  return row?.value ?? DEFAULTS[key] ?? "";
}

export async function setSetting(key: SettingKey | string, value: string): Promise<void> {
  await db.schoolSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const rows = await db.schoolSetting.findMany();
  const map: Record<string, string> = { ...DEFAULTS };
  for (const r of rows) map[r.key] = r.value;
  return map;
}

export async function getGradeRules(): Promise<GradeRule[]> {
  const raw = await getSetting("grade.rules");
  try {
    return JSON.parse(raw) as GradeRule[];
  } catch {
    return DEFAULT_GRADE_RULES;
  }
}

export async function getAttendanceThreshold(): Promise<number> {
  const v = await getSetting("attendance.threshold");
  return Number(v) || 75;
}

export async function isAiAttendanceEnabled(): Promise<boolean> {
  return (await getSetting("ai.attendance.enabled")) === "true";
}

export async function logAudit(params: {
  actorId?: string;
  actorName?: string;
  actorRole?: string;
  action: string;
  entity: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await db.auditLog.create({
      data: {
        actorId: params.actorId,
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
        ipAddress: params.ipAddress,
      },
    });
  } catch (e) {
    console.error("audit log failed:", e);
  }
}

export async function pushNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: string;
  link?: string;
}) {
  try {
    await db.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        message: params.message,
        type: params.type,
        link: params.link,
      },
    });
  } catch (e) {
    console.error("notification failed:", e);
  }
}
