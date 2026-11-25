"use client";

import React, { useState } from "react";
import { Coffee, X, Info, Plus, Minus, Utensils } from "lucide-react";
import { Product, ItemSize, SugarLevel, IceLevel, CartItem } from "@/types";
import { formatRupiah } from "@/lib/utils/calculations";
import { getProductImageUrl } from "@/lib/utils/productImages";
import { isFoodOrSnack } from "@/lib/utils/productCategory";

interface CustomizeOrderModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export default function CustomizeOrderModal({
  product,
  onClose,
  onAddToCart,
}: CustomizeOrderModalProps) {
  const isFood = isFoodOrSnack(product);
  const [size, setSize] = useState<ItemSize>("REGULAR");
  const [sugarLevel, setSugarLevel] = useState<SugarLevel>("100%");
  const [iceLevel, setIceLevel] = useState<IceLevel>("NORMAL");
  const [specialNotes, setSpecialNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  // Calculate unit price based on selected size
  const unitPrice =
    size === "LARGE" && !product.is_regular_only
      ? product.price_large
      : product.price_regular;

  const subtotalPrice = unitPrice * quantity;

  const handleAdd = () => {
    const newItem: CartItem = {
      id: `${product.product_id}-${size}-${sugarLevel}-${iceLevel}-${Date.now()}`,
      product,
      size,
      sugar_level: sugarLevel,
      ice_level: iceLevel,
      special_notes: specialNotes.trim(),
      quantity,
      unit_price: unitPrice,
      subtotal_price: subtotalPrice,
    };
    onAddToCart(newItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FAF6F0] border-2 border-stone-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-8 font-sans">
        {/* Header */}
        <div className="bg-[#EFEAE2] border-b-2 border-stone-800 p-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">Customize Order</h2>
            <p className="text-xs text-stone-600 font-medium">{product.product_name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-stone-300 rounded text-stone-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto text-xs">
          {/* Product Summary Preview */}
          <div className="p-4 bg-white border border-stone-300 rounded-xl flex items-center gap-4 shadow-xs">
            {getProductImageUrl(product) ? (
              <img
                src={getProductImageUrl(product)!}
                alt={product.product_name}
                className="w-16 h-16 rounded-xl object-cover border border-stone-400 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 bg-[#EFEAE2] border border-stone-400 rounded-lg flex items-center justify-center shrink-0">
                <Coffee className="w-7 h-7 text-stone-800" />
              </div>
            )}
            <div className="flex-1">
              <h3 className="font-extrabold text-stone-900 text-sm">{product.product_name}</h3>
              <p className="text-stone-500 text-[11px] mt-0.5 line-clamp-1">
                {product.description || "Minuman segar pilihan Jenaka Coffee"}
              </p>
              <p className="text-stone-700 font-bold mt-1 text-xs">
                {product.is_regular_only
                  ? `Regular: ${formatRupiah(product.price_regular)}`
                  : `R: ${formatRupiah(product.price_regular)} | L: ${formatRupiah(product.price_large)}`}
              </p>
            </div>
          </div>

          {/* 1. SIZE / PORTION SELECTION */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-extrabold uppercase tracking-wider text-stone-700 text-[11px]">
                {isFood ? "Porsi / Portion" : "Size"}
              </span>
              <div className="flex-1 border-t border-dashed border-stone-300"></div>
            </div>

            {isFood ? (
              <div className="p-3.5 border-2 border-stone-800 bg-[#EFEAE2] rounded-xl flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-stone-800 text-amber-50 flex items-center justify-center">
                    <Utensils className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-extrabold text-stone-900 text-sm">Porsi Standar</span>
                    <p className="text-[10px] text-stone-500">Default portion size</p>
                  </div>
                </div>
                <span className="font-extrabold text-stone-900 text-sm">
                  {formatRupiah(product.price_regular)}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {/* Regular Option */}
                <label
                  onClick={() => setSize("REGULAR")}
                  className={`p-3.5 border-2 rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                    size === "REGULAR"
                      ? "border-stone-800 bg-[#EFEAE2] shadow-xs"
                      : "border-stone-300 bg-white hover:border-stone-400"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        size === "REGULAR" ? "border-stone-800 bg-stone-800" : "border-stone-400"
                      }`}
                    >
                      {size === "REGULAR" && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-stone-900 text-sm">Regular (R)</span>
                    </div>
                  </div>
                  <span className="font-bold text-stone-800 text-xs">
                    {formatRupiah(product.price_regular)}
                  </span>
                </label>

                {/* Large Option */}
                <label
                  onClick={() => {
                    if (!product.is_regular_only) setSize("LARGE");
                  }}
                  className={`p-3.5 border-2 rounded-xl flex items-center justify-between transition-all ${
                    product.is_regular_only
                      ? "opacity-50 cursor-not-allowed bg-stone-100 border-dashed border-stone-300"
                      : size === "LARGE"
                      ? "border-stone-800 bg-[#EFEAE2] shadow-xs cursor-pointer"
                      : "border-stone-300 bg-white hover:border-stone-400 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        size === "LARGE" ? "border-stone-800 bg-stone-800" : "border-stone-400"
                      }`}
                    >
                      {size === "LARGE" && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-stone-900 text-sm">Large (L)</span>
                    </div>
                  </div>
                  <span className="font-bold text-stone-800 text-xs">
                    {product.is_regular_only ? "—" : formatRupiah(product.price_large)}
                  </span>
                </label>
              </div>
            )}

            {/* Note for Regular-only products (Minuman) */}
            {!isFood && product.is_regular_only && (
              <div className="p-2.5 bg-amber-50/80 border border-dashed border-amber-300 rounded-lg flex items-center gap-2 text-[11px] text-amber-900">
                <Info className="w-4 h-4 shrink-0 text-amber-700" />
                <span>
                  Khusus <strong>{product.product_name}</strong>: Hanya tersedia ukuran Regular Only (
                  {formatRupiah(product.price_regular)}).
                </span>
              </div>
            )}
          </div>

          {/* 2. SUGAR & ICE LEVEL (Hanya untuk Minuman, Tersembunyi untuk Makanan/Snack) */}
          {!isFood && (
            <>
              {/* SUGAR LEVEL */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-stone-700 text-[11px]">
                    Sugar Level
                  </span>
                  <div className="flex-1 border-t border-dashed border-stone-300"></div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { level: "100%" as SugarLevel, title: "Normal Sugar", desc: "100%" },
                    { level: "50%" as SugarLevel, title: "Less Sugar", desc: "50%" },
                    { level: "0%" as SugarLevel, title: "No Sugar", desc: "0%" },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.level}
                      onClick={() => setSugarLevel(opt.level)}
                      className={`p-3 border-2 rounded-xl text-center transition-all ${
                        sugarLevel === opt.level
                          ? "border-stone-800 bg-[#EFEAE2] shadow-xs font-bold"
                          : "border-stone-300 bg-white hover:border-stone-400 font-semibold"
                      }`}
                    >
                      <div className="text-xs text-stone-900">{opt.title}</div>
                      <div className="text-[10px] text-stone-500 mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* ICE LEVEL */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-stone-700 text-[11px]">
                    Ice Level
                  </span>
                  <div className="flex-1 border-t border-dashed border-stone-300"></div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { level: "NORMAL" as IceLevel, title: "Normal Ice" },
                    { level: "LESS" as IceLevel, title: "Less Ice" },
                    { level: "EXTRA" as IceLevel, title: "Extra Ice" },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.level}
                      onClick={() => setIceLevel(opt.level)}
                      className={`p-3 border-2 rounded-xl text-center transition-all ${
                        iceLevel === opt.level
                          ? "border-stone-800 bg-[#EFEAE2] shadow-xs font-bold"
                          : "border-stone-300 bg-white hover:border-stone-400 font-semibold"
                      }`}
                    >
                      <div className="text-xs text-stone-900">{opt.title}</div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 3. SPECIAL INSTRUCTIONS */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-extrabold uppercase tracking-wider text-stone-700 text-[11px]">
                Special Instructions
              </span>
              <div className="flex-1 border-t border-dashed border-stone-300"></div>
            </div>
            <textarea
              rows={2}
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder={
                isFood
                  ? "Catatan dapur (contoh: saus dipisah, tidak pedas, ekstra sendok)..."
                  : "Add notes for barista (contoh: pisah es, foam tebal)..."
              }
              className="w-full p-3 bg-white border border-stone-300 rounded-xl text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-800"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-[#EFEAE2] border-t-2 border-stone-800 p-4 flex items-center justify-between">
          {/* Quantity Selector */}
          <div className="flex items-center gap-2">
            <span className="font-bold text-stone-700 text-xs">Qty:</span>
            <div className="flex items-center border-2 border-stone-800 rounded-lg bg-white overflow-hidden shadow-xs">
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                className="p-1.5 hover:bg-stone-100 text-stone-700 transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-3 py-1 font-extrabold text-sm text-stone-900 min-w-[32px] text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((prev) => prev + 1)}
                className="p-1.5 hover:bg-stone-100 text-stone-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-white border border-stone-400 hover:border-stone-800 rounded-lg text-xs font-bold text-stone-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="px-6 py-2.5 bg-[#2B2B2B] hover:bg-black text-white font-bold text-xs rounded-lg transition-colors shadow-sm flex items-center gap-2"
            >
              <span>Add to Order</span>
              <span>•</span>
              <span>{formatRupiah(subtotalPrice)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
