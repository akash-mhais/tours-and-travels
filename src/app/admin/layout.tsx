import type { Metadata } from "next";
import type { ReactNode } from "react";

// The whole dashboard is private: keep it out of search engines.
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen flex-1 flex-col bg-[#f6f5fa] text-[0.925rem] leading-normal">{children}</div>;
}
