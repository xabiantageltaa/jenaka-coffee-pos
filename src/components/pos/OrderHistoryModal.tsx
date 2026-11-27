"use client";

import React, { useState, useEffect } from "react";
import { History, X, Search, Printer, RotateCw, ShoppingBag, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils/calculations";
import { ReceiptData } from "@/components/pos/DigitalReceiptModal";

interface OrderHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onViewReceipt: (receipt: ReceiptData) => void;
}

export default function OrderHistoryModal({
  isOpen,
  onClose,
  onViewReceipt,
}: OrderHistoryModalProps) {
  const supabase = createClient();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchTodayOrders = async () => {
    setLoading(true);
    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from("transactions")
        .select(`
          *,
          cashier:profiles(full_name),
          items:transaction_items(
            *,
            product:products(product_name)
          )
        `)
        .eq("transaction_status", "PAID")
        .gte("created_at", todayStart.toISOString())
        .order("created_at", { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.error("Gagal mengambil riwayat transaksi kasir:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchTodayOrders();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Filtered orders
  const filteredOrders = orders.filter((o) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      o.ticket_number?.toLowerCase().includes(q) ||
      o.customer_name?.toLowerCase().includes(q)
    );
  });

  const handleOpenReceipt = (tx: any) => {
    const formattedReceipt: ReceiptData = {
      ticketNumber: tx.ticket_number,
      customerName: tx.customer_name,
      orderType: tx.order_type,
      cashierName: tx.cashier?.full_name || "Kasir",
      paymentMethod: tx.payment_method,
      cashReceived: Number(tx.cash_received) || Number(tx.grand_total),
      changeGiven: Number(tx.change_given) || 0,
      subtotal: Number(tx.subtotal) || 0,
      taxAmount: Number(tx.tax_amount) || 0,
      grandTotal: Number(tx.grand_total) || 0,
      createdAt: new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(tx.created_at)),
      items: (tx.items || []).map((item: any) => ({
        productName: item.product?.product_name || "Minuman",
        size: item.size,
        sugarLevel: item.sugar_level,
        iceLevel: item.ice_level,
        specialNotes: item.special_notes,
        quantity: item.quantity,
        unitPrice: Number(item.unit_price),
        subtotalPrice: Number(item.subtotal_price),
      })),
    };

    onViewReceipt(formattedReceipt);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
      <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-3.5 sm:p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="p-1.5 sm:p-2 bg-jenaka-navy text-amber-50 rounded-lg">
              <History className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-jenaka-navy leading-none">
                Riwayat Pesanan Hari Ini
              </h2>
              <p className="text-[10px] sm:text-xs text-jenaka-muted font-medium mt-1">
                Daftar transaksi kasir yang selesai untuk shift hari ini
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={fetchTodayOrders}
              title="Refresh Riwayat"
              className="p-1.5 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-3 sm:p-4 bg-white border-b border-jenaka-border flex flex-col xs:flex-row items-stretch xs:items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-jenaka-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari berdasarkan nomor tiket atau nama pelanggan..."
              className="w-full pl-9 pr-3 py-2 bg-jenaka-bg/40 border border-jenaka-border rounded-lg text-xs font-semibold text-jenaka-charcoal placeholder-jenaka-muted/60 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
            />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-jenaka-muted whitespace-nowrap text-right xs:text-left">
            {filteredOrders.length} transaksi
          </span>
        </div>

        {/* Orders List */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 space-y-2.5 sm:space-y-3">
          {loading ? (
            <div className="py-12 text-center text-jenaka-muted text-xs font-semibold">
              Memuat riwayat transaksi...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-12 text-center text-jenaka-muted space-y-2">
              <ShoppingBag className="w-10 h-10 mx-auto text-jenaka-border" />
              <p className="font-extrabold text-sm text-jenaka-navy">
                Belum ada transaksi pada shift hari ini
              </p>
              <p className="text-xs text-jenaka-muted">
                Transaksi yang berhasil diselesaikan di kasir akan tercatat di sini.
              </p>
            </div>
          ) : (
            filteredOrders.map((tx) => (
              <div
                key={tx.transaction_id}
                className="p-3.5 bg-white border border-jenaka-border rounded-xl hover:border-jenaka-navy/40 hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-jenaka-navy text-sm">
                      {tx.ticket_number}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                        tx.order_type === "DINE_IN"
                          ? "bg-jenaka-navy text-white"
                          : "bg-jenaka-bg/60 border border-jenaka-border text-jenaka-charcoal"
                      }`}
                    >
                      {tx.order_type === "DINE_IN" ? "Dine-in" : "Takeaway"}
                    </span>
                    <span className="px-2 py-0.5 bg-jenaka-orange-50 border border-jenaka-orange/20 rounded text-[10px] font-bold text-jenaka-orange-hover">
                      {tx.payment_method === "CASH" ? "Cash" : "QRIS"}
                    </span>
                  </div>

                  <p className="text-jenaka-charcoal font-bold">
                    Pelanggan: <span className="text-jenaka-navy">{tx.customer_name}</span>
                  </p>

                  {/* Summary Items */}
                  <p className="text-[11px] text-jenaka-muted line-clamp-1">
                    {tx.items?.map((it: any) => `${it.quantity}x ${it.product?.product_name || "Item"} (${it.size})`).join(", ")}
                  </p>

                  <div className="flex items-center gap-1.5 text-[10px] text-jenaka-muted">
                    <Clock className="w-3 h-3" />
                    <span>
                      {new Intl.DateTimeFormat("id-ID", {
                        timeZone: "Asia/Jakarta",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(tx.created_at))} WIB
                    </span>
                  </div>
                </div>

                {/* Right side: Total & Action */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-jenaka-border/50 shrink-0 gap-2">
                  <span className="text-sm font-black text-jenaka-navy">
                    {formatRupiah(tx.grand_total)}
                  </span>

                  <button
                    onClick={() => handleOpenReceipt(tx)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-jenaka-bg/60 hover:bg-jenaka-navy/10 border border-jenaka-border hover:border-jenaka-navy/30 rounded-lg text-xs font-bold text-jenaka-navy transition-colors shadow-2xs"
                  >
                    <Printer className="w-3.5 h-3.5 text-jenaka-navy" />
                    <span>Lihat / Cetak Ulang</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="bg-jenaka-bg/70 border-t border-jenaka-border p-3 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white rounded-lg text-xs font-bold transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
