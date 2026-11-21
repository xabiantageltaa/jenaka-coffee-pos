"use client";

import React, { useState } from "react";
import { QrCode, X, Check, AlertCircle, Banknote, ShieldAlert } from "lucide-react";
import { PaymentMethod, OrderType } from "@/types";
import { formatRupiah, calculateChange } from "@/lib/utils/calculations";

interface PaymentCheckoutModalProps {
  orderNumber: string;
  customerName: string;
  orderType: OrderType;
  grandTotal: number;
  onClose: () => void;
  onConfirmPayment: (paymentDetails: {
    paymentMethod: PaymentMethod;
    cashReceived: number;
    changeGiven: number;
  }) => Promise<void>;
}

export default function PaymentCheckoutModal({
  orderNumber,
  customerName,
  orderType,
  grandTotal,
  onClose,
  onConfirmPayment,
}: PaymentCheckoutModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [cashReceived, setCashReceived] = useState<number>(grandTotal);
  const [qrisSimulatedSuccess, setQrisSimulatedSuccess] = useState<boolean>(false);
  const [printReceipt, setPrintReceipt] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Calculate change for cash
  const changeGiven = calculateChange(cashReceived, grandTotal);
  const isCashSufficient = cashReceived >= grandTotal;

  // Quick tender presets
  const quickTenderOptions = [
    grandTotal,
    Math.ceil(grandTotal / 50000) * 50000 || 50000,
    100000,
  ].filter((v, idx, arr) => v >= grandTotal && arr.indexOf(v) === idx);

  const handleConfirm = async () => {
    setErrorMessage(null);

    if (paymentMethod === "CASH" && !isCashSufficient) {
      setErrorMessage("Nominal uang yang diterima kurang dari total tagihan.");
      return;
    }

    if (paymentMethod === "QRIS" && !qrisSimulatedSuccess) {
      setErrorMessage("Silakan tekan tombol 'Simulasi Pembayaran Berhasil' terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirmPayment({
        paymentMethod,
        cashReceived: paymentMethod === "CASH" ? cashReceived : grandTotal,
        changeGiven: paymentMethod === "CASH" ? changeGiven : 0,
      });
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal memproses transaksi.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="bg-[#FAF6F0] border-2 border-stone-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-8">
        {/* Header */}
        <div className="bg-[#EFEAE2] border-b-2 border-stone-800 p-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">Select Payment Method</h2>
            <p className="text-xs text-stone-600 font-medium">
              Order {orderNumber} • Customer: {customerName || "Pelanggan"} •{" "}
              {orderType === "DINE_IN" ? "Dine-in" : "Takeaway"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-stone-300 rounded text-stone-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs">
          {/* Total Amount Due Display */}
          <div className="p-4 bg-white border-2 border-stone-800 rounded-xl flex items-center justify-between shadow-xs">
            <span className="font-extrabold uppercase tracking-wider text-stone-600 text-[11px]">
              Total Amount Due
            </span>
            <span className="text-2xl font-black text-stone-900">
              {formatRupiah(grandTotal)}
            </span>
          </div>

          {/* Payment Method Selector Tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("CASH");
                setErrorMessage(null);
              }}
              className={`p-3 border-2 rounded-xl flex items-center justify-center gap-2 font-bold transition-all ${
                paymentMethod === "CASH"
                  ? "border-stone-800 bg-[#2B2B2B] text-white shadow-xs"
                  : "border-stone-300 bg-white text-stone-700 hover:border-stone-400"
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Cash (Tunai)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentMethod("QRIS");
                setErrorMessage(null);
              }}
              className={`p-3 border-2 rounded-xl flex items-center justify-center gap-2 font-bold transition-all ${
                paymentMethod === "QRIS"
                  ? "border-stone-800 bg-[#2B2B2B] text-white shadow-xs"
                  : "border-stone-300 bg-white text-stone-700 hover:border-stone-400"
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>QRIS (Demo Simulasi)</span>
            </button>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-300 rounded-lg flex items-center gap-2 text-red-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 1. CASH PAYMENT SECTION */}
          {paymentMethod === "CASH" && (
            <div className="p-4 bg-white border border-stone-300 rounded-xl space-y-4 shadow-xs">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                  Cash Received (Rp)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={cashReceived}
                    onChange={(e) => setCashReceived(Number(e.target.value))}
                    className="w-full pl-3 pr-10 py-2.5 bg-[#FAF6F0] border border-stone-400 rounded-lg text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                  />
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-bold text-stone-500">
                    Rp
                  </span>
                </div>
              </div>

              {/* Quick Tender Buttons */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                  Quick Tender
                </span>
                <div className="flex flex-wrap gap-2">
                  {quickTenderOptions.map((amount, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCashReceived(amount)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                        cashReceived === amount
                          ? "bg-stone-800 text-white border-stone-800"
                          : "bg-[#FAF6F0] border-stone-300 text-stone-800 hover:border-stone-600"
                      }`}
                    >
                      {formatRupiah(amount)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Change (Kembalian) Box */}
              <div className="p-3.5 bg-[#FAF6F0] border border-dashed border-stone-400 rounded-xl flex items-center justify-between">
                <span className="font-bold text-stone-700">Change (Kembalian):</span>
                <span
                  className={`text-lg font-black ${
                    isCashSufficient ? "text-stone-900" : "text-red-600"
                  }`}
                >
                  {isCashSufficient ? formatRupiah(changeGiven) : "Uang Kurang"}
                </span>
              </div>
            </div>
          )}

          {/* 2. QRIS SIMULATION SECTION */}
          {paymentMethod === "QRIS" && (
            <div className="p-5 bg-white border border-stone-300 rounded-xl space-y-4 text-center shadow-xs">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-[11px] font-extrabold uppercase tracking-wider">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                <span>Simulasi Pembayaran — Bukan QRIS Aktual</span>
              </div>

              {/* Dummy QR Box */}
              <div className="w-44 h-44 mx-auto border-2 border-dashed border-stone-400 rounded-2xl flex flex-col items-center justify-center p-3 bg-[#FAF6F0]">
                <QrCode className="w-28 h-28 text-stone-800" />
                <span className="text-[10px] text-stone-500 font-bold mt-1">
                  Scan QRIS to Pay
                </span>
              </div>

              <p className="text-[11px] text-stone-500">
                {qrisSimulatedSuccess
                  ? "✓ Simulasi pembayaran sukses terverifikasi."
                  : "Menunggu kasir menekan tombol simulasi sukses di bawah..."}
              </p>

              <button
                type="button"
                onClick={() => setQrisSimulatedSuccess(true)}
                className={`w-full py-2.5 px-4 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                  qrisSimulatedSuccess
                    ? "bg-emerald-600 text-white"
                    : "bg-[#EFEAE2] border border-stone-400 text-stone-800 hover:bg-stone-300"
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {qrisSimulatedSuccess
                    ? "Pembayaran QRIS Berhasil Disimulasikan"
                    : "Simulate Payment Success"}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#EFEAE2] border-t-2 border-stone-800 p-4 flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-stone-700">
            <input
              type="checkbox"
              checked={printReceipt}
              onChange={(e) => setPrintReceipt(e.target.checked)}
              className="w-4 h-4 rounded text-stone-800 focus:ring-stone-800"
            />
            <span>Digital Receipt</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 bg-white border border-stone-400 hover:border-stone-800 rounded-lg font-bold text-stone-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={
                isSubmitting ||
                (paymentMethod === "CASH" && !isCashSufficient) ||
                (paymentMethod === "QRIS" && !qrisSimulatedSuccess)
              }
              className="px-6 py-2.5 bg-[#2B2B2B] hover:bg-black text-white font-bold rounded-lg transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Menyimpan Transaksi..." : "Confirm & Complete Payment"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
