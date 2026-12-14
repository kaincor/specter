import type { Metadata } from "next";
import { Liter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

// The one typeface. Liter has a single weight, so weights are expressed as opacity (see globals.css)
const liter = Liter({
  variable: "--font-liter",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: "Specter",
    template: "%s · Specter",
  },
  description:
    "Negotiation prep for lawyers: find the precedents, simulate the negotiation, then practice it out loud against an AI opposing counsel.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${liter.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
