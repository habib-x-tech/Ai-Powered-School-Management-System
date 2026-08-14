"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatCard, ProgressBar, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { Award, TrendingUp, Trophy, Printer } from "lucide-react";
import type { ResultView } from "@/types";

export function StudentResults() {
  const { data, loading, error } = useApi<{ items: ResultView[] }>("/api/results");

  if (loading) return <LoadingState label="Loading results…" />;
  if (error || !data) return <EmptyState title="Unable to load results" description={error || undefined} />;

  const items = data.items;
  const avgPct = items.length ? Math.round(items.reduce((s, r) => s + r.percentage, 0) / items.length) : 0;
  const bestRank = items.reduce<number | null>((b, r) => (r.rank && (!b || r.rank < b)) ? r.rank : b, null);

  const printReport = (r: ResultView) => {
    const win = window.open("", "_blank", "width=800,height=900");
    if (!win) return;
    const rows = (r.subjectMarks ?? []).map(m => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #eee">${m.subjectName}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${m.marks}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${m.maxMarks}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${m.grade}</td>
      </tr>
    `).join("");
    win.document.write(`
      <html><head><title>${r.examName} — Report Card</title>
      <style>body{font-family:Inter,system-ui,sans-serif;padding:40px;color:#0b1020}h1{color:#5C8DEF;margin-bottom:0}table{width:100%;border-collapse:collapse;margin-top:20px}th{text-align:left;padding:8px;border-bottom:2px solid #ddd;background:#f5f7fb}</style>
      </head><body>
        <h1>Kaliachak Abasik Mission</h1>
        <p style="color:#666;margin-top:0">Knowledge • Discipline • Character</p>
        <h2>${r.examName}</h2>
        <p><strong>Type:</strong> ${r.examType.replace("-", " ")} &nbsp;|&nbsp; <strong>Status:</strong> ${r.status.toUpperCase()} &nbsp;|&nbsp; ${r.rank ? `<strong>Rank:</strong> ${r.rank}` : ""}</p>
        <table><thead><tr><th>Subject</th><th style="text-align:right">Marks</th><th style="text-align:right">Max</th><th style="text-align:center">Grade</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><td style="padding:10px;font-weight:bold">Total</td><td style="padding:10px;text-align:right;font-weight:bold">${r.totalMarks}</td><td style="padding:10px;text-align:right;font-weight:bold">${r.maxMarks}</td><td style="padding:10px;text-align:center;font-weight:bold">${r.grade} (${Math.round(r.percentage)}%)</td></tr></tfoot>
        </table>
        ${r.remarks ? `<p style="margin-top:24px"><strong>Remarks:</strong> ${r.remarks}</p>` : ""}
        <p style="margin-top:60px;color:#999;font-size:12px">Generated on ${new Date().toLocaleString()} • Kaliachak Abasik Mission Smart School Portal</p>
      </body></html>
    `);
    win.document.close();
    setTimeout(() => win.print(), 250);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Results" subtitle="Published exam results and printable report cards." />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard label="Overall Average" value={`${avgPct}%`} icon={<TrendingUp className="h-4 w-4" />} accent={avgPct >= 75 ? "success" : "warning"} />
        <StatCard label="Exams" value={items.length} icon={<Award className="h-4 w-4" />} accent="info" />
        <StatCard label="Best Rank" value={bestRank ? `#${bestRank}` : "—"} icon={<Trophy className="h-4 w-4" />} accent="default" />
      </div>

      <div className="space-y-4">
        {items.length === 0 ? (
          <GlassCard><EmptyState title="No published results" description="Results will appear here once published by the school." /></GlassCard>
        ) : (
          items.map(r => (
            <GlassCard key={r.id}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-semibold">{r.examName}</h3>
                  <p className="text-xs text-muted-foreground capitalize">{r.examType.replace("-", " ")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  <button onClick={() => printReport(r)} className="rounded-lg glass-soft px-3 py-1.5 text-xs flex items-center gap-1.5 hover:bg-card/80">
                    <Printer className="h-3.5 w-3.5" /> Print
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <div className="glass-soft rounded-xl p-3">
                  <p className="text-[10px] text-muted-foreground uppercase">Total</p>
                  <p className="text-lg font-bold">{r.totalMarks}<span className="text-xs text-muted-foreground">/{r.maxMarks}</span></p>
                </div>
                <div className="glass-soft rounded-xl p-3">
                  <p className="text-[10px] text-muted-foreground uppercase">Percentage</p>
                  <p className="text-lg font-bold tabular-nums">{Math.round(r.percentage)}%</p>
                </div>
                <div className="glass-soft rounded-xl p-3">
                  <p className="text-[10px] text-muted-foreground uppercase">Grade</p>
                  <p className="text-lg font-bold">{r.grade}</p>
                </div>
                <div className="glass-soft rounded-xl p-3">
                  <p className="text-[10px] text-muted-foreground uppercase">Rank</p>
                  <p className="text-lg font-bold">{r.rank ? `#${r.rank}` : "—"}</p>
                </div>
              </div>

              {r.subjectMarks && r.subjectMarks.length > 0 && (
                <>
                  <SectionTitle title="Subject-wise Marks" />
                  <div className="space-y-2">
                    {r.subjectMarks.map((m, i) => {
                      const pct = Math.round((m.marks / m.maxMarks) * 100);
                      return (
                        <div key={i} className="flex items-center gap-3 glass-soft rounded-xl p-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{m.subjectName}</p>
                            <p className="text-[11px] text-muted-foreground">{m.marks}/{m.maxMarks} • {m.grade}</p>
                          </div>
                          <div className="w-32 hidden sm:block">
                            <ProgressBar value={pct} />
                          </div>
                          <span className="text-sm font-bold w-12 text-right">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {r.remarks && (
                <div className="mt-4 glass-soft rounded-xl p-3 text-sm italic text-muted-foreground">
                  “{r.remarks}”
                </div>
              )}
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
}
