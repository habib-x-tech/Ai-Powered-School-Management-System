"use client";
import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, LogOut, Bell, ChevronRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useApi } from "@/hooks/use-api";
import { KamLogo } from "@/components/kam/primitives";
import { ThemeToggle } from "@/components/kam/theme-toggle";
import { branding } from "@/lib/branding";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

export interface NavItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface DashboardShellProps {
  navItems: NavItem[];
  activeKey: string;
  onNavigate: (key: string) => void;
  children: ReactNode;
}

export function DashboardShell({ navItems, activeKey, onNavigate, children }: DashboardShellProps) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { data: notifData } = useApi<{ unreadCount: number }>("/api/notifications");

  const activeItem = navItems.find(n => n.key === activeKey);

  const navigate = (key: string) => {
    onNavigate(key);
    setSidebarOpen(false);
    setMobileNavOpen(false);
  };

  const initials = (user?.name || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar — Fixed, water morphism glass */}
      <aside
        className={cn(
          "hidden lg:flex flex-col w-[15.5rem] shrink-0 fixed top-0 left-0 bottom-0 z-40",
          "bg-white/40 dark:bg-[oklch(0.19_0.008_285)]/70 backdrop-blur-2xl",
        )}
        style={{
          backgroundImage: "linear-gradient(180deg, oklch(0.60 0.20 275 / 0.06) 0%, oklch(0.96 0.005 265 / 0.3) 40%, oklch(0.60 0.20 275 / 0.03) 100%)",
          boxShadow: "inset 1px 0 0 0 oklch(1 0 0 / 0.15), inset -1px 0 0 0 oklch(0 0 0 / 0.03), 4px 0 24px -8px oklch(0 0 0 / 0.06)",
          borderRight: "1px solid oklch(1 0 0 / 0.15)",
        }}
      >
        <div className="px-5 py-5 flex items-center gap-3">
          <KamLogo size={36} />
          <div className="leading-tight min-w-0">
            <p className="text-[0.825rem] font-semibold tracking-tight truncate text-foreground">{branding.name}</p>
            <p className="text-[10px] text-muted-foreground capitalize">{user?.role} portal</p>
          </div>
        </div>
        <div className="hairline mx-4" />
        <nav className="flex-1 px-3 py-3 overflow-y-auto">
          {navItems.map(item => {
            const isActive = activeKey === item.key;
            return (
              <button
                key={item.key}
                onClick={() => navigate(item.key)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-[0.625rem] text-[0.825rem] transition-all duration-200 mb-0.5 relative overflow-hidden",
                  isActive
                    ? "text-primary-foreground font-semibold"
                    : "text-foreground/70 hover:text-foreground font-medium"
                )}
              >
                {isActive && (
                  <>
                    {/* Water morphism active pill — glossy gradient with inner light refraction */}
                    <span
                      className="absolute inset-0 rounded-[0.625rem]"
                      style={{
                        background: "linear-gradient(135deg, oklch(0.60 0.20 275 / 0.95) 0%, oklch(0.55 0.20 275 / 0.9) 50%, oklch(0.60 0.20 275 / 0.92) 100%)",
                        boxShadow: "inset 0 1px 0 0 oklch(1 0 0 / 0.35), inset 0 -1px 0 0 oklch(0 0 0 / 0.12), inset 1px 0 0 0 oklch(1 0 0 / 0.08), 0 2px 12px -2px oklch(0.60 0.20 275 / 0.35)",
                      }}
                    />
                    {/* Glossy top sheen — the "water" highlight */}
                    <span
                      className="absolute inset-x-1 top-0 h-1/2 rounded-t-[0.5rem] pointer-events-none"
                      style={{ background: "linear-gradient(180deg, oklch(1 0 0 / 0.18) 0%, transparent 100%)" }}
                    />
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-white/50 z-10" />
                  </>
                )}
                {/* Water morphism hover wash for inactive items */}
                {!isActive && (
                  <span className="absolute inset-0 rounded-[0.625rem] bg-transparent hover:bg-primary/8 transition-colors duration-200" />
                )}
                <item.icon className={cn("h-[18px] w-[18px] shrink-0 relative z-10 transition-colors", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                <span className="flex-1 text-left truncate relative z-10">{item.label}</span>
                {item.badge ? (
                  <Badge variant="secondary" className="h-5 px-1.5 text-[10px] rounded-full relative z-10">{item.badge}</Badge>
                ) : null}
              </button>
            );
          })}
        </nav>
        <div className="hairline mx-4" />
        <div className="p-3">
          <div
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-[0.75rem] relative overflow-hidden"
            style={{
              background: "oklch(1 0 0 / 0.5)",
              boxShadow: "inset 0 1px 0 0 oklch(1 0 0 / 0.3), inset 0 0 0 1px oklch(0.60 0.20 275 / 0.08)",
            }}
          >
            <Avatar className="h-8 w-8 rounded-[0.625rem] relative z-10">
              <AvatarFallback className="text-xs bg-primary/15 text-primary rounded-[0.625rem] font-semibold">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0 relative z-10">
              <p className="text-xs font-medium truncate">{user?.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
            </div>
            <button
              onClick={() => logout()}
              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors relative z-10"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 30, stiffness: 280 }}
              className="w-64 h-full flex flex-col bg-white/40 dark:bg-[oklch(0.19_0.008_285)]/70 backdrop-blur-2xl"
              style={{
                backgroundImage: "linear-gradient(180deg, oklch(0.60 0.20 275 / 0.06) 0%, oklch(0.96 0.005 265 / 0.3) 40%, oklch(0.60 0.20 275 / 0.03) 100%)",
                boxShadow: "inset 1px 0 0 0 oklch(1 0 0 / 0.15)",
                borderRight: "1px solid oklch(1 0 0 / 0.15)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <KamLogo size={32} />
                  <p className="text-sm font-semibold text-foreground">{branding.name}</p>
                </div>
                <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg hover:bg-primary/8 text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex-1 px-3 py-3 overflow-y-auto">
                {navItems.map(item => {
                  const isActive = activeKey === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => navigate(item.key)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-[0.625rem] text-[0.825rem] transition-all duration-200 mb-0.5 relative overflow-hidden",
                        isActive
                          ? "text-primary-foreground font-semibold"
                          : "text-foreground/70 hover:text-foreground font-medium"
                      )}
                    >
                      {isActive && (
                        <>
                          <span
                            className="absolute inset-0 rounded-[0.625rem]"
                            style={{
                              background: "linear-gradient(135deg, oklch(0.60 0.20 275 / 0.95) 0%, oklch(0.55 0.20 275 / 0.9) 50%, oklch(0.60 0.20 275 / 0.92) 100%)",
                              boxShadow: "inset 0 1px 0 0 oklch(1 0 0 / 0.35), inset 0 -1px 0 0 oklch(0 0 0 / 0.12), 0 2px 12px -2px oklch(0.60 0.20 275 / 0.35)",
                            }}
                          />
                          <span
                            className="absolute inset-x-1 top-0 h-1/2 rounded-t-[0.5rem] pointer-events-none"
                            style={{ background: "linear-gradient(180deg, oklch(1 0 0 / 0.18) 0%, transparent 100%)" }}
                          />
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-white/50 z-10" />
                        </>
                      )}
                      {!isActive && (
                        <span className="absolute inset-0 rounded-[0.625rem] bg-transparent hover:bg-primary/8 transition-colors duration-200" />
                      )}
                      <item.icon className={cn("h-[18px] w-[18px] shrink-0 relative z-10", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                      <span className="flex-1 text-left truncate relative z-10">{item.label}</span>
                      {item.badge ? <Badge variant="secondary" className="h-5 px-1.5 text-[10px] rounded-full relative z-10">{item.badge}</Badge> : null}
                    </button>
                  );
                })}
              </nav>
              <div className="p-3 border-t border-border/40">
                <button
                  onClick={() => logout()}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-rose-500 hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content — offset for fixed sidebar */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-[15.5rem]">
        {/* Top bar — Water morphism frosted glass */}
        <header
          className="sticky top-0 z-30 safe-top border-b border-white/15 dark:border-white/8 bg-white/50 dark:bg-white/5 backdrop-blur-xl"
          style={{ boxShadow: "inset 0 -1px 0 0 oklch(0 0 0 / 0.04)" }}
        >
          <div className="flex items-center justify-between px-4 sm:px-6 h-14">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-[0.625rem] p-1.5 hover:bg-muted/50 transition-colors"
                aria-label="Open menu"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                {activeItem && (
                  <div className="rounded-[0.5rem] bg-primary/10 p-1.5 hidden sm:block">
                    <activeItem.icon className="h-3.5 w-3.5 text-primary shrink-0" />
                  </div>
                )}
                <h1 className="text-[0.95rem] font-semibold tracking-tight truncate">{activeItem?.label}</h1>
                <ChevronRight className="h-3 w-3 text-muted-foreground/60 hidden sm:block shrink-0" />
                <span className="text-[11px] text-muted-foreground/80 hidden sm:block capitalize font-medium">{user?.role}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-1.5">
              <ThemeToggle />
              <NotificationsBell unread={notifData?.unreadCount ?? 0} onNavigate={navigate} />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="rounded-[0.625rem] hover:ring-2 ring-primary/25 transition p-0.5" aria-label="User menu">
                    <Avatar className="h-7 w-7 rounded-[0.5rem]">
                      <AvatarFallback className="text-[11px] bg-primary/15 text-primary rounded-[0.5rem] font-semibold">{initials}</AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 glass-strong">
                  <DropdownMenuLabel>
                    <p className="text-sm font-medium">{user?.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("profile")}>
                    <Bell className="h-4 w-4 mr-2" /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("settings")} className="lg:hidden">
                    <Bell className="h-4 w-4 mr-2" /> Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()} className="text-rose-500">
                    <LogOut className="h-4 w-4 mr-2" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 px-4 sm:px-6 py-5 pb-24 lg:pb-6 max-w-7xl w-full mx-auto">
          <div key={activeKey} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile bottom nav — Water morphism glass */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 safe-bottom bg-white/40 dark:bg-[oklch(0.19_0.008_285)]/70 backdrop-blur-2xl"
        style={{
          borderTop: "1px solid oklch(1 0 0 / 0.15)",
          boxShadow: "inset 0 1px 0 0 oklch(1 0 0 / 0.15), 0 -4px 20px -4px oklch(0 0 0 / 0.06)",
        }}
      >
        <div className="flex items-center justify-around px-1.5 py-1.5">
          {navItems.slice(0, 5).map(item => {
            const isActive = activeKey === item.key;
            return (
              <button
                key={item.key}
                onClick={() => navigate(item.key)}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-[0.625rem] text-[10px] min-w-[3.5rem] transition-all duration-200 relative overflow-hidden",
                  isActive ? "text-primary font-semibold" : "text-foreground/60 hover:text-foreground font-medium"
                )}
              >
                {isActive && (
                  <span
                    className="absolute inset-0 rounded-[0.625rem]"
                    style={{
                      background: "linear-gradient(135deg, oklch(0.60 0.20 275 / 0.12), oklch(0.60 0.20 275 / 0.06))",
                      boxShadow: "inset 0 1px 0 0 oklch(1 0 0 / 0.2)",
                    }}
                  />
                )}
                <item.icon className={cn("h-[18px] w-[18px] transition-transform relative z-10", isActive ? "scale-110 text-primary" : "")} />
                <span className="truncate max-w-[3.5rem] relative z-10">{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setMobileNavOpen(true)}
            className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-[0.625rem] text-[10px] text-foreground/60 hover:text-foreground font-medium transition-colors"
          >
            <Menu className="h-[18px] w-[18px]" /> More
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileNavOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 280 }}
              className="absolute bottom-0 inset-x-0 glass-strong rounded-t-3xl p-4 pb-8 max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto w-10 h-1 rounded-full bg-muted-foreground/30 mb-4" />
              <div className="grid grid-cols-3 gap-2">
                {navItems.map(item => (
                  <button
                    key={item.key}
                    onClick={() => { navigate(item.key); setMobileNavOpen(false); }}
                    className={cn(
                      "flex flex-col items-center gap-1.5 p-3 rounded-xl text-[11px]",
                      activeKey === item.key ? "bg-primary text-primary-foreground" : "glass-soft text-muted-foreground"
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotificationsBell({ unread, onNavigate }: { unread: number; onNavigate: (k: string) => void }) {
  const { data, refetch } = useApi<{ items: { id: string; title: string; message: string; type: string; read: boolean; createdAt: string }[]; unreadCount: number }>("/api/notifications");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="relative rounded-lg p-2 hover:bg-muted/40" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500" />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 glass-strong">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {unread > 0 && <Badge variant="secondary" className="text-[10px]">{unread} new</Badge>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="max-h-80 overflow-y-auto">
          {data?.items?.length ? data.items.slice(0, 8).map(n => (
            <DropdownMenuItem
              key={n.id}
              className="flex flex-col items-start py-2 px-3"
              onClick={async () => {
                await fetch("/api/notifications", {
                  method: "PATCH",
                  credentials: "include",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "mark-read", id: n.id }),
                });
                refetch();
                if (n.type === "quiz") onNavigate("quizzes");
                else if (n.type === "result") onNavigate("results");
                else if (n.type === "notice") onNavigate("notices");
              }}
            >
              <div className="flex items-start gap-2 w-full">
                {!n.read && <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{n.title}</p>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{n.message}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </div>
            </DropdownMenuItem>
          )) : (
            <div className="px-3 py-6 text-center text-xs text-muted-foreground">No notifications</div>
          )}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await fetch("/api/notifications", {
              method: "PATCH",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "mark-all-read" }),
            });
            refetch();
          }}
        >
          Mark all as read
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
