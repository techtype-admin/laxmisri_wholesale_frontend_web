import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import CartModal from '../modals/CartModal';

export default function Topbar() {
  const { totalCount } = useCart();
  const [isCartOpen, setIsCartOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/store" className="text-xl font-bold text-slate-900">
            Laxmisri <span className="text-amber-600">Store</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/products"
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Catalog Admin
            </Link>
            <Link
              to="/cart"
              className="hidden text-xs font-medium text-slate-600 hover:text-slate-900 sm:inline"
            >
              Full Cart
            </Link>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="rounded-md bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Cart ({totalCount})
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