import Link from "next/link";
import { Coffee, Store, MonitorCheck, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-stone-100">
      <div className="w-full max-w-4xl text-center space-y-6">
        <div className="inline-flex items-center justify-center p-4 bg-amber-900 text-amber-50 rounded-2xl shadow-md mb-2">
          <Coffee className="w-10 h-10" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-800">
          Jenaka Coffee House of Taste
        </h1>
        <p className="text-stone-600 max-w-lg mx-auto text-base">
          Sistem Informasi Kasir (POS) & Kitchen Display System (KDS) Real-Time
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 max-w-3xl mx-auto">
          <Link
            href="/pos"
            className="group flex flex-col items-center p-6 bg-white rounded-xl shadow-sm border border-stone-200 hover:border-amber-700 hover:shadow-md transition-all text-center"
          >
            <div className="p-3 bg-amber-50 text-amber-800 rounded-lg group-hover:bg-amber-100 transition-colors mb-3">
              <Store className="w-6 h-6" />
            </div>
            <h2 className="font-semibold text-lg text-stone-800">Kasir POS</h2>
            <p className="text-xs text-stone-500 mt-1">
              Input pesanan, kustomisasi minuman, & proses checkout
            </p>
          </Link>

          <Link
            href="/kds"
            className="group flex flex-col items-center p-6 bg-white rounded-xl shadow-sm border border-stone-200 hover:border-amber-700 hover:shadow-md transition-all text-center"
          >
            <div className="p-3 bg-stone-100 text-stone-800 rounded-lg group-hover:bg-stone-200 transition-colors mb-3">
              <MonitorCheck className="w-6 h-6" />
            </div>
            <h2 className="font-semibold text-lg text-stone-800">Barista KDS</h2>
            <p className="text-xs text-stone-500 mt-1">
              Antrean pesanan dapur real-time & update status
            </p>
          </Link>

          <Link
            href="/admin"
            className="group flex flex-col items-center p-6 bg-white rounded-xl shadow-sm border border-stone-200 hover:border-amber-700 hover:shadow-md transition-all text-center"
          >
            <div className="p-3 bg-stone-100 text-stone-800 rounded-lg group-hover:bg-stone-200 transition-colors mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="font-semibold text-lg text-stone-800">Admin Dashboard</h2>
            <p className="text-xs text-stone-500 mt-1">
              KPI Harian, kelola katalog produk, & manajemen staf
            </p>
          </Link>
        </div>

        <div className="pt-4">
          <Link
            href="/login"
            className="inline-flex items-center text-sm font-medium text-amber-800 hover:text-amber-900 underline underline-offset-4"
          >
            Masuk ke Akun Staf (Login)
          </Link>
        </div>
      </div>
    </main>
  );
}
