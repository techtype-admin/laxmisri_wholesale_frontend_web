import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Heart } from 'lucide-react';

export default function Footer({ onResetCategories }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-amber-900/15 bg-white">
       <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12 sm:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4 lg:gap-12">
            
            <div className="space-y-4 sm:space-y-0 md:col-span-2 sm:flex sm:items-start sm:gap-4">
              <div className="shrink-0">
                <img
                  src="/logo.png"
                  alt="Laxmi Sri Art Jewellers Logo" 
                  className="h-20 sm:h-24 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div className="space-y-1.5 mt-3 sm:mt-0">
                <span className="text-sm sm:text-base font-black tracking-wider uppercase font-serif" >
                  Laxmi Sri Art Jewellers
                </span>
                <p className="text-xs leading-relaxed opacity-70 text-black">
                  Crafting timeless elegance with premium diamond collections, gemstone chokers, and handcrafted luxury designs.
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">Quick Links</h4>
              <ul className="space-y-2 text-xs opacity-70">
                <li><a href="#" className="transition hover:opacity-100 text-black">Shop All Collections</a></li>
                <li><a href="#shop-products" className="transition hover:opacity-100 text-black">Diamond Chokers</a></li>
                <li><a href="#shop-products" className="transition hover:opacity-100 text-black">Gemstone Harams</a></li>
              </ul>
            </div>
            
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4">Contact Boutique</h4>
              <div className="flex items-start gap-2 text-xs opacity-70">
                <MapPin size={15}  className="shrink-0 mt-0.5" />
                <span className="text-black">15-8-431/1&2, New, Feelkhana Rd, near Santhoshimata Temple, Begum Bazar, Afzal Gunj, Hyderabad, Telangana 500012</span>
              </div>
              <div className="flex items-center gap-2 text-xs opacity-70">
                <Phone size={15}  className="shrink-0" />
                <span className="text-black">+91 99495 51967</span>
              </div>
              <div className="flex items-center gap-2 text-xs opacity-70">
                <Mail size={15}  className="shrink-0" />
                <span className="text-black">support@laxmisrijewels.com</span>
              </div>
            </div>

          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 border-t pt-5 text-xs opacity-60 text-black" >
            <p>© {new Date().getFullYear()} Laxmi Sri Art Jewellers. All rights reserved.</p>
            <p className="flex items-center gap-1">Built with <Heart size={12}  /> for High-End Connoisseurs</p>
          </div>
        </div>
    </footer>
  );
}