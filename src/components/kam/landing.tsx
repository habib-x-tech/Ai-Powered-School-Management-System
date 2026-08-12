"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/kam/theme-toggle";
import { KamLogo } from "@/components/kam/primitives";
import { branding } from "@/lib/branding";
import {
  GraduationCap, Users, Award, BookOpen, Camera, ClipboardCheck,
  Calendar, Bell, Shield, BarChart3, ArrowRight, Check, MapPin, Phone, Mail, Sparkles,
} from "lucide-react";

interface LandingProps {
  onLogin: (role?: "student" | "teacher" | "admin") => void;
}

export function Landing({ onLogin }: LandingProps) {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="sticky top-0 z-40 safe-top">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mt-3 glass-strong rounded-2xl px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <KamLogo size={36} />
              <div className="leading-tight">
                <p className="font-semibold text-sm">{branding.name}</p>
                <p className="text-[10px] text-muted-foreground hidden sm:block">{branding.tagline}</p>
              </div>
            </div>
            <nav className="hidden md:flex items-center gap-1">
              <a href="#about" className="px-3 py-1.5 text-sm hover:text-primary transition-colors">About</a>
              <a href="#excellence" className="px-3 py-1.5 text-sm hover:text-primary transition-colors">Excellence</a>
              <a href="#platform" className="px-3 py-1.5 text-sm hover:text-primary transition-colors">Platform</a>
              <a href="#features" className="px-3 py-1.5 text-sm hover:text-primary transition-colors">Features</a>
              <a href="#contact" className="px-3 py-1.5 text-sm hover:text-primary transition-colors">Contact</a>
            </nav>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                onClick={() => onLogin()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Sign In <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full glass-soft px-3 py-1 text-xs text-muted-foreground mb-5">
                <Sparkles className="h-3 w-3 text-primary" /> Admissions open for {branding.academicSession}
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]">
                A premium smart school<br />
                <span className="gradient-text">operating system.</span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                Established in 2005, {branding.name} has been serving Kaliachak, Malda with affordable,
                high-quality education. Our smart portal brings attendance, exams, quizzes, results,
                syllabus tracking, and AI-assisted classroom tools together — Making Power of Creativity.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  onClick={() => onLogin()}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-3 text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Access Portal <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-xl glass px-5 py-3 text-sm font-medium hover:bg-card/80 transition-colors"
                >
                  Explore features
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-6 text-xs text-muted-foreground">
                <div className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-500" /> Estd. 2005 • Kaliachak, Malda</div>
                <div className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-500" /> Classes V – X</div>
                <div className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-500" /> English & Bengali medium</div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="relative"
            >
              <div className="glass-strong rounded-3xl p-6 premium-shadow">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-rose-400" />
                    <div className="h-3 w-3 rounded-full bg-amber-400" />
                    <div className="h-3 w-3 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-xs text-muted-foreground">dashboard.kaliachakmission.edu.in</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="glass-soft rounded-2xl p-4">
                    <p className="text-xs text-muted-foreground">Attendance</p>
                    <p className="mt-1 text-2xl font-bold">87.5%</p>
                    <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: "87%" }} /></div>
                  </div>
                  <div className="glass-soft rounded-2xl p-4">
                    <p className="text-xs text-muted-foreground">Average</p>
                    <p className="mt-1 text-2xl font-bold">A</p>
                    <p className="text-xs text-emerald-500">↑ 4.2% this term</p>
                  </div>
                  <div className="glass-soft rounded-2xl p-4 col-span-2">
                    <p className="text-xs text-muted-foreground mb-2">Weekly performance</p>
                    <div className="flex items-end gap-1.5 h-16">
                      {[40, 65, 50, 80, 70, 95, 75].map((h, i) => (
                        <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-primary/40 to-primary" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -left-4 glass-strong rounded-2xl p-3 premium-shadow hidden sm:block">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-500"><Award className="h-4 w-4" /></div>
                  <div>
                    <p className="text-xs font-medium">3rd rank</p>
                    <p className="text-[10px] text-muted-foreground">Half-Yearly 2025</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-3">About the school</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">A mission to educate, empower, and uplift.</h2>
              <p className="mt-5 text-muted-foreground leading-relaxed">
                Established in {branding.establishedYear}, {branding.name} has been serving the families of Kaliachak
                and the surrounding villages of Malda district with a commitment to affordable, high-quality education.
                Our campus blends rigorous academics with strong moral foundations, helping students grow into
                thoughtful, capable, and responsible citizens — living our motto "Making Power of Creativity."
              </p>
              <p className="mt-3 text-muted-foreground leading-relaxed">
                From Classes V to X, we follow the WBBSE curriculum in both English and Bengali medium streams,
                with dedicated teachers, modern facilities, and a growing digital learning platform that keeps
                our community connected beyond the classroom.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-4">
                <div><p className="text-2xl font-bold">20+</p><p className="text-xs text-muted-foreground">Years of service</p></div>
                <div><p className="text-2xl font-bold">580+</p><p className="text-xs text-muted-foreground">Students enrolled</p></div>
                <div><p className="text-2xl font-bold">25+</p><p className="text-xs text-muted-foreground">Expert faculty</p></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: GraduationCap, label: "Academic excellence", desc: "Strong board results year after year." },
                { icon: Users, label: "Caring faculty", desc: "Mentorship rooted in experience." },
                { icon: BookOpen, label: "Modern curriculum", desc: "WBBSE-aligned, future-ready." },
                { icon: Shield, label: "Safe environment", desc: "Disciplined, secure, inclusive." },
              ].map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  className="glass rounded-2xl p-5"
                >
                  <div className="rounded-xl bg-primary/10 text-primary p-2.5 inline-flex"><f.icon className="h-5 w-5" /></div>
                  <p className="mt-3 font-semibold">{f.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Academic Excellence */}
      <section id="excellence" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-3">Academic excellence</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Consistent results, celebrated students.</h2>
            <p className="mt-3 text-muted-foreground">A snapshot of recent board performance and recognition.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { year: "2024", metric: "98.4%", label: "Pass percentage (Class X)", detail: "12 students scored above 90%" },
              { year: "2024", metric: "94.1%", label: "Pass percentage (Class IX)", detail: "Top scorer: 96.2%" },
              { year: "2023", metric: "97.2%", label: "Pass percentage (Class X)", detail: "8 students in district merit list" },
            ].map((r, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="glass rounded-2xl p-6 text-center"
              >
                <p className="text-xs text-muted-foreground">{r.year}</p>
                <p className="mt-1 text-4xl font-bold gradient-text">{r.metric}</p>
                <p className="mt-2 text-sm font-medium">{r.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{r.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform */}
      <section id="platform" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div className="order-2 lg:order-1">
              <div className="glass-strong rounded-3xl p-6 premium-shadow">
                <div className="flex items-center gap-2 mb-4">
                  <Camera className="h-5 w-5 text-primary" />
                  <p className="font-semibold text-sm">Smart Attendance</p>
                </div>
                <div className="aspect-video rounded-2xl bg-gradient-to-br from-primary/10 via-purple-500/10 to-emerald-500/10 relative overflow-hidden">
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 gap-1 p-3">
                    {Array.from({ length: 9 }).map((_, i) => (
                      <div key={i} className={`rounded-lg border-2 ${i % 3 === 0 ? "border-emerald-500/40 bg-emerald-500/10" : "border-muted/40 bg-muted/20"} flex items-center justify-center`}>
                        <div className="h-6 w-6 rounded-full bg-muted-foreground/30" />
                      </div>
                    ))}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 glass rounded-xl p-2 flex items-center justify-between">
                    <span className="text-xs">6 of 9 faces recognized</span>
                    <span className="text-xs text-emerald-500">87% confidence</span>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  AI predictions are advisory only — teachers always confirm before saving.
                </p>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-3">Student learning platform</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">One portal for students, teachers, and parents.</h2>
              <p className="mt-4 text-muted-foreground leading-relaxed">
                From tracking attendance to attempting quizzes, viewing results, following the syllabus,
                and reading school notices — the KAM portal keeps every learner connected and informed.
                Teachers get powerful tools for marks entry, answer sheet evaluation, quiz authoring,
                and progress reporting.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  { icon: ClipboardCheck, text: "Manual, photo, and live-camera attendance with face recognition" },
                  { icon: BookOpen, text: "Quizzes with timer, auto-submit, and per-question analytics" },
                  { icon: BarChart3, text: "Results engine with configurable grading and printable report cards" },
                  { icon: Calendar, text: "Class timetable and exam schedule at a glance" },
                ].map((f, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <div className="rounded-lg bg-primary/10 p-2 text-primary mt-0.5"><f.icon className="h-4 w-4" /></div>
                    <p className="text-sm">{f.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-3">Features</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Everything a modern school needs.</h2>
            <p className="mt-3 text-muted-foreground">Twelve integrated modules, one premium experience.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: ClipboardCheck, title: "Smart Attendance", desc: "Manual, photo, and live-camera modes with AI-assisted recognition." },
              { icon: BookOpen, title: "Quiz System", desc: "MCQ, true/false, multi-select, short answer with timer and auto-submit." },
              { icon: Award, title: "Exams & Results", desc: "Configurable grading, ranks, printable report cards, pass/fail logic." },
              { icon: Camera, title: "Answer Sheet Checking", desc: "Upload, zoom, navigate pages, enter marks, add remarks, save drafts." },
              { icon: BarChart3, title: "Reports & Analytics", desc: "Attendance, performance, syllabus, ranking — export CSV & PDF." },
              { icon: Calendar, title: "Timetable", desc: "Day-wise, period-wise scheduling for every class & section." },
              { icon: BookOpen, title: "Syllabus Tracking", desc: "Chapter-level progress for teachers, students, and administrators." },
              { icon: Bell, title: "Notices & Notifications", desc: "Audience-targeted announcements with pinned and expiry support." },
              { icon: Shield, title: "Role-based Security", desc: "Strict authorization on every API and database policy." },
              { icon: Users, title: "Student & Teacher Records", desc: "Centralized profiles, enrollment, guardian details, face enrollment." },
              { icon: GraduationCap, title: "Academic Sessions", desc: "Multi-year support with active session tracking." },
              { icon: Sparkles, title: "Premium UI", desc: "iOS-inspired glassmorphism, dark mode, mobile-first responsive design." },
            ].map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: (i % 3) * 0.08 }}
                className="glass rounded-2xl p-5 hover-lift"
              >
                <div className="rounded-xl bg-gradient-to-br from-primary/15 to-purple-500/10 text-primary p-2.5 inline-flex">
                  <f.icon className="h-5 w-5" />
                </div>
                <p className="mt-3 font-semibold">{f.title}</p>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Announcements / CTA */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="glass-strong rounded-3xl p-8 sm:p-12 text-center premium-shadow relative overflow-hidden">
            <div className="absolute -top-20 -right-20 h-60 w-60 rounded-full bg-primary/20 blur-3xl" />
            <div className="absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-purple-500/20 blur-3xl" />
            <div className="relative">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Ready to access the portal?</h2>
              <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
                Students, teachers, and administrators can sign in with their school-issued credentials.
                Try the demo accounts below to explore each role.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 justify-center">
                <button onClick={() => onLogin("student")} className="rounded-xl glass px-4 py-2 text-sm font-medium hover:bg-card/80 transition-colors">Sign in as Student</button>
                <button onClick={() => onLogin("teacher")} className="rounded-xl glass px-4 py-2 text-sm font-medium hover:bg-card/80 transition-colors">Sign in as Teacher</button>
                <button onClick={() => onLogin("admin")} className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity">Sign in as Admin</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-8">
            <div>
              <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-3">Contact</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Visit our campus.</h2>
              <p className="mt-3 text-muted-foreground">
                We welcome prospective parents and students to tour our campus, meet our faculty,
                and learn more about our programs.
              </p>
              <div className="mt-6 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary"><MapPin className="h-4 w-4" /></div>
                  <div>
                    <p className="text-sm font-medium">Address</p>
                    <p className="text-sm text-muted-foreground">{branding.address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary"><Phone className="h-4 w-4" /></div>
                  <div>
                    <p className="text-sm font-medium">Phone</p>
                    <p className="text-sm text-muted-foreground">{branding.phone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary"><Mail className="h-4 w-4" /></div>
                  <div>
                    <p className="text-sm font-medium">Email</p>
                    <p className="text-sm text-muted-foreground">{branding.email}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="glass rounded-3xl p-6">
              <form
                onSubmit={(e) => { e.preventDefault(); }}
                className="space-y-3"
              >
                <p className="font-semibold">Send a quick message</p>
                <input className="w-full glass-input px-4 py-2.5 text-sm rounded-xl" placeholder="Your name" required />
                <input type="email" className="w-full glass-input px-4 py-2.5 text-sm rounded-xl" placeholder="Your email" required />
                <textarea className="w-full glass-input px-4 py-2.5 text-sm rounded-xl" placeholder="Your message" rows={4} required />
                <button type="submit" className="w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-medium hover:opacity-90 transition-opacity">
                  Send message
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border/40 py-8 safe-bottom">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <KamLogo size={28} />
              <div className="leading-tight">
                <p className="text-sm font-semibold">{branding.name}</p>
                <p className="text-[10px] text-muted-foreground">© {new Date().getFullYear()} • {branding.tagline}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <a href="#" className="hover:text-primary">Privacy</a>
              <a href="#" className="hover:text-primary">Terms</a>
              <a href="#contact" className="hover:text-primary">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
