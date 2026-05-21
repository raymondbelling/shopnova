import Link from 'next/link';

export default function StoreFooter() {
  return (
    <footer className="bg-navy text-gray-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-1 mb-3">
              <span className="text-xl font-extrabold text-white">Shop</span>
              <span className="text-xl font-extrabold text-brand">Nova</span>
            </div>
            <p className="text-sm leading-relaxed">
              South Africa's next-generation multi-vendor marketplace. Shop local, shop smart.
            </p>
          </div>

          {/* Shop */}
          <div>
            <h4 className="font-semibold text-white mb-3 text-sm">Shop</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/search" className="hover:text-white transition">All Products</Link></li>
              <li><Link href="/search?featured=true" className="hover:text-white transition">Featured</Link></li>
              <li><Link href="/search?sort=createdAt:desc" className="hover:text-white transition">New Arrivals</Link></li>
              <li><Link href="/search?onSale=true" className="hover:text-white transition">On Sale</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="font-semibold text-white mb-3 text-sm">Account</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/account" className="hover:text-white transition">My Profile</Link></li>
              <li><Link href="/orders" className="hover:text-white transition">My Orders</Link></li>
              <li><Link href="/cart" className="hover:text-white transition">My Cart</Link></li>
              <li><Link href="/login" className="hover:text-white transition">Sign In</Link></li>
            </ul>
          </div>

          {/* Info */}
          <div>
            <h4 className="font-semibold text-white mb-3 text-sm">Information</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-white transition">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">Contact</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} ShopNova. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Secured by</span>
            <span className="font-semibold text-gray-400">Stripe</span>
            <span>&amp;</span>
            <span className="font-semibold text-gray-400">PayFast</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
