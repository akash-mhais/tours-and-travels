import type { Metadata, Viewport } from "next";
import { Poppins, Volkhov } from "next/font/google";
import "./globals.css";

const volkhov = Volkhov({
  variable: "--font-volkhov",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Shirdi Cabs, Darshan Tours & Sightseeing Packages",
    template: "%s · Shirdi Tours & Travels",
  },
  description:
    "Book cabs in Shirdi for local darshan, Shani Shingnapur, Trimbakeshwar, Ellora and outstation trips to Pune, Mumbai and Nashik. Airport and railway transfers with our own fleet and drivers.",
  openGraph: { type: "website", locale: "en_IN" },
};

export const viewport: Viewport = {
  themeColor: "#181E4B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${volkhov.variable} ${poppins.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
