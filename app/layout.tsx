import type { Metadata } from "next";
import { Albert_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import "@/app/globals.css";

const albert = Albert_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-albert" });

export const metadata: Metadata = {
  title: "Stable Manager",
  description: "Riding lessons, boarding and expenses, month by month."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={albert.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
