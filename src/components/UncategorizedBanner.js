import Link from "next/link";
import Glyph from "@/components/Glyph";

export default function UncategorizedBanner({ count }) {
  if (!count) return null;

  return (
    <Link
      href="/categories"
      className="flex items-center justify-between gap-4 rounded-lg bg-primary px-5 py-3.5 text-white transition hover:bg-slate-800"
    >
      <span className="flex items-center gap-3 text-sm font-medium sm:text-base">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary/20 text-secondary">
          <Glyph name="list" className="h-4 w-4" />
        </span>
        {count} Uncategorized Transaction{count === 1 ? "" : "s"} — Click to Sort
      </span>
      <span className="text-lg text-white/70" aria-hidden>
        ›
      </span>
    </Link>
  );
}
