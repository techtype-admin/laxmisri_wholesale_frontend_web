import { useState } from 'react';
import { Outlet } from 'react-router-dom';

import Topbar from './Topbar';
import Footer from './Footer';
import CartModal from '../modals/CartModal';

export default function StoreLayout() {
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#050811] text-slate-100">
      <Topbar onOpenCart={() => setCartOpen(true)} />

      <main className="mx-auto max-w-[1440px] space-y-4 px-3 py-4 sm:px-6 sm:py-5">
        <Outlet />
      </main>

      <Footer />
      <CartModal isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}