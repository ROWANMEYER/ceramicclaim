import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { Inter, Outfit } from "next/font/google";

const outfit = Outfit({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ClaimTrack | Ceramic Claims Management",
  description: "Advanced tracking system for ceramic tiles claims",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={outfit.className}>
      <body className="flex min-h-screen bg-background antialiased">
        <Sidebar />
        <div className="flex-1 flex flex-col min-h-screen">
          <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10 flex items-center justify-between px-8">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground underline decoration-primary/30 underline-offset-4">Namespace / Workspace</span>
              <span className="text-sm text-muted-foreground">/</span>
              <span className="text-sm font-semibold">Ceramic Claims</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-8 h-8 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-bold">
                JD
              </div>
            </div>
          </header>
          <main className="flex-1 p-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
