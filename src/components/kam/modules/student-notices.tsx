"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge } from "@/components/kam/primitives";
import { Bell, Pin, Paperclip, Calendar } from "lucide-react";
import { motion } from "framer-motion";

interface Notice {
  id: string; title: string; content: string; audience: string; category: string;
  pinned: boolean; publishDate: string; expiryDate: string | null; authorId: string | null;
  attachment: string | null; className?: string | null;
}

const CATEGORY_COLORS: Record<string, string> = {
  general: "info",
  exam: "warning",
  event: "default",
  urgent: "danger",
  holiday: "success",
};

export function StudentNotices() {
  const { data, loading, error } = useApi<{ items: Notice[] }>("/api/notices");

  if (loading) return <LoadingState label="Loading notices…" />;
  if (error || !data) return <EmptyState title="Unable to load notices" description={error || undefined} />;

  const pinned = data.items.filter(n => n.pinned);
  const rest = data.items.filter(n => !n.pinned);

  return (
    <div className="space-y-6">
      <PageHeader title="Notices" subtitle="School announcements, exam notices, and important updates." />

      {pinned.length > 0 && (
        <div className="space-y-3">
          {pinned.map(n => (
            <NoticeCard key={n.id} n={n} pinned />
          ))}
        </div>
      )}

      {rest.length === 0 ? (
        <GlassCard><EmptyState title="No notices" icon={<Bell className="h-5 w-5" />} /></GlassCard>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {rest.map(n => (
            <NoticeCard key={n.id} n={n} />
          ))}
        </div>
      )}
    </div>
  );
}

function NoticeCard({ n, pinned }: { n: Notice; pinned?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <GlassCard className={pinned ? "border-primary/40" : ""}>
        <div className="flex items-start gap-2 mb-2">
          {pinned && <Pin className="h-3.5 w-3.5 text-primary mt-1 shrink-0" />}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold">{n.title}</h3>
            <div className="flex flex-wrap gap-2 mt-1 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(n.publishDate).toLocaleDateString()}</span>
              <StatusBadge status={n.category === "urgent" ? "absent" : n.category === "exam" ? "late" : n.category === "event" ? "in-review" : "active"} />
              {n.className && <span className="px-1.5 py-0.5 rounded bg-muted/40">Class {n.className}</span>}
            </div>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{n.content}</p>
        {n.attachment && (
          <a href={n.attachment} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
            <Paperclip className="h-3 w-3" /> View attachment
          </a>
        )}
        {n.expiryDate && (
          <p className="text-[10px] text-muted-foreground mt-2">Valid until {new Date(n.expiryDate).toLocaleDateString()}</p>
        )}
      </GlassCard>
    </motion.div>
  );
}
