"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Coffee,
  Search,
  Plus,
  Minus,
  Trash2,
  Clock,
  LogOut,
  ShoppingBag,
  Store,
  MonitorCheck,
  ShieldCheck,
  CheckCircle,
  History,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Product, Category, CartItem, OrderType, UserProfile } from "@/types";
import { calculateTotals, formatRupiah } from "@/lib/utils/calculations";
import { getProductImageUrl } from "@/lib/utils/productImages";
import { isFoodOrSnack } from "@/lib/utils/productCategory";
import CustomizeOrderModal from "@/components/pos/CustomizeOrderModal";
import PaymentCheckoutModal from "@/components/pos/PaymentCheckoutModal";
import DigitalReceiptModal, { ReceiptData } from "@/components/pos/DigitalReceiptModal";
import OrderHistoryModal from "@/components/pos/OrderHistoryModal";

export default function PosPage() {
  const router = useRouter();
  const supabase = createClient();

  // Authentication & Staff State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  // Catalog Data
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Cart & Order State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState<string>("");
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [orderNumber, setOrderNumber] = useState<string>("#001");

  // Modals State
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrderHistoryOpen, setIsOrderHistoryOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);

  // Clock
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(now)
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  // Helper untuk mendapatkan nomor antrean harian sekuensial (#001, #002, dst.)
  const fetchNextQueueNumber = async (): Promise<string> => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Ambil transaksi terakhir hari ini untuk memastikan nomor urut selalu berurutan naik
      const { data: latestTodayTx } = await supabase
        .from("transactions")
        .select("ticket_number")
        .gte("created_at", today.toISOString())
        .order("created_at", { ascending: false })
        .limit(1);

      let nextQueueNum = 1;
      if (latestTodayTx && latestTodayTx.length > 0 && latestTodayTx[0].ticket_number?.startsWith("#")) {
        const parsed = parseInt(latestTodayTx[0].ticket_number.replace("#", ""), 10);
        if (!isNaN(parsed)) {
          nextQueueNum = parsed + 1;
        }
      } else {
        // Jika belum ada pesanan berformat '#' hari ini, gunakan total pesanan hari ini + 1
        const { count } = await supabase
          .from("transactions")
          .select("*", { count: "exact", head: true })
          .gte("created_at", today.toISOString());
        nextQueueNum = (count || 0) + 1;
      }

      return `#${String(nextQueueNum).padStart(3, "0")}`;
    } catch (err) {
      console.error("Gagal mendapatkan nomor antrean:", err);
      return "#001";
    }
  };

  // Fetch initial data
  useEffect(() => {
    const initPOS = async () => {
      setLoading(true);
      try {
        // 1. Check user
        const { data: authData } = await supabase.auth.getUser();
        if (!authData.user) {
          router.push("/login");
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authData.user.id)
          .single();

        if (profile) setCurrentUser(profile);

        // 2. Fetch categories
        const { data: catData } = await supabase
          .from("categories")
          .select("*")
          .order("category_name", { ascending: true });

        setCategories(catData || []);

        // 3. Fetch products (available only)
        const { data: prodData } = await supabase
          .from("products")
          .select("*, category:categories(*)")
          .eq("is_available", true)
          .order("product_name", { ascending: true });

        setProducts(prodData || []);

        // Dapatkan nomor antrean harian sekuensial (#001, #002, dst.)
        const initialOrderNumber = await fetchNextQueueNumber();
        setOrderNumber(initialOrderNumber);
      } catch (err) {
        console.error("Error loading POS:", err);
      } finally {
        setLoading(false);
      }
    };

    initPOS();
  }, []);

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const matchesCat =
      selectedCategory === "ALL" || p.category_id === selectedCategory;
    const matchesSearch =
      searchQuery.trim() === "" ||
      p.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Cart Calculations
  const { subtotal, taxAmount, grandTotal } = calculateTotals(cart);

  // Cart Actions
  const handleAddToCart = (item: CartItem) => {
    setCart((prev) => {
      // Check if exact same product + customization already exists in cart
      const existingIdx = prev.findIndex(
        (i) =>
          i.product.product_id === item.product.product_id &&
          i.size === item.size &&
          i.sugar_level === item.sugar_level &&
          i.ice_level === item.ice_level &&
          i.special_notes === item.special_notes
      );

      if (existingIdx > -1) {
        const updated = [...prev];
        const newQty = updated[existingIdx].quantity + item.quantity;
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: newQty,
          subtotal_price: updated[existingIdx].unit_price * newQty,
        };
        return updated;
      }
      return [...prev, item];
    });
  };

  const handleUpdateQuantity = (index: number, delta: number) => {
    setCart((prev) => {
      const updated = [...prev];
      const newQty = updated[index].quantity + delta;
      if (newQty <= 0) {
        return updated.filter((_, idx) => idx !== index);
      }
      updated[index] = {
        ...updated[index],
        quantity: newQty,
        subtotal_price: updated[index].unit_price * newQty,
      };
      return updated;
    });
  };

  const handleClearOrder = () => {
    if (cart.length === 0) return;
    if (confirm("Apakah Anda yakin ingin mengosongkan keranjang pesanan?")) {
      setCart([]);
      setCustomerName("");
    }
  };

  // Complete Payment & Dispatch to Database
  const handleConfirmPayment = async (details: {
    paymentMethod: "CASH" | "QRIS";
    cashReceived: number;
    changeGiven: number;
  }) => {
    const { data: authData } = await supabase.auth.getUser();
    const activeUserId = authData.user?.id || currentUser?.id;
    if (!activeUserId) throw new Error("Sesi kasir tidak valid atau telah kedaluwarsa.");

    // Dapatkan nomor antrean harian berurutan (#001, #002, dst.) yang me-reset setiap hari
    let ticketNumber = await fetchNextQueueNumber();
    const custName = customerName.trim() || "Pelanggan";

    // 1. Insert Transaction Header
    let { data: tx, error: txError } = await supabase
      .from("transactions")
      .insert({
        cashier_id: activeUserId,
        ticket_number: ticketNumber,
        customer_name: custName,
        order_type: orderType,
        subtotal,
        tax_amount: taxAmount,
        grand_total: grandTotal,
        payment_method: details.paymentMethod,
        cash_received: details.cashReceived,
        change_given: details.changeGiven,
        transaction_status: "PAID",
      })
      .select()
      .single();

    // Fallback otomatis jika terjadi benturan nomor tiket
    if (txError && txError.code === "23505") {
      const parsed = parseInt(ticketNumber.replace("#", ""), 10) || 1;
      ticketNumber = `#${String(parsed + 1).padStart(3, "0")}`;
      const retryResult = await supabase
        .from("transactions")
        .insert({
          cashier_id: activeUserId,
          ticket_number: ticketNumber,
          customer_name: custName,
          order_type: orderType,
          subtotal,
          tax_amount: taxAmount,
          grand_total: grandTotal,
          payment_method: details.paymentMethod,
          cash_received: details.cashReceived,
          change_given: details.changeGiven,
          transaction_status: "PAID",
        })
        .select()
        .single();

      if (!retryResult.error && retryResult.data) {
        tx = retryResult.data;
        txError = null;
      }
    }

    if (txError || !tx) throw txError;

    // 2. Insert Transaction Items
    const itemsToInsert = cart.map((item) => ({
      transaction_id: tx.transaction_id,
      product_id: item.product.product_id,
      size: item.size,
      sugar_level: item.sugar_level,
      ice_level: item.ice_level,
      special_notes: item.special_notes || null,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal_price: item.subtotal_price,
      item_status: "PENDING",
    }));

    const { error: itemsError } = await supabase
      .from("transaction_items")
      .insert(itemsToInsert);

    if (itemsError) throw itemsError;

    // 3. Prepare Digital Receipt
    const receipt: ReceiptData = {
      ticketNumber,
      customerName: custName,
      orderType,
      cashierName: currentUser?.full_name || "Kasir",
      paymentMethod: details.paymentMethod,
      cashReceived: details.cashReceived,
      changeGiven: details.changeGiven,
      subtotal,
      taxAmount,
      grandTotal,
      createdAt: new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date()),
      items: cart.map((item) => ({
        productName: item.product.product_name,
        size: item.size,
        sugarLevel: item.sugar_level,
        iceLevel: item.ice_level,
        specialNotes: item.special_notes,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        subtotalPrice: item.subtotal_price,
      })),
    };

    // Close checkout, reset cart, perbarui nomor antrean ke nomor berikutnya
    setIsCheckoutOpen(false);
    setCart([]);
    setCustomerName("");
    const nextTicket = await fetchNextQueueNumber();
    setOrderNumber(nextTicket);
    setActiveReceipt(receipt);
  };

  return (
    <div className="flex h-screen bg-jenaka-bg text-jenaka-charcoal font-sans overflow-hidden">
      {/* =================================================================== */}
      {/* 1. LEFT MAIN AREA: CATALOG & ORDERING                               */}
      {/* =================================================================== */}
      <div className="flex-1 flex flex-col h-full overflow-hidden border-r border-jenaka-border">
        {/* Top Header */}
        <header className="bg-jenaka-surface border-b border-jenaka-border px-6 py-3.5 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white border border-jenaka-border rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-2xs">
              <img
                src="/images/brand/logo-jenaka.png"
                alt="Jenaka Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-jenaka-navy leading-none">
                Jenaka Coffee
              </h1>
              <p className="text-[11px] text-jenaka-orange font-semibold tracking-wider uppercase mt-0.5">
                Point of Sale System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            {/* Cashier Badge */}
            <div className="px-3 py-1.5 bg-white border border-jenaka-border rounded-lg font-medium text-jenaka-charcoal shadow-2xs">
              Kasir: <span className="font-bold text-jenaka-navy">{currentUser?.full_name || "Alex"}</span>
            </div>

            {/* Order History Button */}
            <button
              onClick={() => setIsOrderHistoryOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-jenaka-border hover:border-jenaka-navy/40 hover:text-jenaka-navy rounded-lg font-semibold text-jenaka-charcoal transition-all shadow-2xs"
            >
              <History className="w-3.5 h-3.5 text-jenaka-orange" />
              <span>Order History</span>
            </button>

            {/* Live Time */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-white border border-jenaka-border rounded-lg font-medium text-jenaka-muted shadow-2xs">
              <Clock className="w-3.5 h-3.5 text-jenaka-muted" />
              <span>{currentTimeStr || "Loading waktu..."}</span>
            </div>

            {/* Shortcuts for Admin */}
            {currentUser?.role === "ADMIN" && (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/admin"
                  className="px-2.5 py-1.5 bg-white border border-jenaka-border hover:border-jenaka-navy hover:text-jenaka-navy rounded-lg text-jenaka-charcoal font-semibold shadow-2xs transition-colors"
                >
                  Admin
                </Link>
                <Link
                  href="/kds"
                  className="px-2.5 py-1.5 bg-white border border-jenaka-border hover:border-jenaka-navy hover:text-jenaka-navy rounded-lg text-jenaka-charcoal font-semibold shadow-2xs transition-colors"
                >
                  KDS
                </Link>
              </div>
            )}

            <button
              onClick={async () => {
                await supabase.auth.signOut();
                router.push("/login");
              }}
              title="Keluar"
              className="p-1.5 hover:bg-red-50 hover:text-red-700 rounded-lg text-jenaka-muted transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Sub-header Filter & Search Bar */}
        <div className="bg-jenaka-bg border-b border-jenaka-border p-4 flex flex-col sm:flex-row items-center gap-3 shrink-0">
          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-jenaka-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu minuman & makanan..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-jenaka-border rounded-xl text-xs text-jenaka-charcoal placeholder-jenaka-muted/50 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/20 focus:border-jenaka-navy shadow-2xs transition-all"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto w-full pb-1 sm:pb-0">
            <button
              onClick={() => setSelectedCategory("ALL")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                selectedCategory === "ALL"
                  ? "bg-jenaka-navy text-white shadow-xs"
                  : "bg-white border border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40 shadow-2xs"
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.category_id}
                onClick={() => setSelectedCategory(cat.category_id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  selectedCategory === cat.category_id
                    ? "bg-jenaka-navy text-white shadow-xs"
                    : "bg-white border border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40 shadow-2xs"
                }`}
              >
                {cat.category_name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Cards Catalog Grid */}
        <div className="flex-1 p-6 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64 text-jenaka-muted text-sm font-medium">
              Memuat menu Jenaka Coffee...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-jenaka-muted text-center">
              <Coffee className="w-12 h-12 text-jenaka-border mb-2" />
              <p className="text-sm font-bold text-jenaka-navy">Tidak ada produk ditemukan.</p>
              <p className="text-xs text-jenaka-muted mt-0.5">
                Coba sesuaikan kata kunci pencarian atau kategori.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => {
                const imgUrl = getProductImageUrl(product);
                return (
                  <div
                    key={product.product_id}
                    onClick={() => setCustomizingProduct(product)}
                    className="bg-jenaka-surface border border-jenaka-border rounded-2xl overflow-hidden hover:border-jenaka-orange/60 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group shadow-2xs"
                  >
                    {/* Thumbnail Image / Placeholder */}
                    <div className="h-36 bg-[#F5ECE1] border-b border-jenaka-border relative overflow-hidden flex items-center justify-center">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={product.product_name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-14 h-14 bg-white/80 border border-jenaka-border rounded-xl flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                          <Coffee className="w-8 h-8 text-jenaka-orange" />
                        </div>
                      )}
                    </div>

                    {/* Product Details */}
                    <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-sm text-jenaka-charcoal group-hover:text-jenaka-navy transition-colors leading-tight">
                          {product.product_name}
                        </h3>
                        <p className="text-[11px] text-jenaka-muted line-clamp-2 mt-1 leading-snug">
                          {product.description || "Menu pilihan Jenaka Coffee House of Taste"}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-jenaka-border/60 flex items-center justify-between">
                        <span className="font-extrabold text-xs text-jenaka-navy">
                          {isFoodOrSnack(product)
                            ? formatRupiah(product.price_regular)
                            : product.is_regular_only
                            ? `Regular: ${formatRupiah(product.price_regular)}`
                            : `R: ${formatRupiah(product.price_regular)} | L: ${formatRupiah(product.price_large)}`}
                        </span>
                        <span className="text-[10px] font-bold text-jenaka-orange group-hover:underline">
                          + Tambah
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* 2. RIGHT SIDEBAR: CURRENT ORDER (CART)                             */}
      {/* =================================================================== */}
      <aside className="w-80 lg:w-96 bg-jenaka-surface flex flex-col justify-between h-full shrink-0 shadow-lg border-l border-jenaka-border">
        {/* Cart Header */}
        <div className="p-4 border-b border-jenaka-border">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base text-jenaka-navy">Current Order</h2>
            <span className="text-xs font-bold text-jenaka-orange bg-jenaka-orange-50 px-2.5 py-0.5 rounded-full border border-jenaka-orange/30 font-mono">
              Order {orderNumber}
            </span>
          </div>

          {/* Customer Name Input */}
          <div className="mt-3 space-y-1">
            <label className="block text-[10px] font-bold text-jenaka-muted uppercase tracking-wider">
              Nama Pelanggan
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Masukkan nama pelanggan..."
              className="w-full px-3 py-2 bg-white border border-jenaka-border rounded-lg text-xs font-medium text-jenaka-charcoal placeholder-jenaka-muted/50 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/20 focus:border-jenaka-navy transition-all shadow-2xs"
            />
          </div>

          {/* Order Type Tabs */}
          <div className="mt-3 space-y-1">
            <label className="block text-[10px] font-bold text-jenaka-muted uppercase tracking-wider">
              Tipe Pesanan
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrderType("DINE_IN")}
                className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                  orderType === "DINE_IN"
                    ? "bg-jenaka-navy text-white border-jenaka-navy shadow-xs"
                    : "bg-white border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40"
                }`}
              >
                Dine-in
              </button>
              <button
                type="button"
                onClick={() => setOrderType("TAKEAWAY")}
                className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                  orderType === "TAKEAWAY"
                    ? "bg-jenaka-navy text-white border-jenaka-navy shadow-xs"
                    : "bg-white border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40"
                }`}
              >
                Takeaway
              </button>
            </div>
          </div>
        </div>

        {/* Cart Itemized List */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3">
          <p className="text-[10px] font-bold text-jenaka-muted uppercase tracking-wider">
            Daftar Pesanan ({cart.reduce((sum, item) => sum + item.quantity, 0)})
          </p>

          {cart.length === 0 ? (
            <div className="h-48 border border-dashed border-jenaka-border rounded-2xl flex flex-col items-center justify-center p-4 text-center bg-white/50">
              <ShoppingBag className="w-8 h-8 text-jenaka-border mb-1.5" />
              <p className="text-xs font-bold text-jenaka-navy">+ Klik produk untuk menambahkan</p>
              <p className="text-[10px] text-jenaka-muted mt-0.5">Keranjang pesanan masih kosong</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cart.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-3 bg-white border border-jenaka-border rounded-xl space-y-1.5 shadow-2xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-xs text-jenaka-navy leading-tight">
                        {item.product.product_name}
                      </h4>
                      {isFoodOrSnack(item.product) ? (
                        <p className="text-[10px] text-jenaka-muted">
                          Porsi: <span className="font-bold text-jenaka-charcoal">Standar</span>
                        </p>
                      ) : (
                        <p className="text-[10px] text-jenaka-muted">
                          Size: <span className="font-bold text-jenaka-charcoal">{item.size === "LARGE" ? "L" : "R"}</span> · Gula: {item.sugar_level} · Es: {item.ice_level}
                        </p>
                      )}
                      {item.special_notes && (
                        <p className="text-[10px] text-jenaka-orange italic">
                          "{item.special_notes}"
                        </p>
                      )}
                    </div>

                    <span className="font-bold text-xs text-jenaka-navy">
                      {formatRupiah(item.subtotal_price)}
                    </span>
                  </div>

                  {/* Quantity Control & Remove */}
                  <div className="flex items-center justify-between pt-1 border-t border-jenaka-border/60">
                    <span className="text-[10px] text-jenaka-muted">
                      @ {formatRupiah(item.unit_price)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center border border-jenaka-border rounded-md bg-jenaka-bg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(idx, -1)}
                          className="px-2 py-0.5 hover:bg-jenaka-surface text-jenaka-charcoal transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 font-bold text-xs text-jenaka-navy min-w-[20px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(idx, 1)}
                          className="px-2 py-0.5 hover:bg-jenaka-surface text-jenaka-charcoal transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(idx, -item.quantity)}
                        className="p-1 hover:bg-red-50 text-jenaka-muted hover:text-jenaka-red rounded transition-colors"
                        title="Hapus Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Calculations & Checkout Buttons Footer */}
        <div className="p-4 bg-jenaka-bg border-t border-jenaka-border space-y-3">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-jenaka-muted">
              <span>Subtotal:</span>
              <span className="font-semibold text-jenaka-charcoal">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between text-jenaka-muted">
              <span>Pajak PB1 (10%):</span>
              <span className="font-semibold text-jenaka-charcoal">{formatRupiah(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-jenaka-navy font-extrabold text-base pt-1.5 border-t border-jenaka-border">
              <span>Total Tagihan:</span>
              <span className="text-jenaka-orange">{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleClearOrder}
              disabled={cart.length === 0}
              className="py-2.5 px-3 bg-white border border-jenaka-border hover:border-red-300 hover:text-red-700 hover:bg-red-50 text-jenaka-muted font-bold text-xs rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
            >
              Clear Order
            </button>

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              disabled={cart.length === 0}
              className="py-2.5 px-3 bg-jenaka-orange hover:bg-jenaka-orange-hover active:scale-[0.99] text-white font-extrabold text-xs rounded-xl transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Process Payment
            </button>
          </div>
        </div>
      </aside>

      {/* =================================================================== */}
      {/* 3. MODALS                                                           */}
      {/* =================================================================== */}
      {/* Customize Order Modal */}
      {customizingProduct && (
        <CustomizeOrderModal
          product={customizingProduct}
          onClose={() => setCustomizingProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Payment Checkout Modal */}
      {isCheckoutOpen && (
        <PaymentCheckoutModal
          orderNumber={orderNumber}
          customerName={customerName}
          orderType={orderType}
          grandTotal={grandTotal}
          onClose={() => setIsCheckoutOpen(false)}
          onConfirmPayment={handleConfirmPayment}
        />
      )}

      {/* Order History Modal */}
      {isOrderHistoryOpen && (
        <OrderHistoryModal
          isOpen={isOrderHistoryOpen}
          onClose={() => setIsOrderHistoryOpen(false)}
          onViewReceipt={(receipt) => {
            setIsOrderHistoryOpen(false);
            setActiveReceipt(receipt);
          }}
        />
      )}

      {/* Digital Receipt Modal */}
      {activeReceipt && (
        <DigitalReceiptModal
          receipt={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
