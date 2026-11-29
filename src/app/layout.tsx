import type { Metadata } from "next";
import { Suspense } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { AppHeader } from "@/components/AppHeader";
import { AuthGate } from "@/components/AuthGate";
import { DemoTour } from "@/components/DemoTour";

const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "WisprMD",
  description: "Voice-first case-taking: speak the consultation, sign the SOAP Note.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        <div className="no-print border-b border-line bg-raised px-6 py-1 text-center text-xs text-ink-3">
          Hackathon demo · synthetic data only · not for clinical use
        </div>
        <Suspense fallback={null}>
          <AppHeader />
        </Suspense>
        <main className="flex-1 flex flex-col">
          <Suspense fallback={null}>
            <AuthGate>{children}</AuthGate>
          </Suspense>
        </main>
        <Suspense fallback={null}>
          <DemoTour />
        </Suspense>
      </body>
    </html>
  );
}
