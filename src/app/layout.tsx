import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { AdminProvider } from "@/lib/store";
import { ToastProvider } from "@/components/ui";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Wageet Internal Admin",
  description: "Internal administration for Wageet organisations, employees, funding and payouts.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${outfit.variable} antialiased`} suppressHydrationWarning>
        <ToastProvider>
          <AdminProvider>{children}</AdminProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
