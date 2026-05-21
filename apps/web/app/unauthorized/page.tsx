export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">403</h1>
        <p className="text-gray-600 mb-6">You don&apos;t have permission to access this page.</p>
        <a href="/login" className="text-brand font-medium hover:underline">Back to login</a>
      </div>
    </div>
  );
}
