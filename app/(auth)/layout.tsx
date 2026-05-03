export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Zentrix CRM</h1>
          <p className="mt-2 text-gray-600">Manage your referrals and rebates</p>
        </div>
        <div className="bg-white shadow-lg rounded-2xl p-8">
          {children}
        </div>
      </div>
    </div>
  );
}