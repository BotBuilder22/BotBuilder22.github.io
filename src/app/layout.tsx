import type { Metadata } from "next";
import "./globals.css";
import { NavBar } from "@/components/NavBar";

export const metadata: Metadata = {
  title: "BotArena",
  description: "Visueller Bot-Builder, JSON-Editor, Weltkarten-Arena & lokaler Ranked-Modus",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <NavBar />
        {children}
      </body>
    </html>
  );
}
