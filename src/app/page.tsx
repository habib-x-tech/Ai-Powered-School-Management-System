"use client";
import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { LoginDialog } from "@/components/kam/login-dialog";
import { Loader2 } from "lucide-react";
import { KamLogo } from "@/components/kam/primitives";
import { AdminApp } from "@/components/kam/admin-app";
import { TeacherApp } from "@/components/kam/teacher-app";
import { StudentApp } from "@/components/kam/student-app";

function Root() {
  const { user, loading } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);

  // If not logged in, open the login dialog automatically.
  useEffect(() => {
    if (!loading && !user) {
      setLoginOpen(true);
    }
  }, [loading, user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-white to-indigo-50 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900">
        <div className="flex flex-col items-center gap-3">
          <KamLogo size={48} className="animate-pulse-soft" />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading portal…
          </div>
        </div>
      </div>
    );
  }

  if (user) {
    if (user.role === "admin") return <AdminApp />;
    if (user.role === "teacher") return <TeacherApp />;
    return <StudentApp />;
  }

  // Not logged in — show clean login screen directly (no landing page)
  return (
    <div className="min-h-screen relative flex items-center justify-center bg-gradient-to-br from-sky-50 via-white to-indigo-50 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 overflow-hidden">
      {/* Soft decorative blobs */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-sky-300/30 dark:bg-sky-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-indigo-300/30 dark:bg-indigo-500/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-1/4 h-64 w-64 rounded-full bg-rose-200/20 dark:bg-rose-500/5 blur-3xl" />

      {/* Centered logo + welcome */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-6 text-center max-w-md">
        <KamLogo size={72} className="animate-pulse-soft" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-sky-600 to-indigo-600 dark:from-sky-400 dark:to-indigo-400 bg-clip-text text-transparent">
            Kaliachak Abasik Mission
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Smart School Portal • Sign in to continue
          </p>
        </div>

        <button
          onClick={() => setLoginOpen(true)}
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-8 py-3 text-sm font-medium text-white shadow-lg shadow-sky-500/25 hover:shadow-xl hover:shadow-sky-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          Sign In
        </button>

        <p className="text-[11px] text-muted-foreground/70">
          © {new Date().getFullYear()} Kaliachak Abasik Mission • Kaliachak, Malda, West Bengal
        </p>
      </div>

      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
      />
    </div>
  );
}

export default function Home() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}
