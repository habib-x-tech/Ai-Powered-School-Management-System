/**
 * Centralized branding configuration for Kaliachak Abasik Mission.
 * To swap the logo at deploy time, override NEXT_PUBLIC_SCHOOL_LOGO_URL
 * in your environment — no code changes required.
 */
export const branding = {
  name: process.env.NEXT_PUBLIC_SCHOOL_NAME || "Kaliachak Abasik Mission",
  shortName: "KAM",
  tagline: process.env.NEXT_PUBLIC_SCHOOL_TAGLINE || "Knowledge • Discipline • Character",
  logoUrl: process.env.NEXT_PUBLIC_SCHOOL_LOGO_URL || "/kam-logo.svg",
  faviconUrl: process.env.NEXT_PUBLIC_SCHOOL_FAVICON_URL || "/kam-logo.svg",
  address: "Kaliachak, Malda District, West Bengal 732201, India",
  phone: "+91 00000 00000",
  email: "info@kaliachakmission.edu.in",
  academicSession: "2025-2026",
  establishedYear: 2008,
  website: "https://kaliachakmission.edu.in",
  socials: {
    facebook: "#",
    instagram: "#",
    youtube: "#",
  },
  // App-level defaults
  attendanceThreshold: 75, // %
  quizDefaultDuration: 30, // minutes
  maxFileSize: 10 * 1024 * 1024, // 10 MB
};

export type Branding = typeof branding;
