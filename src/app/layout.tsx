import type { Metadata, Viewport } from "next";
import { Courier_Prime, Special_Elite } from "next/font/google";
import "./globals.css";

/** Typewriter text for everything. */
const typewriter = Courier_Prime({
  variable: "--font-courier-prime",
  subsets: ["latin"],
  weight: ["400", "700"],
});

/** Worn, inked typewriter face for headings and stamps. */
const stamp = Special_Elite({
  variable: "--font-special-elite",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Don't Scroll",
  description: "One good thing to do instead of scrolling.",
  appleWebApp: {
    capable: true,
    title: "Don't Scroll",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#c9c0ad",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${typewriter.variable} ${stamp.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
