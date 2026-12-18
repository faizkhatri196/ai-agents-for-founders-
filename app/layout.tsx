import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";
import { AppNav } from "@/components/AppNav";

export const metadata: Metadata = {
  title: "FounderMind — Evidence-Driven Decision Intelligence for Founders",
  description:
    "Stop guessing. Start deciding with evidence. Turn customer interviews into verified, assumption-challenged product decisions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <WorkspaceProvider>
          <AppNav />
          <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
            {children}
          </main>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
