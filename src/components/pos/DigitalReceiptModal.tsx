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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* Modal Header */}
        <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-3.5 sm:p-4 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <span className="font-extrabold text-sm text-jenaka-navy">Pembayaran Berhasil</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Receipt Printable Container */}
        <div className="p-4 sm:p-6 font-mono text-xs text-jenaka-charcoal space-y-4 overflow-y-auto flex-1 print:p-0 print:overflow-visible">
          {/* Header Struk */}
          <div className="text-center space-y-1 border-b border-dashed border-jenaka-border pb-4">
            <div className="w-12 h-12 mx-auto bg-white border border-jenaka-border rounded-xl flex items-center justify-center mb-1 overflow-hidden p-1 shadow-2xs">
              <img
                src="/images/brand/logo-jenaka.png"
                alt="Jenaka Coffee Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <h2 className="font-black text-base tracking-wider uppercase font-sans text-jenaka-navy">
              Jenaka Coffee
            </h2>
            <p className="text-[10px] text-jenaka-orange font-sans uppercase tracking-widest font-bold">
              House of Taste
            </p>
            <p className="text-[10px] text-jenaka-muted font-sans">
              Sistem Kasir & Kitchen Display System
            </p>
          </div>

          {/* Meta Transaksi */}
          <div className="space-y-1 text-[11px] border-b border-dashed border-jenaka-border pb-3">
            <div className="flex justify-between">
              <span className="text-jenaka-muted">No. Tiket:</span>
              <span className="font-bold text-jenaka-navy">{receipt.ticketNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-jenaka-muted">Waktu:</span>
              <span>{receipt.createdAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-jenaka-muted">Kasir:</span>
              <span>{receipt.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-jenaka-muted">Pelanggan:</span>
              <span className="font-bold text-jenaka-charcoal">{receipt.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-jenaka-muted">Tipe Pesanan:</span>
              <span className="font-bold uppercase px-1.5 py-0.5 bg-jenaka-navy/10 border border-jenaka-navy/20 text-jenaka-navy rounded text-[10px]">
                {receipt.orderType === "DINE_IN" ? "Dine-in" : "Takeaway"}
              </span>
            </div>
          </div>

          {/* Rincian Item */}
          <div className="space-y-3 border-b border-dashed border-jenaka-border pb-4">
            {receipt.items.map((item, idx) => (
              <div key={idx} className="space-y-0.5">
                <div className="flex justify-between font-bold">
                  <span className="text-jenaka-navy">
                    {item.quantity}x {item.productName}
                    {!isFoodOrSnack({ product_name: item.productName }) && ` (${item.size})`}
                  </span>
                  <span>{formatRupiah(item.subtotalPrice)}</span>
                </div>
                <div className="text-[10px] text-jenaka-muted pl-4 font-sans">
                  {!isFoodOrSnack({ product_name: item.productName }) && (
                    <span>Gula: {item.sugarLevel} · Es: {item.iceLevel}</span>
                  )}
                  {item.specialNotes && (
                    <span className="block text-jenaka-charcoal italic">
                      Catatan: {item.specialNotes}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Perhitungan Biaya */}
          <div className="space-y-1.5 text-xs pt-1 border-b border-dashed border-jenaka-border pb-4">
            <div className="flex justify-between text-jenaka-muted">
              <span>Subtotal:</span>
              <span>{formatRupiah(receipt.subtotal)}</span>
            </div>
            <div className="flex justify-between text-jenaka-muted">
              <span>Pajak PB1 (10%):</span>
              <span>{formatRupiah(receipt.taxAmount)}</span>
            </div>
            <div className="flex justify-between font-black text-sm pt-1 border-t border-jenaka-border text-jenaka-navy">
              <span>Grand Total:</span>
              <span>{formatRupiah(receipt.grandTotal)}</span>
            </div>
          </div>

          {/* Informasi Pembayaran */}
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-jenaka-muted">Metode Bayar:</span>
              <span className="font-bold text-jenaka-navy">
                {receipt.paymentMethod === "CASH" ? "Tunai (Cash)" : "QRIS (Demo Simulasi)"}
              </span>
            </div>
            {receipt.paymentMethod === "CASH" ? (
              <>
                <div className="flex justify-between text-jenaka-muted">
                  <span>Uang Diterima:</span>
                  <span>{formatRupiah(receipt.cashReceived)}</span>
                </div>
                <div className="flex justify-between font-bold text-jenaka-navy">
                  <span>Kembalian:</span>
                  <span>{formatRupiah(receipt.changeGiven)}</span>
                </div>
              </>
            ) : (
              <div className="p-2 bg-jenaka-orange-50 border border-dashed border-jenaka-orange/30 rounded text-[10px] text-jenaka-orange-hover text-center font-sans font-bold">
                SIMULASI PEMBAYARAN — BUKAN QRIS AKTUAL
              </div>
            )}
          </div>

          {/* Footer Struk */}
          <div className="text-center pt-4 border-t border-dashed border-jenaka-border text-[10px] text-jenaka-muted font-sans">
            <p>Terima kasih atas kunjungan Anda!</p>
            <p className="font-bold text-jenaka-navy">Jenaka Coffee — House of Taste</p>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="p-3.5 sm:p-4 bg-jenaka-bg/70 border-t border-jenaka-border flex flex-col xs:flex-row items-stretch xs:items-center justify-end gap-2.5 sm:gap-3 shrink-0 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-lg text-xs font-bold text-jenaka-navy transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Simpan / Cetak PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 sm:px-6 py-2.5 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white font-bold text-xs rounded-lg transition-colors shadow-sm text-center"
          >
            Selesai / Pesanan Baru
          </button>
        </div>
      </div>
    </div>
  );
}
