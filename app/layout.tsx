import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import { StoreProvider } from "@/lib/store";
import Ready from "@/components/Ready";

export const metadata: Metadata = {
  title: "AI Backend Mastery",
  description: "Assessment, roadmap, modules, spaced repetition and projects for becoming an AI-native senior backend engineer.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <div className="shell">
            <Nav />
            <main className="main">
              <Ready>{children}</Ready>
            </main>
          </div>
        </StoreProvider>
      </body>
    </html>
  );
}
