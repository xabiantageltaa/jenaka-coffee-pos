export default function PosPage() {
  return (
    <div className="flex h-screen bg-stone-100">
      <div className="flex-1 flex flex-col p-4 overflow-hidden">
        <h1 className="text-xl font-bold text-stone-800">Kasir POS — Jenaka Coffee</h1>
        <p className="text-sm text-stone-500">Katalog produk dan pemesanan</p>
      </div>
      <div className="w-96 bg-white border-l border-stone-200 p-4 flex flex-col">
        <h2 className="text-lg font-bold text-stone-800">Pesanan Aktif</h2>
        <p className="text-xs text-stone-500">Keranjang pesanan pelanggan</p>
      </div>
    </div>
  );
}
