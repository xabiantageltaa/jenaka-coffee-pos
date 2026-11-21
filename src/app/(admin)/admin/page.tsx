export default function AdminPage() {
  return (
    <div className="min-h-screen bg-stone-50 p-6">
      <header className="pb-4 border-b border-stone-200">
        <h1 className="text-2xl font-bold text-stone-800">Admin Dashboard — Jenaka Coffee</h1>
        <p className="text-sm text-stone-500">Ringkasan KPI Harian, Katalog Produk, dan Manajemen Staf</p>
      </header>
      <div className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Daily KPIs placeholder */}
      </div>
    </div>
  );
}
