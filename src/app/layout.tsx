import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
export const metadata: Metadata = {
  title: { default: "InfraSim — Infrastructure Studio", template: "%s | InfraSim" },
  description: "Design, simulate, and validate cloud infrastructure before it reaches production.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppShell>{children}</AppShell></body></html>;
}
