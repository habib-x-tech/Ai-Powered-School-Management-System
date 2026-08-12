"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, GraduationCap, Users, Shield, Loader2, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { KamLogo } from "@/components/kam/primitives";
import { branding } from "@/lib/branding";
import { cn } from "@/lib/utils";

interface LoginDialogProps {
  open: boolean;
  onClose: () => void;
  defaultRole?: "student" | "teacher" | "admin";
}

const ROLE_TABS: { key: "student" | "teacher" | "admin"; label: string; icon: React.ComponentType<{ className?: string }>; email: string; password: string; }[] = [
  { key: "student", label: "Student", icon: GraduationCap, email: "student@kaliachakmission.edu.in", password: "student123" },
  { key: "teacher", label: "Teacher", icon: Users, email: "rina.k@kaliachakmission.edu.in", password: "teacher123" },
  { key: "admin", label: "Admin", icon: Shield, email: "admin@kaliachakmission.edu.in", password: "admin123" },
];

export function LoginDialog({ open, onClose, defaultRole }: LoginDialogProps) {
  const { login } = useAuth();
  const [role, setRole] = useState<"student" | "teacher" | "admin">(defaultRole ?? "student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [forgotSent, setForgotSent] = useState(false);

  useEffect(() => {
    if (open) {
      const tab = ROLE_TABS.find(t => t.key === (defaultRole ?? role));
      if (tab) {
        setEmail(tab.email);
        setPassword(tab.password);
      }
      setError(null);
      setMode("login");
      setForgotSent(false);
    }
  }, [open, defaultRole]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "forgot") {
        await fetch("/api/auth/forgot", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        setForgotSent(true);
      } else {
        const res = await login(email, password);
        if (!res.ok) setError(res.error || "Login failed");
        else onClose();
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.18 }}
          className="glass-strong rounded-3xl w-full max-w-md p-6 sm:p-8 premium-shadow relative"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 rounded-lg p-1.5 hover:bg-muted/40"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center mb-5">
            <KamLogo size={48} className="mb-3" />
            <h2 className="text-xl font-bold">{branding.name}</h2>
            <p className="text-xs text-muted-foreground">{branding.tagline}</p>
          </div>

          {mode === "login" && (
            <>
              <div className="grid grid-cols-3 gap-2 mb-5 p-1 glass-soft rounded-xl">
                {ROLE_TABS.map(t => (
                  <button
                    key={t.key}
                    onClick={() => { setRole(t.key); setEmail(t.email); setPassword(t.password); setError(null); }}
                    className={cn(
                      "flex flex-col items-center gap-1 py-2 rounded-lg text-xs font-medium transition-colors",
                      role === t.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <t.icon className="h-4 w-4" />
                    {t.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground mb-4 text-center">
                Demo {role} credentials are pre-filled. Click Sign In to explore.
              </p>
            </>
          )}

          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full glass-input px-4 py-2.5 text-sm rounded-xl outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="you@kaliachakmission.edu.in"
                autoComplete="email"
              />
            </div>
            {mode === "login" && (
              <div>
                <label className="text-xs text-muted-foreground">Password</label>
                <div className="relative mt-1">
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full glass-input px-4 py-2.5 text-sm rounded-xl outline-none focus:ring-2 focus:ring-primary/30 pr-10"
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {error && <p className="text-xs text-rose-500 px-1">{error}</p>}
            {mode === "forgot" && forgotSent && (
              <p className="text-xs text-emerald-500 px-1">If an account exists, reset instructions have been sent.</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "login" ? "Sign In" : "Send Reset Link"}
            </button>
          </form>

          {mode === "login" ? (
            <button
              onClick={() => { setMode("forgot"); setError(null); }}
              className="mt-4 text-xs text-muted-foreground hover:text-primary w-full text-center"
            >
              Forgot password?
            </button>
          ) : (
            <button
              onClick={() => { setMode("login"); setForgotSent(false); }}
              className="mt-4 text-xs text-muted-foreground hover:text-primary w-full text-center"
            >
              ← Back to sign in
            </button>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
