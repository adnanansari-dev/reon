import type { Metadata } from "next";
import Providers from "./Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "VetMate",
  description:
    "AI-powered livestock healthcare platform for livestock keepers and veterinarians.",
  icons: {
    icon: "/images/main-logo.png",
    shortcut: "/images/main-logo.png",
    apple: "/images/main-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
