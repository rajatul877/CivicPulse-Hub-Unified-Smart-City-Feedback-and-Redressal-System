import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Toaster as RadixToaster } from '@/components/ui/toaster'


const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CivicPlus_Hub App",
  description: "Created by Atul",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      
      <body className={`font-sans antialiased`}>
        {children}
        <RadixToaster />
        <Analytics />
      </body>
    </html>
  );
}
