import { Link } from 'react-router-dom';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
        <p>© {year} Laxmisri. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <Link to="/store" className="hover:text-slate-800">
            Storefront
          </Link>
          <Link to="/cart" className="hover:text-slate-800">
            Cart
          </Link>
          <Link to="/products" className="hover:text-slate-800">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}