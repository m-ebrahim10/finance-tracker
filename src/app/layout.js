import { Inter } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata = {
  title: "FinTrack — Personal Finance Tracker",
  description: "Import bank statements and categorize your spending",
};

export default function RootLayout({ children }) {
  return (
    // Extensions (e.g. QuillBot) inject attributes onto <html>/<body> and cause
    // noisy hydration warnings in dev — safe to suppress on these roots only.
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${inter.variable} flex min-h-screen flex-col antialiased`}
      >
        <Nav />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
