import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { MobileBottomNav } from "@/components/mobile-nav";
import { Footer } from "@/components/footer";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TurfZone | Book Premier Football, Cricket & Badminton Turfs",
  description:
    "Book FIFA-grade football turfs, box cricket arenas, and badminton courts in real time. Order courtside drinks & snacks, join tournaments, and manage bookings effortlessly.",
  keywords: [
    "turf booking",
    "football turf",
    "box cricket",
    "badminton court",
    "TurfZone",
    "sports ground booking",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${inter.variable}`}
    >
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#A3E635] selection:text-[#071109]">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileBottomNav />
        </Providers>
      </body>
    </html>
  );
}
