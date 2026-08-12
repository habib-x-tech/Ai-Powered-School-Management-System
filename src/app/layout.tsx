import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { branding } from "@/lib/branding";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${branding.name} | Smart School Portal`,
  description: `${branding.name}, ${branding.address}. A modern smart school portal for students, teachers, and administrators — attendance, exams, quizzes, syllabus, results, and more.`,
  keywords: [
    branding.name,
    "Kaliachak school",
    "West Bengal school",
    "school management system",
    "smart school",
    "LMS",
    "attendance",
    "results",
    "quizzes",
    "online learning",
  ],
  authors: [{ name: branding.name }],
  icons: {
    icon: branding.faviconUrl,
    apple: branding.faviconUrl,
  },
  openGraph: {
    title: `${branding.name} | Smart School Portal`,
    description: "Modern smart school portal for students, teachers, and administrators.",
    url: branding.website,
    siteName: branding.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${branding.name} | Smart School Portal`,
    description: "Modern smart school portal for students, teachers, and administrators.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased bg-background text-foreground min-h-screen`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <Toaster />
          <SonnerToaster richColors closeButton position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
