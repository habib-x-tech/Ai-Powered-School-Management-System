"use client";
import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { Landing } from "@/components/kam/landing";
import { LoginDialog } from "@/components/kam/login-dialog";
import { Loader2 } from "lucide-react";
import { KamLogo } from "@/components/kam/primitives";
import { AdminApp } from "@/components/kam/admin-app";
import { TeacherApp } from "@/components/kam/teacher-app";
import { StudentApp } from "@/components/kam/student-app";

function Root() {
  const { user, loading } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginRole, setLoginRole] = useState<"student" | "teacher" | "admin">("student");

  useEffect(() => {
    if (!loading && !user) {
      // Don't auto-open — let user explore landing first
    }
  }, [loading, user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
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

  return (
    <>
      <Landing onLogin={(role) => {
        if (role) setLoginRole(role);
        setLoginOpen(true);
      }} />
      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        defaultRole={loginRole}
      />
    </>
  );
}

export default function Home() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}
