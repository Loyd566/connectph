import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ConnectPH — Your people, your space",
  description: "A community to share moments, discover people, and stay connected."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
