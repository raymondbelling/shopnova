'use client';
import { useTransition } from 'react';
import { changeUserRole } from '@/src/controllers/admin.controller';

const ROLES = ['SUPER_ADMIN', 'VENDOR', 'CUSTOMER', 'DELIVERY'] as const;
const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: 'bg-red-100 text-red-700',
  VENDOR: 'bg-purple-100 text-purple-700',
  CUSTOMER: 'bg-blue-100 text-blue-700',
  DELIVERY: 'bg-green-100 text-green-700',
};

export function UserRoleSelect({ userId, currentRole }: { userId: string; currentRole: string }) {
  const [, startTransition] = useTransition();
  return (
    <select
      defaultValue={currentRole}
      onChange={e => startTransition(() => { changeUserRole(userId, e.target.value); })}
      className={`text-xs px-2 py-1 rounded-full font-medium border-0 cursor-pointer ${ROLE_COLORS[currentRole] ?? 'bg-gray-100 text-gray-600'}`}
    >
      {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
    </select>
  );
}
