import "./globals.css";
import { ReactNode } from "react";

export const metadata = {
  title: "DLottery",
  description: "Decentralized Lottery on Sepolia"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100">
        {children}
      </body>
    </html>
  );
}
