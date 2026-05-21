'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Store, Package, ShoppingCart,
  BarChart2, DollarSign, Settings, LogOut,
} from 'lucide-react';
import type { ServerUser } from '@/src/controllers/auth.controller';

const nav = [
  { href: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', Icon: Users },
  { href: '/admin/vendors', label: 'Vendors', Icon: Store },
  { href: '/admin/products', label: 'Products', Icon: Package },
  { href: '/admin/orders', label: 'Orders', Icon: ShoppingCart },
  { href: '/admin/analytics', label: 'Analytics', Icon: BarChart2 },
  { href: '/admin/payouts', label: 'Payouts', Icon: DollarSign },
  { href: '/admin/settings', label: 'Settings', Icon: Settings },
];

export function AdminSidebar({ user }: { user: ServerUser }) {
  const pathname = usePathname();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  return (
    <aside className="w-64 bg-navy flex flex-col h-screen flex-shrink-0">
      <div className="px-6 py-5 border-b border-white/10">
        <h1 className="text-xl font-bold text-white">Shop<span className="text-brand">Nova</span></h1>
        <p className="text-xs text-gray-400 mt-0.5">Admin Dashboard</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                active ? 'bg-brand text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}>
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-white text-sm font-bold">
            {user.name[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user.name}</p>
            <p className="text-xs text-gray-400 truncate">{user.email}</p>
          </div>
        </div>
        <button onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-white/10 hover:text-white transition w-full">
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
