"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Coffee,
  Store,
  MonitorCheck,
  ShieldCheck,
  Plus,
  Edit2,
  ToggleLeft,
  ToggleRight,
  LogOut,
  TrendingUp,
  ShoppingBag,
  Award,
  Check,
  X,
  AlertCircle,
  Clock,
  ExternalLink,
  History,
  Printer,
  Search,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Product, Category, UserProfile, UserRole } from "@/types";
import { formatRupiah } from "@/lib/utils/calculations";
import { getProductImageUrl } from "@/lib/utils/productImages";
import DigitalReceiptModal, { ReceiptData } from "@/components/pos/DigitalReceiptModal";

export default function AdminDashboardPage() {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();

  // Data states
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [staffList, setStaffList] = useState<UserProfile[]>([]);
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [historyFilter, setHistoryFilter] = useState<"TODAY" | "WEEK" | "ALL">("TODAY");
  const [historySearch, setHistorySearch] = useState<string>("");
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // KPIs
  const [kpiData, setKpiData] = useState({
    totalRevenue: 0,
    settledCount: 0,
    totalOrders: 0,
    dineInOrders: 0,
    takeawayOrders: 0,
    topProductName: "Belum ada pesanan",
    topProductCount: 0,
  });

  // Active section for sidebar highlight
  const [activeTab, setActiveTab] = useState<"analytics" | "products" | "users" | "orders">("products");

  // Live formatted time
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    product_name: "",
    category_id: "",
    description: "",
    price_regular: 18000,
    price_large: 22000,
    is_regular_only: false,
    is_available: true,
  });

  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "CASHIER" as UserRole,
  });

  const [editingRoleUser, setEditingRoleUser] = useState<UserProfile | null>(null);
  const [newSelectedRole, setNewSelectedRole] = useState<UserRole>("CASHIER");

  // Format today's date for header & KPIs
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

  // Fetch initial data
  const fetchData = async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      // 1. Get authenticated user
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        router.push("/login");
        return;
      }

      // 2. Get current user profile
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authData.user.id)
        .single();

      if (userProfile) {
        setCurrentUser(userProfile);
      }

      // 3. Fetch Categories
      const { data: catData, error: catError } = await supabase
        .from("categories")
        .select("*")
        .order("category_name", { ascending: true });

      if (catError) throw catError;
      setCategories(catData || []);

      // 4. Fetch Products
      const { data: prodData, error: prodError } = await supabase
        .from("products")
        .select("*, category:categories(*)")
        .order("product_name", { ascending: true });

      if (prodError) throw prodError;
      setProducts(prodData || []);

      // 5. Fetch Staff List
      const { data: profilesData, error: profError } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: true });

      if (profError) throw profError;
      setStaffList(profilesData || []);

      // 6. Fetch Today's Transactions for KPIs
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const { data: txData } = await supabase
        .from("transactions")
        .select("*, items:transaction_items(*, product:products(product_name))")
        .eq("transaction_status", "PAID")
        .gte("created_at", todayStart.toISOString());

      if (txData && txData.length > 0) {
        let rev = 0;
        let dineIn = 0;
        let takeaway = 0;
        const productCounts: Record<string, number> = {};

        txData.forEach((tx) => {
          rev += Number(tx.grand_total) || 0;
          if (tx.order_type === "DINE_IN") dineIn++;
          if (tx.order_type === "TAKEAWAY") takeaway++;

          if (tx.items) {
            tx.items.forEach((item: any) => {
              const name = item.product?.product_name || "Produk";
              productCounts[name] = (productCounts[name] || 0) + (item.quantity || 1);
            });
          }
        });

        let topName = "Belum ada pesanan";
        let topCount = 0;
        Object.entries(productCounts).forEach(([name, count]) => {
          if (count > topCount) {
            topName = name;
            topCount = count;
          }
        });

        setKpiData({
          totalRevenue: rev,
          settledCount: txData.length,
          totalOrders: txData.length,
          dineInOrders: dineIn,
          takeawayOrders: takeaway,
          topProductName: topName,
          topProductCount: topCount,
        });
      }

      // 7. Fetch Order History
      await fetchOrderHistory();
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal memuat data dari Supabase.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch Order History for Admin Table
  const fetchOrderHistory = async () => {
    try {
      let query = supabase
        .from("transactions")
        .select(`
          *,
          cashier:profiles(full_name),
          items:transaction_items(
            *,
            product:products(product_name)
          )
        `)
        .order("created_at", { ascending: false });

      if (historyFilter === "TODAY") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        query = query.gte("created_at", today.toISOString());
      } else if (historyFilter === "WEEK") {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        weekAgo.setHours(0, 0, 0, 0);
        query = query.gte("created_at", weekAgo.toISOString());
      }

      const { data, error } = await query;
      if (!error && data) {
        setOrderHistory(data);
      }
    } catch (err) {
      console.error("Gagal mengambil riwayat transaksi:", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchOrderHistory();
  }, [historyFilter]);

  // Handle Logout
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  // Toggle Product Availability
  const handleToggleProduct = async (product: Product) => {
    try {
      const updatedStatus = !product.is_available;
      const { error } = await supabase
        .from("products")
        .update({ is_available: updatedStatus })
        .eq("product_id", product.product_id);

      if (error) throw error;

      setProducts((prev) =>
        prev.map((p) =>
          p.product_id === product.product_id ? { ...p, is_available: updatedStatus } : p
        )
      );
      setSuccessMsg(`Status "${product.product_name}" diubah menjadi ${updatedStatus ? "Active" : "Off"}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal mengubah status produk.");
    }
  };

  // Open Add Product Modal
  const openAddProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      product_name: "",
      category_id: categories[0]?.category_id || "",
      description: "",
      price_regular: 18000,
      price_large: 22000,
      is_regular_only: false,
      is_available: true,
    });
    setIsProductModalOpen(true);
  };

  // Open Edit Product Modal
  const openEditProductModal = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      product_name: product.product_name,
      category_id: product.category_id,
      description: product.description || "",
      price_regular: product.price_regular,
      price_large: product.price_large,
      is_regular_only: product.is_regular_only,
      is_available: product.is_available,
    });
    setIsProductModalOpen(true);
  };

  // Save Product (Insert or Update)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      if (editingProduct) {
        // Update
        const { error } = await supabase
          .from("products")
          .update({
            product_name: productForm.product_name.trim(),
            category_id: productForm.category_id,
            description: productForm.description.trim(),
            price_regular: Number(productForm.price_regular),
            price_large: productForm.is_regular_only
              ? Number(productForm.price_regular)
              : Number(productForm.price_large),
            is_regular_only: productForm.is_regular_only,
            is_available: productForm.is_available,
          })
          .eq("product_id", editingProduct.product_id);

        if (error) throw error;
        setSuccessMsg(`Produk "${productForm.product_name}" berhasil diperbarui.`);
      } else {
        // Insert
        const { error } = await supabase.from("products").insert({
          product_name: productForm.product_name.trim(),
          category_id: productForm.category_id,
          description: productForm.description.trim(),
          price_regular: Number(productForm.price_regular),
          price_large: productForm.is_regular_only
            ? Number(productForm.price_regular)
            : Number(productForm.price_large),
          is_regular_only: productForm.is_regular_only,
          is_available: productForm.is_available,
        });

        if (error) throw error;
        setSuccessMsg(`Produk "${productForm.product_name}" berhasil ditambahkan.`);
      }

      setIsProductModalOpen(false);
      fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal menyimpan produk.");
    }
  };

  // Toggle Staff Active / Inactive
  const handleToggleStaffActive = async (staff: UserProfile) => {
    if (staff.id === currentUser?.id) {
      alert("Anda tidak dapat menonaktifkan akun Anda sendiri!");
      return;
    }

    try {
      const newActive = !staff.is_active;
      const { error } = await supabase
        .from("profiles")
        .update({ is_active: newActive })
        .eq("id", staff.id);

      if (error) throw error;

      setStaffList((prev) =>
        prev.map((s) => (s.id === staff.id ? { ...s, is_active: newActive } : s))
      );
      setSuccessMsg(`Akun "${staff.full_name}" kini ${newActive ? "Aktif" : "Non-aktif"}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal mengubah status akun.");
    }
  };

  // Handle Save Staff Role
  const handleSaveStaffRole = async () => {
    if (!editingRoleUser) return;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ role: newSelectedRole })
        .eq("id", editingRoleUser.id);

      if (error) throw error;

      setStaffList((prev) =>
        prev.map((s) => (s.id === editingRoleUser.id ? { ...s, role: newSelectedRole } : s))
      );
      setSuccessMsg(`Peran "${editingRoleUser.full_name}" diubah menjadi ${newSelectedRole}.`);
      setEditingRoleUser(null);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal memperbarui peran staf.");
    }
  };

  // Handle Create Staff User
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(staffForm),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Gagal membuat staf baru.");

      setSuccessMsg(`Staf "${staffForm.full_name}" (${staffForm.role}) berhasil ditambahkan.`);
      setIsStaffModalOpen(false);
      setStaffForm({ full_name: "", email: "", password: "", role: "CASHIER" });
      fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FAF6F0] text-stone-900 font-sans">
      {/* 1. SIDEBAR KIRI */}
      <aside className="w-64 bg-[#EFEAE2] border-r border-stone-300 flex flex-col justify-between shrink-0">
        <div>
          {/* Brand Header */}
          <div className="p-4 border-b border-stone-300 flex items-center gap-3 bg-white/40">
            <div className="w-10 h-10 bg-[#EFE9E0] border border-stone-800 rounded-lg flex items-center justify-center overflow-hidden p-1 shadow-xs shrink-0">
              <img
                src="/images/brand/logo-jenaka.png"
                alt="Jenaka Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-xs font-black uppercase tracking-wider text-stone-900 leading-tight">
                Jenaka Coffee
              </h1>
              <p className="text-[10px] text-stone-500 font-semibold">House of Taste</p>
            </div>
          </div>

          {/* Admin Profile Header */}
          <div className="p-5 border-b border-stone-300 flex items-center gap-3">
            <div className="w-12 h-12 bg-stone-800 text-amber-50 rounded-lg flex items-center justify-center font-bold text-sm tracking-wider">
              {currentUser?.full_name ? currentUser.full_name.substring(0, 2).toUpperCase() : "AVT"}
            </div>
            <div>
              <h2 className="font-bold text-stone-900 text-sm leading-tight">
                {currentUser?.full_name || "Admin Jenaka"}
              </h2>
              <span className="inline-block mt-1 px-2 py-0.5 bg-stone-800 text-white text-[10px] font-extrabold tracking-wider rounded">
                ADMIN
              </span>
            </div>
          </div>

          {/* System Status Indicators */}
          <div className="p-4 border-b border-stone-300">
            <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-2">
              System Status
            </p>
            <div className="space-y-1.5 text-xs text-stone-700">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Database: Connected</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Supabase Auth: Active</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Digital Receipt: Ready</span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="p-4 border-b border-stone-300 space-y-1">
            <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-2">
              Navigation
            </p>
            <button
              onClick={() => {
                setActiveTab("analytics");
                document.getElementById("daily-kpis")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === "analytics"
                  ? "bg-stone-800 text-white"
                  : "text-stone-700 hover:bg-stone-200"
              }`}
            >
              Analytics (KPI Harian)
            </button>
            <button
              onClick={() => {
                setActiveTab("products");
                document.getElementById("product-catalog")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === "products"
                  ? "bg-stone-800 text-white"
                  : "text-stone-700 hover:bg-stone-200"
              }`}
            >
              Product Catalog
            </button>
            <button
              onClick={() => {
                setActiveTab("users");
                document.getElementById("user-management")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === "users"
                  ? "bg-stone-800 text-white"
                  : "text-stone-700 hover:bg-stone-200"
              }`}
            >
              User Management
            </button>
            <button
              onClick={() => {
                setActiveTab("orders");
                document.getElementById("order-history")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === "orders"
                  ? "bg-stone-800 text-white"
                  : "text-stone-700 hover:bg-stone-200"
              }`}
            >
              Order History
            </button>
          </div>

          {/* Shortcuts (Disetujui OD-03) */}
          <div className="p-4 space-y-2">
            <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-2">
              Shortcuts
            </p>
            <Link
              href="/pos"
              className="flex items-center justify-between p-2.5 bg-white border border-stone-300 rounded-lg text-xs font-bold text-stone-800 hover:border-stone-800 hover:shadow-xs transition-all"
            >
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-stone-700" />
                <span>Open POS</span>
              </div>
              <span className="text-[10px] text-stone-500 font-normal">/pos</span>
            </Link>
            <Link
              href="/kds"
              className="flex items-center justify-between p-2.5 bg-white border border-stone-300 rounded-lg text-xs font-bold text-stone-800 hover:border-stone-800 hover:shadow-xs transition-all"
            >
              <div className="flex items-center gap-2">
                <MonitorCheck className="w-4 h-4 text-stone-700" />
                <span>Open KDS</span>
              </div>
              <span className="text-[10px] text-stone-500 font-normal">/kds</span>
            </Link>
          </div>
        </div>

        {/* Logout Button */}
        <div className="p-4 border-t border-stone-300">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 p-2.5 bg-white border border-stone-300 hover:bg-red-50 hover:border-red-300 hover:text-red-700 rounded-lg text-xs font-bold text-stone-700 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="bg-white border-b border-stone-300 px-8 py-4 flex items-center justify-between sticky top-0 z-10 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#EFE9E0] border border-stone-800 rounded-lg flex items-center justify-center overflow-hidden p-1 shadow-xs">
              <img
                src="/images/brand/logo-jenaka.png"
                alt="Jenaka Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-lg font-extrabold uppercase tracking-wide text-stone-900 leading-none">
                Jenaka Coffee House of Taste
              </h1>
              <p className="text-xs text-stone-500 font-medium mt-1">Admin Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#FAF6F0] border border-stone-300 rounded-md text-xs font-semibold text-stone-700">
              <Clock className="w-3.5 h-3.5 text-stone-500" />
              <span>{currentTimeStr || "Loading waktu..."}</span>
            </div>
            <span className="px-2.5 py-1 bg-stone-900 text-white text-xs font-bold rounded">
              ADMIN
            </span>
          </div>
        </header>

        {/* Body Container */}
        <main className="p-8 space-y-10 max-w-7xl mx-auto w-full">
          {/* Notifications */}
          {errorMsg && (
            <div className="p-4 bg-red-50 border border-red-300 rounded-xl flex items-center gap-3 text-sm text-red-800">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center gap-3 text-sm text-emerald-800">
              <Check className="w-5 h-5 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* SECTION 1: DAILY KPIS */}
          <section id="daily-kpis" className="space-y-4">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-extrabold text-stone-800 tracking-wide">
                Daily KPIs — {currentTimeStr ? currentTimeStr.split(",")[1]?.trim() || "Hari Ini" : "Hari Ini"}
              </h2>
              <div className="flex-1 border-t-2 border-dashed border-stone-300"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1: Total Revenue */}
              <div className="bg-[#EFEAE2] border-2 border-stone-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
                <div className="w-14 h-14 bg-white border border-stone-400 rounded-xl flex items-center justify-center shrink-0">
                  <TrendingUp className="w-7 h-7 text-stone-800" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-stone-600 uppercase tracking-wider">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-black text-stone-900 mt-0.5">
                    {formatRupiah(kpiData.totalRevenue)}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    {kpiData.settledCount} settled transactions
                  </p>
                </div>
              </div>

              {/* Card 2: Total Orders */}
              <div className="bg-[#EFEAE2] border-2 border-stone-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
                <div className="w-14 h-14 bg-white border border-stone-400 rounded-xl flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-7 h-7 text-stone-800" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-stone-600 uppercase tracking-wider">
                    Total Orders
                  </p>
                  <p className="text-2xl font-black text-stone-900 mt-0.5">
                    {kpiData.totalOrders}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Dine-in: {kpiData.dineInOrders} · Takeaway: {kpiData.takeawayOrders}
                  </p>
                </div>
              </div>

              {/* Card 3: Top Product */}
              <div className="bg-[#EFEAE2] border-2 border-stone-800 rounded-2xl p-5 shadow-xs flex items-center gap-4">
                <div className="w-14 h-14 bg-white border border-stone-400 rounded-xl flex items-center justify-center shrink-0">
                  <Award className="w-7 h-7 text-stone-800" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-stone-600 uppercase tracking-wider">
                    Top Product
                  </p>
                  <p className="text-xl font-black text-stone-900 mt-0.5 truncate max-w-[200px]">
                    {kpiData.topProductName}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    {kpiData.topProductCount} orders today
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 2: PRODUCT CATALOG */}
          <section id="product-catalog" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 flex-1 mr-4">
                <h2 className="text-base font-extrabold text-stone-800 tracking-wide whitespace-nowrap">
                  Product Catalog
                </h2>
                <div className="w-full border-t-2 border-dashed border-stone-300"></div>
              </div>

              <button
                onClick={openAddProductModal}
                className="px-4 py-2 bg-[#2B2B2B] hover:bg-black text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add New Product</span>
              </button>
            </div>

            {/* Table */}
            <div className="bg-white border-2 border-stone-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#EFEAE2] border-b-2 border-stone-800 text-stone-700 font-extrabold tracking-wider uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Product Name</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Price R</th>
                      <th className="py-3.5 px-4">Price L</th>
                      <th className="py-3.5 px-4 text-center">Reg. Only</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-stone-500">
                          Memuat data produk dari Supabase...
                        </td>
                      </tr>
                    ) : products.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-stone-500">
                          Belum ada produk di database. Klik tombol "+ Add New Product" untuk menambahkan.
                        </td>
                      </tr>
                    ) : (
                      products.map((prod) => (
                        <tr key={prod.product_id} className="hover:bg-stone-50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-stone-900">
                            <div className="flex items-center gap-3">
                              {getProductImageUrl(prod) ? (
                                <img
                                  src={getProductImageUrl(prod)!}
                                  alt={prod.product_name}
                                  className="w-10 h-10 rounded-lg object-cover border border-stone-300 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-[#EFEAE2] border border-stone-300 flex items-center justify-center shrink-0">
                                  <Coffee className="w-5 h-5 text-stone-700" />
                                </div>
                              )}
                              <div>
                                <div>{prod.product_name}</div>
                                {prod.description && (
                                  <div className="text-[10px] text-stone-500 font-normal truncate max-w-xs">
                                    {prod.description}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 bg-stone-100 border border-stone-300 rounded-md font-medium text-stone-700 text-[11px]">
                              {prod.category?.category_name || "Uncategorized"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-stone-800">
                            {formatRupiah(prod.price_regular)}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-stone-800">
                            {prod.is_regular_only ? (
                              <span className="text-stone-400">—</span>
                            ) : (
                              formatRupiah(prod.price_large)
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {prod.is_regular_only ? (
                              <div className="w-5 h-5 mx-auto bg-stone-800 text-white rounded flex items-center justify-center">
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            ) : (
                              <div className="w-5 h-5 mx-auto border border-stone-300 rounded"></div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                                prod.is_available
                                  ? "bg-stone-800 text-white"
                                  : "bg-stone-200 text-stone-500 border border-stone-300"
                              }`}
                            >
                              {prod.is_available ? "Active" : "Off"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => openEditProductModal(prod)}
                                className="px-3 py-1 bg-white border border-stone-400 hover:border-stone-800 rounded font-semibold text-stone-800 transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleToggleProduct(prod)}
                                className="px-3 py-1 bg-white border border-dashed border-stone-400 hover:border-stone-800 rounded font-semibold text-stone-700 transition-colors"
                              >
                                Toggle
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* SECTION 4: ORDER HISTORY (RIWAYAT TRANSAKSI) */}
          <section id="order-history" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 mr-4">
                <h2 className="text-base font-extrabold text-stone-800 tracking-wide whitespace-nowrap">
                  Order History (Riwayat Transaksi)
                </h2>
                <div className="w-full border-t-2 border-dashed border-stone-300"></div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 bg-[#EFEAE2] p-1 border border-stone-300 rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setHistoryFilter("TODAY")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    historyFilter === "TODAY"
                      ? "bg-stone-900 text-white shadow-2xs"
                      : "text-stone-700 hover:text-stone-900"
                  }`}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter("WEEK")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    historyFilter === "WEEK"
                      ? "bg-stone-900 text-white shadow-2xs"
                      : "text-stone-700 hover:text-stone-900"
                  }`}
                >
                  7 Hari Terakhir
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter("ALL")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    historyFilter === "ALL"
                      ? "bg-stone-900 text-white shadow-2xs"
                      : "text-stone-700 hover:text-stone-900"
                  }`}
                >
                  Semua
                </button>
              </div>
            </div>

            {/* Search Bar for History */}
            <div className="flex items-center justify-between gap-4">
              <div className="relative w-full max-w-sm">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Cari berdasarkan nomor tiket atau nama pelanggan..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-semibold text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-800"
                />
              </div>

              <span className="text-xs font-bold text-stone-500 whitespace-nowrap">
                {
                  orderHistory.filter((tx) => {
                    const q = historySearch.toLowerCase().trim();
                    if (!q) return true;
                    return (
                      tx.ticket_number?.toLowerCase().includes(q) ||
                      tx.customer_name?.toLowerCase().includes(q)
                    );
                  }).length
                }{" "}
                transaksi ditemukan
              </span>
            </div>

            {/* Table */}
            <div className="bg-white border-2 border-stone-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#EFEAE2] border-b-2 border-stone-800 text-stone-700 font-extrabold tracking-wider uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Waktu</th>
                      <th className="py-3.5 px-4">No. Tiket</th>
                      <th className="py-3.5 px-4">Pelanggan</th>
                      <th className="py-3.5 px-4">Tipe</th>
                      <th className="py-3.5 px-4">Kasir</th>
                      <th className="py-3.5 px-4">Metode</th>
                      <th className="py-3.5 px-4">Total</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {orderHistory.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-stone-500">
                          Tidak ada riwayat transaksi pada periode yang dipilih.
                        </td>
                      </tr>
                    ) : (
                      orderHistory
                        .filter((tx) => {
                          const q = historySearch.toLowerCase().trim();
                          if (!q) return true;
                          return (
                            tx.ticket_number?.toLowerCase().includes(q) ||
                            tx.customer_name?.toLowerCase().includes(q)
                          );
                        })
                        .map((tx) => (
                          <tr key={tx.transaction_id} className="hover:bg-stone-50 transition-colors">
                            <td className="py-3.5 px-4 font-mono text-stone-500 text-[11px] whitespace-nowrap">
                              {new Intl.DateTimeFormat("id-ID", {
                                timeZone: "Asia/Jakarta",
                                dateStyle: "short",
                                timeStyle: "short",
                              }).format(new Date(tx.created_at))}
                            </td>
                            <td className="py-3.5 px-4 font-black text-stone-900 whitespace-nowrap">
                              {tx.ticket_number}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-stone-800">
                              {tx.customer_name}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                                  tx.order_type === "DINE_IN"
                                    ? "bg-stone-800 text-white"
                                    : "bg-white border border-stone-400 text-stone-800"
                                }`}
                              >
                                {tx.order_type === "DINE_IN" ? "Dine-in" : "Takeaway"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-stone-600 font-medium">
                              {tx.cashier?.full_name || "Kasir"}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2 py-0.5 bg-amber-50 border border-amber-300 rounded text-[10px] font-bold text-amber-900">
                                {tx.payment_method === "CASH" ? "Cash" : "QRIS"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-stone-900 whitespace-nowrap">
                              {formatRupiah(tx.grand_total)}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  tx.transaction_status === "PAID"
                                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                    : "bg-red-100 text-red-800 border border-red-300"
                                }`}
                              >
                                {tx.transaction_status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => {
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
                                  setActiveReceipt(formattedReceipt);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6F0] hover:bg-stone-200 border border-stone-400 hover:border-stone-800 rounded font-bold text-stone-800 transition-colors shadow-2xs"
                              >
                                <Printer className="w-3.5 h-3.5 text-stone-700" />
                                <span>Lihat Struk</span>
                              </button>
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
          <section id="user-management" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 flex-1 mr-4">
                <h2 className="text-base font-extrabold text-stone-800 tracking-wide whitespace-nowrap">
                  User & Role Management
                </h2>
                <div className="w-full border-t-2 border-dashed border-stone-300"></div>
              </div>

              <button
                onClick={() => setIsStaffModalOpen(true)}
                className="px-4 py-2 bg-[#2B2B2B] hover:bg-black text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add New Staff</span>
              </button>
            </div>

            {/* Table */}
            <div className="bg-white border-2 border-stone-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#EFEAE2] border-b-2 border-stone-800 text-stone-700 font-extrabold tracking-wider uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Full Name</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4 text-center">Role</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {loading ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-stone-500">
                          Memuat data staf dari Supabase...
                        </td>
                      </tr>
                    ) : staffList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-stone-500">
                          Belum ada data staf terdaftar.
                        </td>
                      </tr>
                    ) : (
                      staffList.map((staff) => (
                        <tr key={staff.id} className="hover:bg-stone-50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-stone-900">
                            {staff.full_name}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-stone-600 text-[11px]">
                            {staff.email}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="px-2.5 py-1 bg-white border border-stone-800 rounded font-bold text-stone-800 text-[11px]">
                              {staff.role}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                                staff.is_active
                                  ? "bg-stone-800 text-white"
                                  : "bg-stone-200 text-stone-500 border border-stone-300"
                              }`}
                            >
                              {staff.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setEditingRoleUser(staff);
                                  setNewSelectedRole(staff.role);
                                }}
                                className="px-3 py-1 bg-white border border-stone-400 hover:border-stone-800 rounded font-semibold text-stone-800 transition-colors"
                              >
                                Edit Role
                              </button>
                              <button
                                onClick={() => handleToggleStaffActive(staff)}
                                className="px-3 py-1 bg-white border border-dashed border-stone-400 hover:border-stone-800 rounded font-semibold text-stone-700 transition-colors"
                              >
                                {staff.is_active ? "Disable" : "Activate"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* =================================================================== */}
      {/* MODAL 1: ADD / EDIT PRODUCT                                         */}
      {/* =================================================================== */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF6F0] border-2 border-stone-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="bg-[#EFEAE2] border-b-2 border-stone-800 p-4 flex items-center justify-between">
              <h3 className="font-extrabold text-stone-900 text-base">
                {editingProduct ? "Edit Product" : "+ Add New Product — Modal Preview"}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1 hover:bg-stone-200 rounded"
              >
                <X className="w-5 h-5 text-stone-700" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.product_name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, product_name: e.target.value })
                    }
                    placeholder="Contoh: Caramel Latte"
                    className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                    Category
                  </label>
                  <select
                    required
                    value={productForm.category_id}
                    onChange={(e) =>
                      setProductForm({ ...productForm, category_id: e.target.value })
                    }
                    className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                  >
                    {categories.map((cat) => (
                      <option key={cat.category_id} value={cat.category_id}>
                        {cat.category_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  placeholder="Deskripsi singkat minuman..."
                  className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                    Regular Price (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1000}
                    value={productForm.price_regular}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        price_regular: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                    Large Price (Rp)
                  </label>
                  <input
                    type="number"
                    disabled={productForm.is_regular_only}
                    min={0}
                    step={1000}
                    value={productForm.is_regular_only ? productForm.price_regular : productForm.price_large}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        price_large: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800 disabled:bg-stone-100 disabled:text-stone-400"
                  />
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_regular_only}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        is_regular_only: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded text-stone-800 focus:ring-stone-800"
                  />
                  <span className="text-stone-800">Regular Only (disable Large size)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_available}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        is_available: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded text-stone-800 focus:ring-stone-800"
                  />
                  <span className="text-stone-800">Available (visible in POS menu)</span>
                </label>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-stone-300">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2.5 bg-white border border-stone-400 hover:border-stone-800 rounded-lg text-stone-800 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#2B2B2B] hover:bg-black text-white font-bold text-xs rounded-lg transition-colors shadow-sm"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: ADD NEW STAFF                                              */}
      {/* =================================================================== */}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF6F0] border-2 border-stone-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="bg-[#EFEAE2] border-b-2 border-stone-800 p-4 flex items-center justify-between">
              <h3 className="font-extrabold text-stone-900 text-base">+ Add New Staff</h3>
              <button
                onClick={() => setIsStaffModalOpen(false)}
                className="p-1 hover:bg-stone-200 rounded"
              >
                <X className="w-5 h-5 text-stone-700" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="p-6 space-y-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={staffForm.full_name}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, full_name: e.target.value })
                  }
                  placeholder="Contoh: Dewi Rahayu"
                  className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={staffForm.email}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, email: e.target.value })
                  }
                  placeholder="dewi@jenaka.com"
                  className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={staffForm.password}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, password: e.target.value })
                  }
                  placeholder="Minimal 6 karakter"
                  className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-stone-700 uppercase tracking-wider text-[11px]">
                  Role
                </label>
                <select
                  value={staffForm.role}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, role: e.target.value as UserRole })
                  }
                  className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
                >
                  <option value="CASHIER">CASHIER (Kasir POS)</option>
                  <option value="BARISTA">BARISTA (Layar KDS)</option>
                  <option value="ADMIN">ADMIN (Store Manager)</option>
                </select>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-stone-300">
                <button
                  type="button"
                  onClick={() => setIsStaffModalOpen(false)}
                  className="px-4 py-2.5 bg-white border border-stone-400 hover:border-stone-800 rounded-lg text-stone-800 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#2B2B2B] hover:bg-black text-white font-bold text-xs rounded-lg transition-colors shadow-sm"
                >
                  Save Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 3: EDIT STAFF ROLE                                            */}
      {/* =================================================================== */}
      {editingRoleUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF6F0] border-2 border-stone-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="bg-[#EFEAE2] border-b-2 border-stone-800 p-4 flex items-center justify-between">
              <h3 className="font-extrabold text-stone-900 text-sm">
                Edit Role: {editingRoleUser.full_name}
              </h3>
              <button
                onClick={() => setEditingRoleUser(null)}
                className="p-1 hover:bg-stone-200 rounded"
              >
                <X className="w-4 h-4 text-stone-700" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="block text-stone-700 uppercase tracking-wider text-[11px] font-bold">
                  Pilih Peran Baru
                </label>
                <select
                  value={newSelectedRole}
                  onChange={(e) => setNewSelectedRole(e.target.value as UserRole)}
                  className="w-full p-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800 font-semibold"
                >
                  <option value="CASHIER">CASHIER</option>
                  <option value="BARISTA">BARISTA</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-stone-300">
                <button
                  type="button"
                  onClick={() => setEditingRoleUser(null)}
                  className="px-3 py-2 bg-white border border-stone-400 rounded-lg text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveStaffRole}
                  className="px-5 py-2 bg-stone-900 text-white rounded-lg text-xs font-bold hover:bg-black transition-colors"
                >
                  Update Role
                </button>
              </div>
            </div>
          </div>
        </div>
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
