"use client";
import { useEffect, useState } from "react";
import { useApi, apiPatch } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle, StatusBadge } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Save, Loader2, Shield, Bell, Award, BookOpen, Camera } from "lucide-react";
import { toast } from "sonner";
import type { GradeRule } from "@/types";

export function AdminSettings() {
  const { data, loading, error, refetch } = useApi<{ settings: Record<string, string> }>("/api/settings");
  const [form, setForm] = useState<Record<string, string>>({});
  const [gradeRules, setGradeRules] = useState<GradeRule[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.settings) {
      setForm(data.settings);
      try { setGradeRules(JSON.parse(data.settings["grade.rules"] || "[]")); } catch {}
    }
  }, [data]);

  const save = async () => {
    setSaving(true);
    try {
      const payload: Record<string, string> = { ...form };
      payload["grade.rules"] = JSON.stringify(gradeRules);
      // Convert booleans
      payload["ai.attendance.enabled"] = form["ai.attendance.enabled"] === "true" ? "true" : "false";
      await apiPatch("/api/settings", payload);
      toast.success("Settings saved.");
      refetch();
    } catch (e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  };

  if (loading) return <LoadingState label="Loading settings…" />;
  if (error || !data) return <EmptyState title="Failed to load" description={error || undefined} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Configure school identity, attendance, grading, and AI features." action={
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />} Save Changes
        </Button>
      } />

      <div className="grid lg:grid-cols-2 gap-4">
        <GlassCard>
          <SectionTitle title="School Identity" accent="primary" action={<Shield className="h-4 w-4 text-muted-foreground" />} />
          <div className="space-y-3">
            <div><Label>School Name</Label><Input value={form["school.name"] ?? ""} onChange={(e) => setForm(f => ({ ...f, "school.name": e.target.value }))} className="mt-1 glass-input" /></div>
            <div><Label>Tagline</Label><Input value={form["school.tagline"] ?? ""} onChange={(e) => setForm(f => ({ ...f, "school.tagline": e.target.value }))} className="mt-1 glass-input" /></div>
            <div><Label>Address</Label><Input value={form["school.address"] ?? ""} onChange={(e) => setForm(f => ({ ...f, "school.address": e.target.value }))} className="mt-1 glass-input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Phone</Label><Input value={form["school.phone"] ?? ""} onChange={(e) => setForm(f => ({ ...f, "school.phone": e.target.value }))} className="mt-1 glass-input" /></div>
              <div><Label>Email</Label><Input value={form["school.email"] ?? ""} onChange={(e) => setForm(f => ({ ...f, "school.email": e.target.value }))} className="mt-1 glass-input" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Logo URL</Label><Input value={form["school.logo"] ?? ""} onChange={(e) => setForm(f => ({ ...f, "school.logo": e.target.value }))} className="mt-1 glass-input" /></div>
              <div><Label>Active Session</Label><Input value={form["academic.session"] ?? ""} onChange={(e) => setForm(f => ({ ...f, "academic.session": e.target.value }))} className="mt-1 glass-input" /></div>
            </div>
          </div>
        </GlassCard>

        <div className="space-y-4">
          <GlassCard>
            <SectionTitle title="Attendance" accent="success" action={<Camera className="h-4 w-4 text-muted-foreground" />} />
            <div className="space-y-3">
              <div><Label>Attendance Threshold (%)</Label><Input type="number" value={form["attendance.threshold"] ?? "75"} onChange={(e) => setForm(f => ({ ...f, "attendance.threshold": e.target.value }))} className="mt-1 glass-input" /></div>
              <div className="flex items-center justify-between rounded-xl glass-soft p-3">
                <div>
                  <p className="text-sm font-medium">AI Attendance</p>
                  <p className="text-xs text-muted-foreground">Enable face recognition for photo/camera attendance. When disabled, only manual mode is functional.</p>
                </div>
                <Switch
                  checked={form["ai.attendance.enabled"] === "true"}
                  onCheckedChange={(v) => setForm(f => ({ ...f, "ai.attendance.enabled": v ? "true" : "false" }))}
                />
              </div>
              <div><Label>Default Quiz Duration (min)</Label><Input type="number" value={form["quiz.defaultDuration"] ?? "30"} onChange={(e) => setForm(f => ({ ...f, "quiz.defaultDuration": e.target.value }))} className="mt-1 glass-input" /></div>
            </div>
          </GlassCard>

          <GlassCard>
            <SectionTitle title="Notifications" accent="warning" action={<Bell className="h-4 w-4 text-muted-foreground" />} />
            <div className="space-y-2">
              {[
                { key: "notification.newQuiz", label: "New Quiz", icon: BookOpen },
                { key: "notification.resultPublished", label: "Result Published", icon: Award },
                { key: "notification.examReminder", label: "Exam Reminders", icon: Award },
                { key: "notification.attendanceWarning", label: "Attendance Warnings", icon: Bell },
                { key: "notification.newNotice", label: "New Notices", icon: Bell },
                { key: "notification.syllabusUpdate", label: "Syllabus Updates", icon: BookOpen },
              ].map(n => (
                <div key={n.key} className="flex items-center justify-between rounded-xl glass-soft p-2.5">
                  <span className="text-sm flex items-center gap-2"><n.icon className="h-3.5 w-3.5 text-muted-foreground" /> {n.label}</span>
                  <Switch checked={form[n.key] === "true"} onCheckedChange={(v) => setForm(f => ({ ...f, [n.key]: v ? "true" : "false" }))} />
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>

      <GlassCard>
        <SectionTitle title="Grading Rules" accent="info" action={<Award className="h-4 w-4 text-muted-foreground" />} />
        <p className="text-xs text-muted-foreground mb-3">Configure grade brackets. Students below 40% are marked as Fail by default.</p>
        <div className="space-y-2">
          {gradeRules.map((r, i) => (
            <div key={i} className="grid grid-cols-2 sm:grid-cols-5 gap-2 glass-soft rounded-xl p-2 items-center">
              <Input type="number" value={r.minPercentage} onChange={(e) => setGradeRules(rs => rs.map((x, j) => j === i ? { ...x, minPercentage: Number(e.target.value) } : x))} className="glass-input text-xs h-8" />
              <Input type="number" value={r.maxPercentage} onChange={(e) => setGradeRules(rs => rs.map((x, j) => j === i ? { ...x, maxPercentage: Number(e.target.value) } : x))} className="glass-input text-xs h-8" />
              <Input value={r.grade} onChange={(e) => setGradeRules(rs => rs.map((x, j) => j === i ? { ...x, grade: e.target.value } : x))} className="glass-input text-xs h-8" />
              <Input value={r.description} onChange={(e) => setGradeRules(rs => rs.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} className="glass-input text-xs h-8" />
              <div className="flex items-center justify-between px-2">
                <StatusBadge status={r.isPassing ? "pass" : "fail"} />
                <button onClick={() => setGradeRules(rs => rs.filter((_, j) => j !== i))} className="text-rose-500 text-xs">Remove</button>
              </div>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setGradeRules(rs => [...rs, { minPercentage: 0, maxPercentage: 0, grade: "F", description: "Fail", isPassing: false }])}>
          + Add Grade
        </Button>
      </GlassCard>
    </div>
  );
}
