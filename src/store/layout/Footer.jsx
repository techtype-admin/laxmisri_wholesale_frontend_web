import { Link } from 'react-router-dom';

export default function Footer({ onResetCategories }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-amber-900/15 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-stone-600 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="Laxmi Sri Art & Jewellers"
            className="h-14 w-14 shrink-0 rounded-full border border-amber-600/30 bg-white object-contain p-0.5"
          />
          <span className="font-serif font-semibold text-stone-900">
            Laxmi Sri Art &amp; Jewellers
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            to="/store"
            onClick={onResetCategories}
            className="transition hover:text-amber-800"
          >
            All Jewellery
          </Link>
          <span className="text-stone-300">•</span>
          <span>© {year} All rights reserved</span>
        </div>
      </div>
    </footer>
  );
}