import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppHeader } from "@/components/AppHeader";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "WisprMD",
  description: "Voice-first case-taking: speak naturally, get a structured SOAP Note.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <div className="no-print bg-amber-100 text-amber-900 text-xs text-center py-1 px-4">
          Hackathon demo · synthetic data only · not for clinical use
        </div>
        <AppHeader />
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}
