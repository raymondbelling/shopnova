'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ServerUser } from '@/src/controllers/auth.controller';
import type { CategoryNode } from '@/src/models/category.model';

interface Props {
  user: ServerUser | null;
  cartCount: number;
  categories: CategoryNode[];
}

export default function StoreHeader({ user, cartCount, categories }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [megaOpen, setMegaOpen] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="bg-navy sticky top-0 z-50 shadow-lg">
      {/* Top bar */}
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="text-2xl font-extrabold text-white">Shop</span>
          <span className="text-2xl font-extrabold text-brand">Nova</span>
        </Link>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex-1 max-w-xl">
          <div className="flex">
            <input
              type="text" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search products, brands, categories…"
              className="w-full px-4 py-2 text-sm rounded-l-lg border-0 focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <button type="submit"
              className="bg-brand text-white px-4 py-2 rounded-r-lg hover:bg-brand-dark transition text-sm font-medium">
              Search
            </button>
          </div>
        </form>

        {/* Right actions */}
        <div className="flex items-center gap-3 ml-auto">
          {/* Cart */}
          <Link href="/cart" className="relative p-2 text-white hover:text-brand transition">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-brand text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>

          {/* Account */}
          <div className="relative" ref={accountRef}>
            <button
              onClick={() => setAccountOpen(o => !o)}
              className="flex items-center gap-1.5 text-white hover:text-brand transition text-sm"
            >
              {user?.avatarUrl
                ? <img src={user.avatarUrl} className="w-7 h-7 rounded-full object-cover" alt={user.name} />
                : <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
              }
              <span className="hidden md:block">{user ? user.name.split(' ')[0] : 'Account'}</span>
            </button>

            {accountOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-50">
                {user ? (
                  <>
                    <Link href="/account" onClick={() => setAccountOpen(false)}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">My Account</Link>
                    <Link href="/orders" onClick={() => setAccountOpen(false)}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">My Orders</Link>
                    <hr className="my-1" />
                    <button onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setAccountOpen(false)}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Sign In</Link>
                    <Link href="/login" onClick={() => setAccountOpen(false)}
                      className="block px-4 py-2 text-sm text-brand font-medium hover:bg-brand/5">Create Account</Link>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button className="md:hidden text-white" onClick={() => setMobileOpen(o => !o)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d={mobileOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
            </svg>
          </button>
        </div>
      </div>

      {/* Category nav */}
      <nav className="hidden md:block border-t border-white/10 bg-navy/95">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 h-10">
          {categories.slice(0, 8).map(cat => (
            <div key={cat.id} className="relative group"
              onMouseEnter={() => setMegaOpen(cat.id)}
              onMouseLeave={() => setMegaOpen(null)}>
              <Link href={`/search?categorySlug=${cat.slug}`}
                className="px-3 py-1.5 text-sm text-gray-200 hover:text-white hover:bg-white/10 rounded-md transition whitespace-nowrap flex items-center gap-1">
                {cat.name}
                {cat.children.length > 0 && (
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                )}
              </Link>

              {megaOpen === cat.id && cat.children.length > 0 && (
                <div className="absolute left-0 top-full mt-1 bg-white rounded-xl shadow-2xl border border-gray-100 p-4 min-w-48 z-50">
                  <div className="grid grid-cols-1 gap-1">
                    {cat.children.map(child => (
                      <Link key={child.id} href={`/search?categorySlug=${child.slug}`}
                        onClick={() => setMegaOpen(null)}
                        className="px-3 py-1.5 text-sm text-gray-700 hover:bg-brand/5 hover:text-brand rounded-lg transition">
                        {child.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          <Link href="/search" className="ml-auto text-sm text-gray-400 hover:text-white transition px-3 py-1.5">
            View All
          </Link>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-navy border-t border-white/10 px-4 py-4 space-y-2">
          <form onSubmit={handleSearch} className="flex mb-3">
            <input type="text" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Search…"
              className="flex-1 px-3 py-2 text-sm rounded-l-lg focus:outline-none" />
            <button type="submit" className="bg-brand text-white px-3 py-2 rounded-r-lg text-sm">Go</button>
          </form>
          {categories.map(cat => (
            <Link key={cat.id} href={`/search?categorySlug=${cat.slug}`}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 text-sm text-gray-200 hover:text-white rounded-md">
              {cat.name}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
