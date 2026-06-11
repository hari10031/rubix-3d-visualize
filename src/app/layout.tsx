import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Outfit, Unbounded } from "next/font/google";
import { Toaster } from "sonner";
import { SiteHeader } from "@/components/layout/SiteHeader";
import "./globals.css";

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CubeLab — Rubik's Cube Solver",
    template: "%s · CubeLab",
  },
  description:
    "Scan or enter any Rubik's Cube and get a near-optimal solution powered by the Kociemba two-phase algorithm, with an interactive 3D walkthrough.",
};

export const viewport: Viewport = {
  themeColor: "#06070c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${unbounded.variable} ${outfit.variable} ${jetbrains.variable} grain flex min-h-dvh flex-col antialiased`}
      >
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">{children}</main>
        <footer className="border-t border-border-soft/60 py-6 text-center text-xs text-muted">
          CubeLab — Kociemba two-phase solver, computed entirely in your browser.
        </footer>
        <Toaster
          theme="dark"
          position="top-center"
          toastOptions={{
            style: {
              background: "rgba(15,17,26,0.92)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#eef1f8",
              backdropFilter: "blur(12px)",
            },
          }}
        />
      </body>
    </html>
  );
}
