'use client';
import { useEffect, useState, useTransition } from 'react';
import { SA_PROVINCES } from '@/src/models/address.model';

interface UserProfile {
  id: string; name: string; email: string; phone: string | null; avatarUrl: string | null;
}

interface AddressRecord {
  id: string; label: string; street: string; suburb: string;
  city: string; province: string; postalCode: string; isDefault: boolean;
}

interface NotifPrefs {
  email: boolean; push: boolean; sms: boolean;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function apiFetch<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method, credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? 'Failed');
  return json.data ?? json;
}

type Tab = 'profile' | 'addresses' | 'notifications';

export default function AccountPage() {
  const [tab, setTab] = useState<Tab>('profile');
  const [isPending, startTransition] = useTransition();
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Profile
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  // Addresses
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: 'Home', street: '', suburb: '', city: '', province: 'GP', postalCode: '' });

  // Notifications
  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>({ email: true, push: true, sms: false });

  useEffect(() => {
    apiFetch<UserProfile>('/api/v1/users/me').then(u => {
      setProfile(u); setName(u.name); setPhone(u.phone ?? '');
    }).catch(() => {});
    apiFetch<AddressRecord[]>('/api/v1/customers/me/addresses').then(setAddresses).catch(() => {});
    apiFetch<NotifPrefs>('/api/v1/customers/me/notification-preferences').then(setNotifPrefs).catch(() => {});
  }, []);

  function showFeedback(msg: string) {
    setSuccess(msg); setTimeout(() => setSuccess(null), 3000);
  }

  async function saveProfile() {
    setError(null);
    startTransition(async () => {
      try {
        await apiFetch('/api/v1/users/me', 'PATCH', { name, phone: phone || undefined });
        showFeedback('Profile updated successfully');
      } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to save'); }
    });
  }

  async function addAddress() {
    setError(null);
    startTransition(async () => {
      try {
        const addr = await apiFetch<AddressRecord>('/api/v1/customers/me/addresses', 'POST', newAddr);
        setAddresses(prev => [...prev, addr]);
        setShowNewAddr(false);
        setNewAddr({ label: 'Home', street: '', suburb: '', city: '', province: 'GP', postalCode: '' });
        showFeedback('Address added');
      } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to save address'); }
    });
  }

  async function deleteAddress(id: string) {
    startTransition(async () => {
      await apiFetch(`/api/v1/customers/me/addresses/${id}`, 'DELETE').catch(() => {});
      setAddresses(prev => prev.filter(a => a.id !== id));
    });
  }

  async function saveNotifPrefs() {
    startTransition(async () => {
      try {
        await apiFetch('/api/v1/customers/me/notification-preferences', 'PATCH', notifPrefs);
        showFeedback('Notification preferences saved');
      } catch { /**/ }
    });
  }

  const TABS: Array<{ id: Tab; label: string }> = [
    { id: 'profile', label: 'Profile' },
    { id: 'addresses', label: 'Addresses' },
    { id: 'notifications', label: 'Notifications' },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Account</h1>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        {TABS.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setError(null); setSuccess(null); }}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition -mb-px
              ${tab === t.id ? 'border-brand text-brand' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {success && (
        <div className="mb-4 px-4 py-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">{success}</div>
      )}
      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>
      )}

      {/* Profile tab */}
      {tab === 'profile' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-4">
          {profile?.avatarUrl && (
            <div className="flex items-center gap-4 mb-2">
              <img src={profile.avatarUrl} alt={profile.name} className="w-16 h-16 rounded-full object-cover" />
              <div>
                <p className="font-semibold text-gray-900">{profile.name}</p>
                <p className="text-sm text-gray-500">{profile.email}</p>
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
              placeholder="+27 XX XXX XXXX"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" value={profile?.email ?? ''} disabled
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-500 cursor-not-allowed" />
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
          </div>
          <button onClick={saveProfile} disabled={isPending}
            className="bg-brand text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-dark transition disabled:opacity-60">
            {isPending ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      )}

      {/* Addresses tab */}
      {tab === 'addresses' && (
        <div className="space-y-4">
          {addresses.map(addr => (
            <div key={addr.id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900 text-sm">{addr.label}</span>
                  {addr.isDefault && (
                    <span className="text-xs bg-brand/10 text-brand px-2 py-0.5 rounded-full font-medium">Default</span>
                  )}
                </div>
                <p className="text-sm text-gray-600">{addr.street}</p>
                {addr.suburb && <p className="text-sm text-gray-600">{addr.suburb}</p>}
                <p className="text-sm text-gray-600">{addr.city}, {addr.province} {addr.postalCode}</p>
              </div>
              <button onClick={() => deleteAddress(addr.id)}
                className="text-xs text-red-400 hover:text-red-600 transition ml-3 shrink-0">Delete</button>
            </div>
          ))}

          <button onClick={() => setShowNewAddr(o => !o)}
            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-brand hover:text-brand transition font-medium">
            {showNewAddr ? '− Cancel' : '+ Add New Address'}
          </button>

          {showNewAddr && (
            <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-3">
              <h3 className="font-semibold text-gray-900 text-sm">New Address</h3>
              {(['label', 'street', 'suburb', 'city', 'postalCode'] as const).map(field => (
                <div key={field}>
                  <label className="block text-xs font-medium text-gray-700 mb-1 capitalize">{field}</label>
                  <input type="text" value={newAddr[field]}
                    onChange={e => setNewAddr(p => ({ ...p, [field]: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Province</label>
                <select value={newAddr.province}
                  onChange={e => setNewAddr(p => ({ ...p, province: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand">
                  {SA_PROVINCES.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
                </select>
              </div>
              <button onClick={addAddress} disabled={isPending}
                className="bg-brand text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-brand-dark transition disabled:opacity-60">
                {isPending ? 'Saving…' : 'Save Address'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Notifications tab */}
      {tab === 'notifications' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Notification Preferences</h2>

          {(['email', 'push', 'sms'] as const).map(channel => (
            <label key={channel} className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-medium text-gray-900 capitalize">{channel} Notifications</p>
                <p className="text-xs text-gray-500">
                  {channel === 'email' ? 'Order updates, promotions via email' :
                   channel === 'push' ? 'Real-time push notifications (mobile)' :
                   'SMS alerts for critical updates'}
                </p>
              </div>
              <button
                onClick={() => setNotifPrefs(p => ({ ...p, [channel]: !p[channel] }))}
                className={`relative inline-flex h-6 w-11 rounded-full transition-colors
                  ${notifPrefs[channel] ? 'bg-brand' : 'bg-gray-200'}`}>
                <span className={`inline-block w-4 h-4 bg-white rounded-full shadow transition-transform mt-1
                  ${notifPrefs[channel] ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </label>
          ))}

          <button onClick={saveNotifPrefs} disabled={isPending}
            className="bg-brand text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-dark transition disabled:opacity-60">
            {isPending ? 'Saving…' : 'Save Preferences'}
          </button>
        </div>
      )}
    </div>
  );
}
