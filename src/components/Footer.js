import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-semibold text-primary">FinTrack Precision</p>
          <p className="mt-0.5">© {new Date().getFullYear()} FinTrack Precision. All rights reserved.</p>
        </div>
        <div className="flex flex-wrap gap-5">
          <Link href="/settings" className="hover:text-primary">
            Privacy Policy
          </Link>
          <Link href="/settings" className="hover:text-primary">
            Terms of Service
          </Link>
          <Link href="/rules" className="hover:text-primary">
            Help Center
          </Link>
        </div>
      </div>
    </footer>
  );
}
