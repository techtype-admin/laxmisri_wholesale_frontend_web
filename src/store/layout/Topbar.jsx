import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import CartModal from '../modals/CartModal';

const TOPBAR_FONT_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&display=swap');

  .laxmi-wordmark {
    font-family: 'Cinzel', 'Trajan Pro', Georgia, serif;
    font-weight: 700;
    letter-spacing: 0.14em;
    background: linear-gradient(
      180deg,
      #f6e29c 0%,
      #d4a63a 32%,
      #8b5e14 55%,
      #e6c36a 82%,
      #7c5210 100%
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter:
      drop-shadow(0 1px 0 rgba(54, 32, 6, 0.85))
      drop-shadow(0 0 0.5px rgba(42, 24, 4, 0.9));
  }

  .laxmi-submark {
    font-family: 'Cinzel', Georgia, serif;
    letter-spacing: 0.34em;
    color: #8b5e14;
  }
`;

export default function Topbar({
  useWordmarkImage = false,
  wordmarkSrc = '/brand-wordmark.png',
}) {
  const { totalCount } = useCart();
  const [isCartOpen, setIsCartOpen] = useState(false);

  return (
    <>
      <style>{TOPBAR_FONT_CSS}</style>

      <header className="sticky top-0 z-30 border-b border-amber-900/15 bg-[#FAF7F2]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link
            to="/store"
            aria-label="Laxmi Sri Art Jewellers"
            className="flex min-w-0 items-center gap-2.5"
          >
            {useWordmarkImage ? (
              <img
                src={wordmarkSrc}
                alt="Laxmi Sri Art Jewellers"
                className="h-10 w-auto max-w-[240px] object-contain sm:h-11 sm:max-w-[300px]"
              />
            ) : (
              <div className="leading-none">
                <div className="laxmi-wordmark whitespace-nowrap text-lg uppercase sm:text-2xl">
                  LAXMI SRI
                </div>
                <div className="laxmi-submark mt-1 flex items-center gap-1.5 whitespace-nowrap text-[9px] font-semibold uppercase sm:text-[10px]">
                  <span className="text-amber-700">✦</span>
                  <span>Art Jewellers</span>
                  <span className="text-amber-700">✦</span>
                </div>
              </div>
            )}
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/products"
              className="text-xs font-medium text-stone-600 transition hover:text-amber-900"
            >
              Catalog Admin
            </Link>
            <Link
              to="/cart"
              className="hidden text-xs font-medium text-stone-600 transition hover:text-amber-900 sm:inline"
            >
              Full Cart
            </Link>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="group inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-2 text-xs font-medium text-amber-50 shadow-sm transition hover:bg-amber-800 sm:text-sm whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-amber-300 transition-transform group-hover:scale-110" />
              <span>Cart</span>
              <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-bold text-amber-200">
                {totalCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <CartModal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />
    </>
  );
}