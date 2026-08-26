"use client";
import { useEffect, useRef, useState } from "react";
import { useApi, apiPost } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, ProgressBar, SectionTitle, ErrorState } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Upload, ClipboardCheck, Check, Loader2, Image as ImageIcon, Sparkles, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ClassView, SubjectView } from "@/types";

type Method = "manual" | "photo" | "camera";

interface AttendanceStudent {
  id: string; rollNumber: string; name: string; sectionName: string | null;
  photo: string | null; faceEnrolled: boolean;
  status: "present" | "absent" | "late" | "excused" | "not-marked";
  method: string | null; confidence: number | null;
}

interface FaceMatch { studentId: string; studentName: string; confidence: number; faceIndex: number; distance?: number }
interface DetectResult {
  detections: { bbox: [number, number, number, number]; confidence: number; faceIndex?: number }[];
  matches: FaceMatch[];
  unmatched: number;
  faceCount?: number;
  description?: string;
  enrolled: { id: string; name: string; rollNumber: string }[];
  note: string;
}

export function TeacherAttendance() {
  const { data: classData, loading: classesLoading } = useApi<{ items: ClassView[] }>("/api/classes");
  const { data: subjectData } = useApi<{ items: SubjectView[] }>("/api/subjects");

  const [classId, setClassId] = useState<string>("");
  const [sectionId, setSectionId] = useState<string>("");
  const [subjectId, setSubjectId] = useState<string>("");
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<Method>("manual");

  // Auto-select first class once classes load
  useEffect(() => {
    if (classData?.items && classData.items.length > 0 && !classId) {
      setClassId(classData.items[0].id);
    }
  }, [classData, classId]);

  const apiUrl = classId
    ? `/api/attendance?classId=${classId}&date=${date}${sectionId ? `&sectionId=${sectionId}` : ""}`
    : null;

  const { data, loading, error, refetch } = useApi<{
    sessions: { id: string; method: string; subjectId: string; teacherName: string; presentCount: number; totalCount: number; note: string | null }[];
    students: AttendanceStudent[];
  }>(apiUrl);

  const [statuses, setStatuses] = useState<Record<string, { status: string; confidence: number | null }>>({});
  const [saving, setSaving] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [detectResult, setDetectResult] = useState<DetectResult | null>(null);

  const aiEnabled = true;

  useEffect(() => {
    if (data) {
      const map: Record<string, { status: string; confidence: number | null }> = {};
      for (const s of data.students) {
        map[s.id] = { status: s.status, confidence: s.confidence };
      }
      setStatuses(map);
    }
  }, [data]);

  const setStatus = (studentId: string, status: string) => {
    setStatuses(prev => ({ ...prev, [studentId]: { ...prev[studentId], status } }));
  };

  const markAllPresent = () => {
    const map: Record<string, { status: string; confidence: number | null }> = {};
    for (const s of data?.students ?? []) map[s.id] = { status: "present", confidence: null };
    setStatuses(map);
    toast.success("All students marked present.");
  };

  const markAllAbsent = () => {
    const map: Record<string, { status: string; confidence: number | null }> = {};
    for (const s of data?.students ?? []) map[s.id] = { status: "absent", confidence: null };
    setStatuses(map);
    toast.info("All students marked absent.");
  };

  const markUnmarkedAbsent = () => {
    setStatuses(prev => {
      const next = { ...prev };
      for (const s of data?.students ?? []) {
        if (!next[s.id] || next[s.id].status === "not-marked") {
          next[s.id] = { status: "absent", confidence: null };
        }
      }
      return next;
    });
    toast.info("Unmarked students set to absent.");
  };

  const save = async () => {
    if (!classId || !data) return;
    setSaving(true);
    try {
      const records = (data.students ?? []).map(s => ({
        studentId: s.id,
        status: statuses[s.id]?.status === "not-marked" ? "absent" : (statuses[s.id]?.status ?? "absent"),
        confidence: statuses[s.id]?.confidence ?? null,
      }));
      await apiPost("/api/attendance", {
        classId, sectionId: sectionId || null, subjectId: subjectId || null, date, method, records,
      });
      const presentCount = records.filter(r => r.status === "present").length;
      toast.success(`Attendance saved — ${presentCount}/${records.length} present.`);
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  // ----- Photo / Camera AI detect -----
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const runDetect = async (imageData: string) => {
    if (!classId) { toast.error("Select a class first."); return; }
    setDetecting(true);
    setDetectResult(null);
    try {
      const res = await apiPost("/api/attendance", {
        action: "detect", classId, sectionId, subjectId, date,
        method, imageData, action_type: "detect",
      }) as unknown as DetectResult;
      setDetectResult(res);
      // Pre-fill statuses: matched students = present, all others stay "not-marked"
      // (teacher must manually mark absent — AI should NOT auto-mark absent)
      const newStatuses: Record<string, { status: string; confidence: number | null }> = {};
      for (const m of res.matches) {
        newStatuses[m.studentId] = { status: "present", confidence: m.confidence };
      }
      // Keep all other students as "not-marked" — teacher decides
      for (const s of data?.students ?? []) {
        if (!newStatuses[s.id]) {
          newStatuses[s.id] = { status: "not-marked", confidence: null };
        }
      }
      setStatuses(newStatuses);
      toast.info(`AI detected ${res.matches.length} student(s) (advisory only — please confirm).`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setDetecting(false);
    }
  };

  const handlePhotoUpload = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      await runDetect(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (e) {
      toast.error("Camera access denied or unavailable.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const captureFrame = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    stopCamera();
    await runDetect(dataUrl);
  };

  useEffect(() => () => stopCamera(), []);

  // Count only actively-marked students for the live summary. "not-marked"
  // students are excluded so the percentage doesn't artificially drop to 0%.
  const presentCount = Object.values(statuses).filter(s => s.status === "present").length;
  const absentCount = Object.values(statuses).filter(s => s.status === "absent").length;
  const lateCount = Object.values(statuses).filter(s => s.status === "late").length;
  const markedCount = presentCount + absentCount + lateCount;
  const total = data?.students.length ?? 0;
  const notMarkedCount = total - markedCount;
  // Percentage is based on MARKED students only — so an unmarked class shows
  // "—" instead of a misleading 0%.
  const livePercentage = markedCount > 0 ? Math.round((presentCount / markedCount) * 100) : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" subtitle="Take attendance manually, by classroom photo, or live camera with AI assistance." />

      <GlassCard>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-muted-foreground">Class</label>
            <Select value={classId} onValueChange={(v) => { setClassId(v); setSectionId(""); }}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select class" /></SelectTrigger>
              <SelectContent>
                {classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Section</label>
            <Select value={sectionId} onValueChange={setSectionId} disabled={!classId}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="All sections" /></SelectTrigger>
              <SelectContent>
                {classData?.items.find(c => c.id === classId)?.sections.map(s => <SelectItem key={s.id} value={s.id}>Section {s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Subject</label>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="General" /></SelectTrigger>
              <SelectContent>
                {subjectData?.items.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full glass-input rounded-xl px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(["manual", "photo", "camera"] as const).map(m => (
            <button
              key={m}
              onClick={() => { setMethod(m); setDetectResult(null); }}
              className={cn(
                "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium border transition-all",
                method === m ? "bg-primary text-primary-foreground border-primary" : "glass-soft border-border/40 hover:bg-card/80"
              )}
            >
              {m === "manual" && <ClipboardCheck className="h-4 w-4" />}
              {m === "photo" && <Upload className="h-4 w-4" />}
              {m === "camera" && <Camera className="h-4 w-4" />}
              <span className="capitalize">{m}</span>
              {(m === "photo" || m === "camera") && (
                <span className="text-[9px] opacity-70 ml-1 px-1.5 py-0.5 rounded bg-white/10">AI</span>
              )}
            </button>
          ))}
        </div>

        {(method === "photo" || method === "camera") && (
          <div className="mt-3 rounded-xl bg-primary/5 border border-primary/15 p-3 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 inline mr-1 text-primary" />
            AI predictions are advisory only — you must confirm attendance before saving. {!aiEnabled && <span className="text-amber-500">AI provider is currently set to "mock" (returns demo predictions).</span>}
          </div>
        )}
      </GlassCard>

      {/* Photo / camera capture UI */}
      {(method === "photo" || method === "camera") && (
        <GlassCard>
          <SectionTitle title={method === "photo" ? "Upload Classroom Photo" : "Live Camera Capture"} />
          {method === "photo" ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border/60 rounded-2xl p-8 text-center cursor-pointer hover:bg-card/40 transition-colors"
            >
              <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">Click to upload classroom photo</p>
              <p className="text-[11px] text-muted-foreground">JPG, PNG up to 10 MB</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handlePhotoUpload(f); }}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-black/60 glass-soft">
                <video ref={videoRef} className={cn("w-full h-full object-cover", !cameraActive && "hidden")} playsInline muted />
                {!cameraActive && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Button onClick={startCamera} variant="outline">
                      <Camera className="h-4 w-4 mr-2" /> Start Camera
                    </Button>
                  </div>
                )}
                {cameraActive && (
                  <>
                    <div className="absolute top-2 left-2 flex items-center gap-1 rounded-lg bg-black/60 px-2 py-1 text-[10px] text-white">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" /> LIVE
                    </div>
                    <div className="absolute bottom-2 inset-x-2 flex gap-2">
                      <Button onClick={captureFrame} className="flex-1"><Camera className="h-4 w-4 mr-2" /> Capture & Detect</Button>
                      <Button onClick={stopCamera} variant="outline">Cancel</Button>
                    </div>
                  </>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>
            </div>
          )}

          {detecting && (
            <div className="mt-3 flex items-center justify-center gap-2 py-4">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Processing image with face recognition…</p>
            </div>
          )}

          {detectResult && (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="glass-soft rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-500">{detectResult.matches.length}</p>
                  <p className="text-[10px] text-muted-foreground">Recognized</p>
                </div>
                <div className="glass-soft rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-amber-500">{detectResult.unmatched}</p>
                  <p className="text-[10px] text-muted-foreground">Unmatched faces</p>
                </div>
                <div className="glass-soft rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold">{detectResult.enrolled.length}</p>
                  <p className="text-[10px] text-muted-foreground">Enrolled</p>
                </div>
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-2">
                {detectResult.matches.map((m, i) => (
                  <div key={i} className="flex items-center justify-between glass-soft rounded-lg p-2 text-xs">
                    <span className="font-medium">{m.studentName}</span>
                    <div className="flex items-center gap-2">
                      {m.distance !== undefined && (
                        <span className="text-[10px] text-muted-foreground font-mono">
                          d={m.distance.toFixed(3)}
                        </span>
                      )}
                      <span className={
                        m.confidence >= 0.8 ? "text-emerald-500 font-medium" :
                        m.confidence >= 0.6 ? "text-lime-500" :
                        "text-amber-500"
                      }>
                        {Math.round(m.confidence * 100)}% match
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground italic">{detectResult.note}</p>
              <Button onClick={() => setDetectResult(null)} variant="ghost" size="sm">
                <RefreshCw className="h-3.5 w-3.5 mr-2" /> Run again
              </Button>
            </div>
          )}
        </GlassCard>
      )}

      {/* Student list with status */}
      {classesLoading && <LoadingState label="Loading students…" />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {data && (
        <>
          <GlassCard>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
              <div>
                <h3 className="font-semibold">Students — {data.students.length}</h3>
                <p className="text-xs text-muted-foreground">
                  {markedCount > 0 ? (
                    <>
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">{presentCount} present</span>
                      {" • "}
                      <span className="text-rose-600 dark:text-rose-400 font-medium">{absentCount} absent</span>
                      {lateCount > 0 && <>{" • "}
                        <span className="text-amber-600 dark:text-amber-400 font-medium">{lateCount} late</span>
                      </>}
                      {notMarkedCount > 0 && <>{" • "}
                        <span className="text-muted-foreground font-medium">{notMarkedCount} not marked</span>
                      </>}
                      {" • "}
                      <span className="font-semibold text-foreground">{livePercentage}%</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">Mark students to see live summary</span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={markAllPresent} variant="outline" size="sm" className="text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10">
                  <Check className="h-3.5 w-3.5 mr-1" /> All Present
                </Button>
                <Button onClick={markAllAbsent} variant="outline" size="sm" className="text-rose-600 border-rose-500/30 hover:bg-rose-500/10">
                  All Absent
                </Button>
                {notMarkedCount > 0 && markedCount > 0 && (
                  <Button onClick={markUnmarkedAbsent} variant="ghost" size="sm" className="text-xs text-muted-foreground">
                    Rest Absent
                  </Button>
                )}
                <Button onClick={save} disabled={saving || !classId || (data.students.length === 0)} className="bg-primary text-primary-foreground">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
                  Save Attendance
                </Button>
              </div>
            </div>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2">
              {data.students.length === 0 ? (
                <EmptyState title="No students in this class" />
              ) : data.students.map(s => {
                const cur = statuses[s.id] ?? { status: "not-marked", confidence: null };
                const isMarked = cur.status !== "not-marked";
                return (
                  <div key={s.id} className={`flex items-center gap-3 glass-soft rounded-xl p-3 transition-all ${!isMarked ? "opacity-70" : ""}`}>
                    <div className="text-xs font-mono text-muted-foreground w-10 shrink-0">{s.rollNumber}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{s.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {s.sectionName ? `Sec ${s.sectionName}` : ""} {s.faceEnrolled ? "• Face enrolled" : ""}
                        {cur.confidence !== null && method !== "manual" && (
                          <span className="ml-1 text-primary">• {Math.round(cur.confidence * 100)}% AI</span>
                        )}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {["present", "absent", "late"].map(st => (
                        <button
                          key={st}
                          onClick={() => setStatus(s.id, st)}
                          className={cn(
                            "rounded-lg px-2.5 py-1 text-[11px] font-medium border transition-all capitalize",
                            cur.status === st
                              ? st === "present" ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/30"
                              : st === "absent" ? "bg-rose-500/15 text-rose-600 border-rose-500/30"
                              : "bg-amber-500/15 text-amber-600 border-amber-500/30"
                              : "glass-soft border-border/40 text-muted-foreground"
                          )}
                        >{st}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {data.sessions.length > 0 && (
            <GlassCard>
              <SectionTitle title={`Attendance Sessions on ${new Date(date).toLocaleDateString()}`} />
              <div className="space-y-2">
                {data.sessions.map(s => (
                  <div key={s.id} className="flex items-center justify-between glass-soft rounded-xl p-3">
                    <div>
                      <p className="text-sm font-medium capitalize">{s.method} attendance</p>
                      <p className="text-[11px] text-muted-foreground">{s.teacherName} • {s.note ?? ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">{s.presentCount}/{s.totalCount}</p>
                      <p className="text-[10px] text-muted-foreground">{Math.round((s.presentCount / Math.max(1, s.totalCount)) * 100)}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </>
      )}
    </div>
  );
}

