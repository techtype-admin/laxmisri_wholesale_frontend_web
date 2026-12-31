import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Heart, Ticket } from 'lucide-react';

export default function Footer({ onResetCategories }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-slate-800/90 bg-[#050811] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-9 sm:px-8 sm:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4 lg:gap-12">
          <div className="space-y-4 sm:flex sm:items-start sm:gap-4 sm:space-y-0 md:col-span-2">
            <div className="shrink-0">
              <img
                src="/logo.png"
                alt="Laxmi Sri Art Jewellers Logo"
                className="h-20 w-auto rounded-2xl border border-amber-400/25 bg-[#0B1221] object-contain p-2 transition-transform duration-300 hover:scale-105 sm:h-24"
              />
            </div>

            <div className="mt-3 space-y-2 sm:mt-0">
              <span className="font-serif text-sm font-black uppercase tracking-wider text-amber-300 sm:text-base">
                Laxmi Sri Art Jewellers
              </span>
              <p className="text-xs leading-relaxed text-slate-400">
                Crafting timeless elegance with premium diamond collections,
                gemstone chokers, and handcrafted luxury designs.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-[#0B1221] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                BIS Hallmarked Heritage
              </div>
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-amber-400 sm:mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link
                  to="/"
                  onClick={() => onResetCategories?.()}
                  className="transition hover:text-amber-300"
                >
                  Shop All Collections
                </Link>
              </li>
              <li>
                <a
                  href="#shop-products"
                  className="transition hover:text-amber-300"
                >
                  Diamond Chokers
                </a>
              </li>
              <li>
                <a
                  href="#shop-products"
                  className="transition hover:text-amber-300"
                >
                  Gemstone Harams
                </a>
              </li>
              <li>
                <Link
                  to="/tickets"
                  className="inline-flex items-center gap-1.5 transition hover:text-amber-300"
                >
                  <Ticket size={13} className="text-amber-400" />
                  Concierge Tickets
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-amber-400 sm:mb-4">
              Contact Boutique
            </h4>
            <div className="flex items-start gap-2 text-xs text-slate-400">
              <MapPin size={15} className="mt-0.5 shrink-0 text-amber-400" />
              <span>
                15-8-431/1&amp;2, New, Feelkhana Rd, near Santhoshimata
                Temple, Begum Bazar, Afzal Gunj, Hyderabad, Telangana 500012
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Phone size={15} className="shrink-0 text-amber-400" />
              <a
                href="tel:+919949551967"
                className="transition hover:text-amber-300"
              >
                +91 99495 51967
              </a>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Mail size={15} className="shrink-0 text-amber-400" />
              <a
                href="mailto:support@laxmisrijewels.com"
                className="transition hover:text-amber-300"
              >
                support@laxmisrijewels.com
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-5 text-xs text-slate-500 sm:flex-row">
          <p>© {year} Laxmi Sri Art Jewellers. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Built with{' '}
            <Heart size={12} className="fill-amber-400 text-amber-400" /> for
            High-End Connoisseurs
          </p>
        </div>
      </div>
    </footer>
  );
}