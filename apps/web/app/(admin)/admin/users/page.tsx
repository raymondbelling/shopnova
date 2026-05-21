import { fetchUsers } from '@/src/models/user.model';
import { deleteUser } from '@/src/controllers/admin.controller';
import { UserRoleSelect } from './UserRoleSelect';

const ROLES = ['SUPER_ADMIN', 'VENDOR', 'CUSTOMER', 'DELIVERY'] as const;

export default async function UsersPage({ searchParams }: { searchParams: Record<string, string> }) {
  const page = searchParams['page'] ?? '1';
  const search = searchParams['search'] ?? '';
  const role = searchParams['role'] ?? '';

  const { data: users, meta } = await fetchUsers({ page, limit: '20', ...(search && { search }), ...(role && { role }) });

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <p className="text-sm text-gray-500">{meta.total} total</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <form>
          <input type="hidden" name="role" value={role} />
          <input name="search" defaultValue={search} placeholder="Search name or email…"
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand w-64" />
        </form>
        <div className="flex gap-1">
          {['', ...ROLES].map(r => (
            <a key={r} href={`/admin/users?role=${r}&search=${search}`}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                role === r ? 'bg-navy text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}>
              {r || 'All'}
            </a>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-3 text-left">User</th>
              <th className="px-6 py-3 text-left">Role</th>
              <th className="px-6 py-3 text-left">Verified</th>
              <th className="px-6 py-3 text-left">Joined</th>
              <th className="px-6 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map(user => (
              <tr key={user.id} className={user.deletedAt ? 'opacity-50' : ''}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {user.name[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{user.name}</p>
                      <p className="text-gray-400 text-xs">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <UserRoleSelect userId={user.id} currentRole={user.role} />
                </td>
                <td className="px-6 py-4">
                  <span className={`w-2 h-2 rounded-full inline-block ${user.isVerified ? 'bg-green-500' : 'bg-gray-300'}`} />
                </td>
                <td className="px-6 py-4 text-gray-500">
                  {new Date(user.createdAt).toLocaleDateString('en-ZA')}
                </td>
                <td className="px-6 py-4">
                  {!user.deletedAt && (
                    <form action={deleteUser.bind(null, user.id)}>
                      <button className="text-xs text-red-500 hover:text-red-700 font-medium">Delete</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
          <p>Page {meta.page} of {meta.totalPages}</p>
          <div className="flex gap-2">
            {meta.page > 1 && (
              <a href={`/admin/users?page=${meta.page - 1}&search=${search}&role=${role}`}
                className="px-3 py-1 border border-gray-200 rounded-lg hover:bg-gray-50">Prev</a>
            )}
            {meta.page < meta.totalPages && (
              <a href={`/admin/users?page=${meta.page + 1}&search=${search}&role=${role}`}
                className="px-3 py-1 border border-gray-200 rounded-lg hover:bg-gray-50">Next</a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
