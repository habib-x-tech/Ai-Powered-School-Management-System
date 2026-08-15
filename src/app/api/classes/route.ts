import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const classId = url.searchParams.get("classId");

  const classes = await db.class.findMany({
    include: {
      sections: { orderBy: { name: "asc" } },
      _count: { select: { students: true } },
      teacher: { include: { profile: true } },
    },
    orderBy: { numeric: "asc" },
  });

  const items = classes.map(c => ({
    id: c.id,
    name: c.name,
    numeric: c.numeric,
    sections: c.sections.map(s => ({ id: s.id, name: s.name })),
    studentCount: c._count.students,
    classTeacherName: c.teacher?.profile.name ?? null,
  }));

  if (classId) {
    return Response.json({ items: items.filter(c => c.id === classId) });
  }
  return Response.json({ items });
}
