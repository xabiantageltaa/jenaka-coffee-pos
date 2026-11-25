"use client";

import React from "react";
import { Coffee, Printer, X, CheckCircle } from "lucide-react";
import { formatRupiah } from "@/lib/utils/calculations";
import { isFoodOrSnack } from "@/lib/utils/productCategory";

export interface ReceiptData {
  ticketNumber: string;
  customerName: string;
  orderType: string;
  cashierName: string;
  paymentMethod: "CASH" | "QRIS";
  cashReceived: number;
  changeGiven: number;
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  createdAt: string;
  items: {
    productName: string;
    size: string;
    sugarLevel: string;
    iceLevel: string;
    specialNotes?: string | null;
    quantity: number;
    unitPrice: number;
    subtotalPrice: number;
  }[];
}

interface DigitalReceiptModalProps {
  receipt: ReceiptData;
  onClose: () => void;
}

export default function DigitalReceiptModal({ receipt, onClose }: DigitalReceiptModalProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border-2 border-stone-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl my-8">
        {/* Modal Header */}
        <div className="bg-[#FAF6F0] border-b border-stone-300 p-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <span className="font-extrabold text-sm text-stone-900">Pembayaran Berhasil</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Receipt Printable Container */}
        <div className="p-6 font-mono text-xs text-stone-900 space-y-4 print:p-0">
          {/* Header Struk */}
          <div className="text-center space-y-1 border-b border-dashed border-stone-400 pb-4">
            <div className="w-12 h-12 mx-auto bg-stone-50 border border-stone-300 rounded-xl flex items-center justify-center mb-1 overflow-hidden p-1 shadow-2xs">
              <img
                src="/images/brand/logo-jenaka.png"
                alt="Jenaka Coffee Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <h2 className="font-extrabold text-base tracking-wider uppercase font-sans">
              Jenaka Coffee
            </h2>
            <p className="text-[10px] text-stone-600 font-sans uppercase tracking-widest font-bold">
              House of Taste
            </p>
            <p className="text-[10px] text-stone-500 font-sans">
              Sistem Kasir & Kitchen Display System
            </p>
          </div>

          {/* Meta Transaksi */}
          <div className="space-y-1 text-[11px] border-b border-dashed border-stone-300 pb-3">
            <div className="flex justify-between">
              <span className="text-stone-500">No. Tiket:</span>
              <span className="font-bold">{receipt.ticketNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Waktu:</span>
              <span>{receipt.createdAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Kasir:</span>
              <span>{receipt.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Pelanggan:</span>
              <span className="font-bold">{receipt.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Tipe Pesanan:</span>
              <span className="font-bold uppercase px-1.5 py-0.2 bg-stone-100 border border-stone-300 rounded">
                {receipt.orderType === "DINE_IN" ? "Dine-in" : "Takeaway"}
              </span>
            </div>
          </div>

          {/* Rincian Item */}
          <div className="space-y-3 border-b border-dashed border-stone-400 pb-4">
            {receipt.items.map((item, idx) => (
              <div key={idx} className="space-y-0.5">
                <div className="flex justify-between font-bold">
                  <span>
                    {item.quantity}x {item.productName}
                    {!isFoodOrSnack({ product_name: item.productName }) && ` (${item.size})`}
                  </span>
                  <span>{formatRupiah(item.subtotalPrice)}</span>
                </div>
                <div className="text-[10px] text-stone-500 pl-4 font-sans">
                  {!isFoodOrSnack({ product_name: item.productName }) && (
                    <span>Gula: {item.sugarLevel} · Es: {item.iceLevel}</span>
                  )}
                  {item.specialNotes && (
                    <span className="block text-stone-600 italic">
                      Catatan: {item.specialNotes}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Perhitungan Biaya */}
          <div className="space-y-1.5 text-xs pt-1 border-b border-dashed border-stone-400 pb-4">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal:</span>
              <span>{formatRupiah(receipt.subtotal)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Pajak PB1 (10%):</span>
              <span>{formatRupiah(receipt.taxAmount)}</span>
            </div>
            <div className="flex justify-between font-extrabold text-sm pt-1 border-t border-stone-200">
              <span>Grand Total:</span>
              <span>{formatRupiah(receipt.grandTotal)}</span>
            </div>
          </div>

          {/* Informasi Pembayaran */}
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-stone-500">Metode Bayar:</span>
              <span className="font-bold">
                {receipt.paymentMethod === "CASH" ? "Tunai (Cash)" : "QRIS (Demo Simulasi)"}
              </span>
            </div>
            {receipt.paymentMethod === "CASH" ? (
              <>
                <div className="flex justify-between text-stone-600">
                  <span>Uang Diterima:</span>
                  <span>{formatRupiah(receipt.cashReceived)}</span>
                </div>
                <div className="flex justify-between font-bold text-stone-900">
                  <span>Kembalian:</span>
                  <span>{formatRupiah(receipt.changeGiven)}</span>
                </div>
              </>
            ) : (
              <div className="p-2 bg-amber-50 border border-dashed border-amber-400 rounded text-[10px] text-amber-800 text-center font-sans font-bold">
                SIMULASI PEMBAYARAN — BUKAN QRIS AKTUAL
              </div>
            )}
          </div>

          {/* Footer Struk */}
          <div className="text-center pt-4 border-t border-dashed border-stone-300 text-[10px] text-stone-500 font-sans">
            <p>Terima kasih atas kunjungan Anda!</p>
            <p>Jenaka Coffee — House of Taste</p>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="p-4 bg-[#FAF6F0] border-t border-stone-300 flex items-center justify-end gap-3 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-stone-400 hover:border-stone-800 rounded-lg text-xs font-bold text-stone-800 transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Simpan / Cetak PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-[#2B2B2B] hover:bg-black text-white font-bold text-xs rounded-lg transition-colors shadow-sm"
          >
            Selesai / Pesanan Baru
          </button>
        </div>
      </div>
    </div>
  );
}
