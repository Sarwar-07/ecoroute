import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import EcoAiAssistant from "@/components/ai/EcoAiAssistant";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "EcoRoute — Smart Waste Collection & Recycling Platform",
  description:
    "Schedule smart waste pickups, track verified collections, and measure recycling impact with EcoRoute.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground selection:bg-brand-tint selection:text-brand-forest">
        {children}
        <EcoAiAssistant />
        <Toaster richColors position="top-right" closeButton />
      </body>
    </html>
  );
}
