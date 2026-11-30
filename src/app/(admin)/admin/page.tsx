"use client";

import React, { useState, useEffect, useTransition, useRef } from "react";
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
  Trash2,
  AlertTriangle,
  UploadCloud,
  ImageIcon,
  Loader2,
  Menu,
  Package,
  RefreshCw,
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
    topProductName: "No orders yet",
    topProductCount: 0,
  });

  // Active section for sidebar highlight
  const [activeTab, setActiveTab] = useState<"analytics" | "products" | "users" | "orders">("products");

  // Live formatted time
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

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
    image_url: "",
    track_stock: true,
    stock_quantity: 50,
    low_stock_threshold: 5,
  });

  // Quick Restock State
  const [restockingProduct, setRestockingProduct] = useState<Product | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(10);
  const [isRestocking, setIsRestocking] = useState(false);

  // State upload foto produk
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "CASHIER" as UserRole,
  });

  const [editingRoleUser, setEditingRoleUser] = useState<UserProfile | null>(null);
  const [newSelectedRole, setNewSelectedRole] = useState<UserRole>("CASHIER");

  // Delete Confirmation States
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [productTxCount, setProductTxCount] = useState<number>(0);
  const [isDeleteProductModalOpen, setIsDeleteProductModalOpen] = useState(false);

  const [deletingStaff, setDeletingStaff] = useState<UserProfile | null>(null);
  const [staffTxCount, setStaffTxCount] = useState<number>(0);
  const [isDeleteStaffModalOpen, setIsDeleteStaffModalOpen] = useState(false);

  const [isDeleting, setIsDeleting] = useState(false);

  // Format today's date for header & KPIs
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        new Intl.DateTimeFormat("en-US", {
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
      // 1. Get authenticated user safely
      let authUser = null;
      try {
        const { data: authData, error: authErr } = await supabase.auth.getUser();
        if (authErr || !authData?.user) {
          router.push("/login");
          return;
        }
        authUser = authData.user;
      } catch (authCatchErr) {
        console.warn("User auth check failed, redirecting to login:", authCatchErr);
        router.push("/login");
        return;
      }

      // 2. Get current user profile
      const { data: userProfile, error: profileErr } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUser.id)
        .single();

      if (profileErr || !userProfile || !userProfile.is_active) {
        try {
          await supabase.auth.signOut();
        } catch (e) {
          console.warn("SignOut cleanup:", e);
        }
        router.push("/login");
        return;
      }

      // 2b. Proteksi Keamanan Khusus Admin: Pastikan sesi browser aktif terverifikasi (bukan sisa cookie setelah shutdown)
      if (userProfile.role === "ADMIN") {
        const isVerified =
          typeof window !== "undefined" &&
          sessionStorage.getItem("jenaka_admin_session_verified") === "true";

        if (!isVerified) {
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("jenaka_admin_session_verified");
          }
          try {
            await supabase.auth.signOut();
          } catch (e) {
            console.warn("SignOut reauth cleanup:", e);
          }
          router.push("/login?notice=admin_reauth");
          return;
        }
      } else {
        // Jika staf non-admin mencoba membuka /admin, redirect ke halaman perannya
        router.push(userProfile.role === "BARISTA" ? "/kds" : "/pos");
        return;
      }

      setCurrentUser(userProfile);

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
              const name = item.product?.product_name || "Product";
              productCounts[name] = (productCounts[name] || 0) + (item.quantity || 1);
            });
          }
        });

        let topName = "No orders yet";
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
      setErrorMsg(err.message || "Failed to load data from Supabase.");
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
      console.error("Failed to fetch transaction history:", err);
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
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("jenaka_admin_session_verified");
    }
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Logout cleanup:", e);
    }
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
      setSuccessMsg(`"${product.product_name}" status changed to ${updatedStatus ? "Active" : "Off"}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update product status.");
    }
  };

  // Handler pemilihan foto produk
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Maximum photo size is 5 MB.");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg("Photo format must be JPG, PNG, or WEBP.");
      return;
    }

    setErrorMsg(null);
    setSelectedImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setImagePreviewUrl(objectUrl);
  };

  // Handler menghapus foto yang dipilih atau mengosongkan foto produk
  const handleRemoveSelectedImage = () => {
    setSelectedImageFile(null);
    setImagePreviewUrl(null);
    setProductForm((prev) => ({ ...prev, image_url: "" }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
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
      image_url: "",
      track_stock: true,
      stock_quantity: 50,
      low_stock_threshold: 5,
    });
    setSelectedImageFile(null);
    setImagePreviewUrl(null);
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
      image_url: product.image_url || "",
      track_stock: product.track_stock ?? true,
      stock_quantity: product.stock_quantity ?? 50,
      low_stock_threshold: product.low_stock_threshold ?? 5,
    });
    setSelectedImageFile(null);
    const existingImg = getProductImageUrl(product);
    setImagePreviewUrl(existingImg || null);
    setIsProductModalOpen(true);
  };

  // Quick Restock Handlers
  const handleOpenRestockModal = (product: Product) => {
    setRestockingProduct(product);
    setRestockAmount(10);
  };

  const handleConfirmRestock = async () => {
    if (!restockingProduct) return;
    setIsRestocking(true);
    setErrorMsg(null);
    try {
      const currentStock = restockingProduct.stock_quantity ?? 0;
      const newStock = Math.max(0, currentStock + Number(restockAmount));

      const { error } = await supabase
        .from("products")
        .update({ stock_quantity: newStock, track_stock: true })
        .eq("product_id", restockingProduct.product_id);

      if (error) throw error;

      setProducts((prev) =>
        prev.map((p) =>
          p.product_id === restockingProduct.product_id
            ? { ...p, stock_quantity: newStock, track_stock: true }
            : p
        )
      );

      setSuccessMsg(`Restocked "${restockingProduct.product_name}". New stock: ${newStock}.`);
      setRestockingProduct(null);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update stock.");
    } finally {
      setIsRestocking(false);
    }
  };

  // Save Product (Insert or Update)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      let finalImageUrl: string | null = productForm.image_url.trim() ? productForm.image_url : null;

      // Unggah foto jika ada file baru yang dipilih
      if (selectedImageFile) {
        setIsUploadingImage(true);
        const uploadData = new FormData();
        uploadData.append("file", selectedImageFile);

        const res = await fetch("/api/admin/product/image", {
          method: "POST",
          body: uploadData,
        });

        const uploadRes = await res.json();
        if (!res.ok) {
          throw new Error(uploadRes.error || "Failed to upload product photo.");
        }

        finalImageUrl = uploadRes.imageUrl;
      }

      if (editingProduct) {
        // Jika foto diganti atau dihapus, bersihkan foto lama dari Supabase Storage
        if (
          editingProduct.image_url &&
          editingProduct.image_url !== finalImageUrl
        ) {
          try {
            await fetch("/api/admin/product/image", {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ imageUrl: editingProduct.image_url }),
            });
          } catch (cleanupErr) {
            console.warn("Failed to cleanup old photo:", cleanupErr);
          }
        }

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
            image_url: finalImageUrl,
            track_stock: productForm.track_stock,
            stock_quantity: productForm.track_stock ? Number(productForm.stock_quantity) : 0,
            low_stock_threshold: Number(productForm.low_stock_threshold),
          })
          .eq("product_id", editingProduct.product_id);

        if (error) throw error;
        setSuccessMsg(`Product "${productForm.product_name}" updated successfully.`);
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
          image_url: finalImageUrl,
          track_stock: productForm.track_stock,
          stock_quantity: productForm.track_stock ? Number(productForm.stock_quantity) : 0,
          low_stock_threshold: Number(productForm.low_stock_threshold),
        });

        if (error) throw error;
        setSuccessMsg(`Product "${productForm.product_name}" added successfully.`);
      }

      setIsProductModalOpen(false);
      setSelectedImageFile(null);
      setImagePreviewUrl(null);
      fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save product.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Toggle Staff Active / Inactive
  const handleToggleStaffActive = async (staff: UserProfile) => {
    if (staff.id === currentUser?.id) {
      alert("You cannot deactivate your own account!");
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
      setSuccessMsg(`"${staff.full_name}" account is now ${newActive ? "Active" : "Inactive"}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update account status.");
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
      setSuccessMsg(`"${editingRoleUser.full_name}" role updated to ${newSelectedRole}.`);
      setEditingRoleUser(null);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update staff role.");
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
      if (!res.ok) throw new Error(result.error || "Failed to create new staff member.");

      setSuccessMsg(`Staff member "${staffForm.full_name}" (${staffForm.role}) added successfully.`);
      setIsStaffModalOpen(false);
      setStaffForm({ full_name: "", email: "", password: "", role: "CASHIER" });
      fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Request Delete Product (Cek histori transaksi)
  const handleRequestDeleteProduct = async (product: Product) => {
    try {
      const { count, error } = await supabase
        .from("transaction_items")
        .select("*", { count: "exact", head: true })
        .eq("product_id", product.product_id);

      if (error) throw error;
      setProductTxCount(count || 0);
      setDeletingProduct(product);
      setIsDeleteProductModalOpen(true);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to check product transaction relations.");
    }
  };

  // Confirm Delete Product (Hard delete jika belum ada histori, atau nonaktifkan)
  const handleConfirmDeleteProduct = async () => {
    if (!deletingProduct) return;
    setIsDeleting(true);
    try {
      // 1. Bersihkan foto produk dari Supabase Storage jika ada
      if (deletingProduct.image_url) {
        try {
          await fetch("/api/admin/product/image", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageUrl: deletingProduct.image_url }),
          });
        } catch (cleanupErr) {
          console.warn("Failed to cleanup product photo:", cleanupErr);
        }
      }

      // 2. Hapus data produk dari tabel database
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("product_id", deletingProduct.product_id);

      if (error) throw error;

      setProducts((prev) => prev.filter((p) => p.product_id !== deletingProduct.product_id));
      setSuccessMsg(`Product "${deletingProduct.product_name}" deleted permanently.`);
      setIsDeleteProductModalOpen(false);
      setDeletingProduct(null);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete product.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Request Delete Staff (Cek histori kasir)
  const handleRequestDeleteStaff = async (staff: UserProfile) => {
    if (staff.id === currentUser?.id) {
      alert("You cannot delete your own account!");
      return;
    }

    try {
      const { count, error } = await supabase
        .from("transactions")
        .select("*", { count: "exact", head: true })
        .eq("cashier_id", staff.id);

      if (error) throw error;
      setStaffTxCount(count || 0);
      setDeletingStaff(staff);
      setIsDeleteStaffModalOpen(true);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to check staff transaction relations.");
    }
  };

  // Confirm Delete Staff via Admin API Route
  const handleConfirmDeleteStaff = async () => {
    if (!deletingStaff) return;
    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: deletingStaff.id }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete staff member.");

      setStaffList((prev) => prev.filter((s) => s.id !== deletingStaff.id));
      setSuccessMsg(`Staff member "${deletingStaff.full_name}" deleted permanently.`);
      setIsDeleteStaffModalOpen(false);
      setDeletingStaff(null);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete staff member.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-jenaka-bg text-jenaka-charcoal font-sans">
      {/* Mobile Backdrop */}
      {isMobileNavOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-2xs transition-opacity"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      {/* 1. SIDEBAR KIRI */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-jenaka-surface border-r border-jenaka-border flex flex-col justify-between shrink-0 shadow-2xl transition-transform duration-300 lg:static lg:translate-x-0 lg:shadow-xs ${
          isMobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="p-4 border-b border-jenaka-border flex items-center justify-between bg-jenaka-bg/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white border border-jenaka-border rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-2xs shrink-0">
                <img
                  src="/images/brand/logo-jenaka.png"
                  alt="Jenaka Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-xs font-black uppercase tracking-wider text-jenaka-navy leading-tight">
                  Jenaka Coffee
                </h1>
                <p className="text-[10px] text-jenaka-orange font-bold">Admin Dashboard</p>
              </div>
            </div>
            <button
              onClick={() => setIsMobileNavOpen(false)}
              className="lg:hidden p-1.5 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
              title="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* System Status Indicators */}
          <div className="p-4 border-b border-jenaka-border">
            <p className="text-[11px] font-bold text-jenaka-muted uppercase tracking-wider mb-2">
              System Status
            </p>
            <div className="space-y-1.5 text-xs text-jenaka-charcoal font-medium">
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
          <div className="p-4 border-b border-jenaka-border space-y-1">
            <p className="text-[11px] font-bold text-jenaka-muted uppercase tracking-wider mb-2">
              Navigation
            </p>
            <button
              onClick={() => {
                setActiveTab("analytics");
                setIsMobileNavOpen(false);
                document.getElementById("daily-kpis")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === "analytics"
                  ? "bg-jenaka-navy text-white shadow-xs"
                  : "text-jenaka-charcoal hover:bg-jenaka-bg hover:text-jenaka-navy"
              }`}
            >
              Analytics (Daily KPIs)
            </button>
            <button
              onClick={() => {
                setActiveTab("products");
                setIsMobileNavOpen(false);
                document.getElementById("product-catalog")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === "products"
                  ? "bg-jenaka-navy text-white shadow-xs"
                  : "text-jenaka-charcoal hover:bg-jenaka-bg hover:text-jenaka-navy"
              }`}
            >
              Product Catalog
            </button>
            <button
              onClick={() => {
                setActiveTab("users");
                setIsMobileNavOpen(false);
                document.getElementById("user-management")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === "users"
                  ? "bg-jenaka-navy text-white shadow-xs"
                  : "text-jenaka-charcoal hover:bg-jenaka-bg hover:text-jenaka-navy"
              }`}
            >
              User Management
            </button>
            <button
              onClick={() => {
                setActiveTab("orders");
                setIsMobileNavOpen(false);
                document.getElementById("order-history")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === "orders"
                  ? "bg-jenaka-navy text-white shadow-xs"
                  : "text-jenaka-charcoal hover:bg-jenaka-bg hover:text-jenaka-navy"
              }`}
            >
              Order History
            </button>
          </div>

          {/* Shortcuts (Disetujui OD-03) */}
          <div className="p-4 space-y-2">
            <p className="text-[11px] font-bold text-jenaka-muted uppercase tracking-wider mb-2">
              Shortcuts
            </p>
            <Link
              href="/pos"
              className="flex items-center justify-between p-2.5 bg-white border border-jenaka-border hover:border-jenaka-navy/40 hover:bg-jenaka-bg/50 rounded-xl text-xs font-bold text-jenaka-navy shadow-2xs transition-all"
            >
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-jenaka-navy" />
                <span>Open POS</span>
              </div>
              <span className="text-[10px] text-jenaka-muted font-normal">/pos</span>
            </Link>
            <Link
              href="/kds"
              className="flex items-center justify-between p-2.5 bg-white border border-jenaka-border hover:border-jenaka-navy/40 hover:bg-jenaka-bg/50 rounded-xl text-xs font-bold text-jenaka-navy shadow-2xs transition-all"
            >
              <div className="flex items-center gap-2">
                <MonitorCheck className="w-4 h-4 text-jenaka-navy" />
                <span>Open KDS</span>
              </div>
              <span className="text-[10px] text-jenaka-muted font-normal">/kds</span>
            </Link>
          </div>
        </div>

        {/* Logout Button */}
        <div className="p-4 border-t border-jenaka-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 p-2.5 bg-white border border-jenaka-border hover:bg-red-50 hover:border-red-300 hover:text-jenaka-red rounded-xl text-xs font-bold text-jenaka-muted transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="bg-jenaka-surface border-b border-jenaka-border px-4 sm:px-8 py-3.5 sm:py-4 flex items-center justify-between sticky top-0 z-10 shadow-xs">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Hamburger button on mobile */}
            <button
              onClick={() => setIsMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-jenaka-border bg-white text-jenaka-navy hover:bg-jenaka-bg transition-colors shadow-2xs"
              title="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <h1 className="text-sm sm:text-base lg:text-lg font-black uppercase tracking-wide text-jenaka-navy leading-none">
                Jenaka Coffee
              </h1>
              <p className="text-[10px] sm:text-xs text-jenaka-orange font-bold mt-0.5 sm:mt-1">Admin Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-jenaka-bg/60 border border-jenaka-border rounded-lg text-xs font-semibold text-jenaka-charcoal">
              <Clock className="w-3.5 h-3.5 text-jenaka-muted" />
              <span>{currentTimeStr || "Loading time..."}</span>
            </div>
            <span className="px-2.5 py-1 bg-jenaka-navy text-white text-[11px] sm:text-xs font-black tracking-wider rounded-lg shadow-xs">
              ADMIN
            </span>
          </div>
        </header>

        {/* Body Container */}
        <main className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 lg:space-y-10 max-w-7xl mx-auto w-full">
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
              <h2 className="text-base font-black text-jenaka-navy tracking-wide">
                Daily KPIs — {currentTimeStr ? currentTimeStr.split(",")[1]?.trim() || "Today" : "Today"}
              </h2>
              <div className="flex-1 border-t border-dashed border-jenaka-border"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1: Total Revenue */}
              <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl p-5 shadow-xs flex items-center gap-4 hover:border-jenaka-navy/30 transition-all">
                <div className="w-14 h-14 bg-jenaka-navy/5 border border-jenaka-navy/15 rounded-xl flex items-center justify-center shrink-0">
                  <TrendingUp className="w-7 h-7 text-jenaka-navy" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-jenaka-muted uppercase tracking-wider">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-black text-jenaka-navy mt-0.5">
                    {formatRupiah(kpiData.totalRevenue)}
                  </p>
                  <p className="text-xs text-jenaka-muted mt-1">
                    {kpiData.settledCount} settled transactions
                  </p>
                </div>
              </div>

              {/* Card 2: Total Orders */}
              <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl p-5 shadow-xs flex items-center gap-4 hover:border-jenaka-navy/30 transition-all">
                <div className="w-14 h-14 bg-jenaka-navy/5 border border-jenaka-navy/15 rounded-xl flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-7 h-7 text-jenaka-navy" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-jenaka-muted uppercase tracking-wider">
                    Total Orders
                  </p>
                  <p className="text-2xl font-black text-jenaka-navy mt-0.5">
                    {kpiData.totalOrders}
                  </p>
                  <p className="text-xs text-jenaka-muted mt-1">
                    Dine-in: {kpiData.dineInOrders} · Takeaway: {kpiData.takeawayOrders}
                  </p>
                </div>
              </div>

              {/* Card 3: Top Product */}
              <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl p-5 shadow-xs flex items-center gap-4 hover:border-jenaka-orange/30 transition-all">
                <div className="w-14 h-14 bg-jenaka-orange-50 border border-jenaka-orange/20 rounded-xl flex items-center justify-center shrink-0">
                  <Award className="w-7 h-7 text-jenaka-orange" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-jenaka-muted uppercase tracking-wider">
                    Top Product
                  </p>
                  <p className="text-xl font-black text-jenaka-navy mt-0.5 truncate max-w-[200px]">
                    {kpiData.topProductName}
                  </p>
                  <p className="text-xs text-jenaka-muted mt-1">
                    {kpiData.topProductCount} orders today
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 2: PRODUCT CATALOG */}
          <section id="product-catalog" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1">
                <h2 className="text-base font-black text-jenaka-navy tracking-wide whitespace-nowrap">
                  Product Catalog
                </h2>
                <div className="w-full border-t border-dashed border-jenaka-border"></div>
              </div>

              <button
                onClick={openAddProductModal}
                className="px-4 py-2 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add New Product</span>
              </button>
            </div>

            {/* Table */}
            <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="bg-jenaka-bg/70 border-b border-jenaka-border text-jenaka-navy font-black tracking-wider uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Product Name</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Price R</th>
                      <th className="py-3.5 px-4">Price L</th>
                      <th className="py-3.5 px-4 text-center">Reg. Only</th>
                      <th className="py-3.5 px-4 text-center">Stock</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-jenaka-border/60">
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-jenaka-muted font-medium">
                          Loading product data from Supabase...
                        </td>
                      </tr>
                    ) : products.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-jenaka-muted font-medium">
                          No products in the database yet. Click "+ Add New Product" to add one.
                        </td>
                      </tr>
                    ) : (
                      products.map((prod) => (
                        <tr key={prod.product_id} className="hover:bg-jenaka-bg/40 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-jenaka-navy">
                            <div className="flex items-center gap-3">
                              {getProductImageUrl(prod) ? (
                                <img
                                  src={getProductImageUrl(prod)!}
                                  alt={prod.product_name}
                                  className="w-10 h-10 rounded-lg object-cover border border-jenaka-border shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-jenaka-bg border border-jenaka-border flex items-center justify-center shrink-0">
                                  <Coffee className="w-5 h-5 text-jenaka-navy" />
                                </div>
                              )}
                              <div>
                                <div>{prod.product_name}</div>
                                {prod.description && (
                                  <div className="text-[10px] text-jenaka-muted font-normal truncate max-w-xs">
                                    {prod.description}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 bg-jenaka-bg/80 border border-jenaka-border rounded-lg font-bold text-jenaka-navy text-[11px]">
                              {prod.category?.category_name || "Uncategorized"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-jenaka-charcoal">
                            {formatRupiah(prod.price_regular)}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-jenaka-charcoal">
                            {prod.is_regular_only ? (
                              <span className="text-jenaka-muted/50">—</span>
                            ) : (
                              formatRupiah(prod.price_large)
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {prod.is_regular_only ? (
                              <div className="w-5 h-5 mx-auto bg-jenaka-navy text-white rounded-md flex items-center justify-center">
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            ) : (
                              <div className="w-5 h-5 mx-auto border border-jenaka-border rounded-md"></div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {!prod.track_stock ? (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-stone-100 text-jenaka-muted">
                                Unlimited
                              </span>
                            ) : (prod.stock_quantity ?? 0) <= 0 ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-black bg-red-50 text-red-700 border border-red-200">
                                0 (Sold Out)
                              </span>
                            ) : (prod.stock_quantity ?? 0) <= (prod.low_stock_threshold ?? 5) ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                {prod.stock_quantity} (Low)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {prod.stock_quantity}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                                prod.is_available
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-stone-100 text-jenaka-muted border border-jenaka-border"
                              }`}
                            >
                              {prod.is_available ? "Active" : "Off"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => handleOpenRestockModal(prod)}
                                title="Quick Restock Stock"
                                className="px-2.5 py-1 bg-amber-50 border border-amber-200 hover:bg-amber-100 hover:border-amber-300 rounded-lg font-bold text-amber-800 transition-colors text-[11px]"
                              >
                                + Restock
                              </button>
                              <button
                                onClick={() => openEditProductModal(prod)}
                                className="px-2.5 py-1 bg-white border border-jenaka-border hover:border-jenaka-navy/40 hover:text-jenaka-navy rounded-lg font-bold text-jenaka-charcoal transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleToggleProduct(prod)}
                                className="px-2.5 py-1 bg-white border border-dashed border-jenaka-border hover:border-jenaka-navy/40 hover:text-jenaka-navy rounded-lg font-bold text-jenaka-muted transition-colors"
                              >
                                Toggle
                              </button>
                              <button
                                onClick={() => handleRequestDeleteProduct(prod)}
                                title="Delete Product"
                                className="p-1.5 bg-white border border-jenaka-border hover:border-red-300 hover:bg-red-50 text-jenaka-muted hover:text-jenaka-red rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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

          {/* SECTION 4: ORDER HISTORY */}
          <section id="order-history" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 mr-4">
                <h2 className="text-base font-black text-jenaka-navy tracking-wide whitespace-nowrap">
                  Order History
                </h2>
                <div className="w-full border-t border-dashed border-jenaka-border"></div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 bg-jenaka-surface p-1 border border-jenaka-border rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setHistoryFilter("TODAY")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    historyFilter === "TODAY"
                      ? "bg-jenaka-navy text-white shadow-2xs"
                      : "text-jenaka-muted hover:text-jenaka-navy"
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter("WEEK")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    historyFilter === "WEEK"
                      ? "bg-jenaka-navy text-white shadow-2xs"
                      : "text-jenaka-muted hover:text-jenaka-navy"
                  }`}
                >
                  Last 7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter("ALL")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    historyFilter === "ALL"
                      ? "bg-jenaka-navy text-white shadow-2xs"
                      : "text-jenaka-muted hover:text-jenaka-navy"
                  }`}
                >
                  All
                </button>
              </div>
            </div>

            {/* Search Bar for History */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:max-w-sm">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-jenaka-muted" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search ticket number or customer..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-jenaka-border rounded-xl text-xs font-semibold text-jenaka-charcoal placeholder-jenaka-muted/60 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                />
              </div>

              <span className="text-xs font-bold text-jenaka-muted whitespace-nowrap text-right sm:text-left">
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
                transactions found
              </span>
            </div>

            {/* Table */}
            <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[760px]">
                  <thead className="bg-jenaka-bg/70 border-b border-jenaka-border text-jenaka-navy font-black tracking-wider uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Time</th>
                      <th className="py-3.5 px-4">Ticket No</th>
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Type</th>
                      <th className="py-3.5 px-4">Cashier</th>
                      <th className="py-3.5 px-4">Method</th>
                      <th className="py-3.5 px-4">Total</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-jenaka-border/60">
                    {orderHistory.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-jenaka-muted font-medium">
                          No transaction history for the selected period.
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
                          <tr key={tx.transaction_id} className="hover:bg-jenaka-bg/40 transition-colors">
                            <td className="py-3.5 px-4 font-mono text-jenaka-muted text-[11px] whitespace-nowrap">
                              {new Intl.DateTimeFormat("en-US", {
                                timeZone: "Asia/Jakarta",
                                dateStyle: "short",
                                timeStyle: "short",
                              }).format(new Date(tx.created_at))}
                            </td>
                            <td className="py-3.5 px-4 font-black text-jenaka-navy whitespace-nowrap">
                              {tx.ticket_number}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-jenaka-charcoal">
                              {tx.customer_name}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                                  tx.order_type === "DINE_IN"
                                    ? "bg-jenaka-navy text-white"
                                    : "bg-jenaka-bg/60 border border-jenaka-border text-jenaka-charcoal"
                                }`}
                              >
                                {tx.order_type === "DINE_IN" ? "Dine-in" : "Takeaway"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-jenaka-muted font-medium">
                              {tx.cashier?.full_name || "Cashier"}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2 py-0.5 bg-jenaka-orange-50 border border-jenaka-orange/20 rounded text-[10px] font-bold text-jenaka-orange-hover">
                                {tx.payment_method === "CASH" ? "Cash" : "QRIS"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-black text-jenaka-navy whitespace-nowrap">
                              {formatRupiah(tx.grand_total)}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  tx.transaction_status === "PAID"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-red-50 text-jenaka-red border border-red-200"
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
                                    cashierName: tx.cashier?.full_name || "Cashier",
                                    paymentMethod: tx.payment_method,
                                    cashReceived: Number(tx.cash_received) || Number(tx.grand_total),
                                    changeGiven: Number(tx.change_given) || 0,
                                    subtotal: Number(tx.subtotal) || 0,
                                    taxAmount: Number(tx.tax_amount) || 0,
                                    grandTotal: Number(tx.grand_total) || 0,
                                    createdAt: new Intl.DateTimeFormat("en-US", {
                                      timeZone: "Asia/Jakarta",
                                      dateStyle: "medium",
                                      timeStyle: "short",
                                    }).format(new Date(tx.created_at)),
                                    items: (tx.items || []).map((item: any) => ({
                                      productName: item.product?.product_name || "Item",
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
                                className="inline-flex items-center gap-1.5 px-3 py-1 bg-jenaka-bg/60 hover:bg-jenaka-navy/10 border border-jenaka-border hover:border-jenaka-navy/30 rounded-lg font-bold text-jenaka-navy transition-colors shadow-2xs"
                              >
                                <Printer className="w-3.5 h-3.5 text-jenaka-navy" />
                                <span>View Receipt</span>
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1">
                <h2 className="text-base font-black text-jenaka-navy tracking-wide whitespace-nowrap">
                  User & Role Management
                </h2>
                <div className="w-full border-t border-dashed border-jenaka-border"></div>
              </div>

              <button
                onClick={() => setIsStaffModalOpen(true)}
                className="px-4 py-2 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add New Staff</span>
              </button>
            </div>

            {/* Table */}
            <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[600px]">
                  <thead className="bg-jenaka-bg/70 border-b border-jenaka-border text-jenaka-navy font-black tracking-wider uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Full Name</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4 text-center">Role</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-jenaka-border/60">
                    {loading ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-jenaka-muted font-medium">
                          Loading staff data from Supabase...
                        </td>
                      </tr>
                    ) : staffList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-jenaka-muted font-medium">
                          No registered staff members found.
                        </td>
                      </tr>
                    ) : (
                      staffList.map((staff) => (
                        <tr key={staff.id} className="hover:bg-jenaka-bg/40 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-jenaka-navy">
                            {staff.full_name}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-jenaka-muted text-[11px]">
                            {staff.email}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="px-2.5 py-1 bg-white border border-jenaka-border rounded-lg font-bold text-jenaka-navy text-[11px]">
                              {staff.role}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                                staff.is_active
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-stone-100 text-stone-500 border border-jenaka-border"
                              }`}
                            >
                              {staff.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingRoleUser(staff);
                                  setNewSelectedRole(staff.role);
                                }}
                                className="px-2.5 py-1 bg-white border border-jenaka-border hover:border-jenaka-navy/40 hover:text-jenaka-navy rounded-lg font-bold text-jenaka-charcoal transition-colors"
                              >
                                Edit Role
                              </button>
                              <button
                                onClick={() => handleToggleStaffActive(staff)}
                                className="px-2.5 py-1 bg-white border border-dashed border-jenaka-border hover:border-jenaka-navy/40 hover:text-jenaka-navy rounded-lg font-bold text-jenaka-muted transition-colors"
                              >
                                {staff.is_active ? "Disable" : "Activate"}
                              </button>
                              {staff.id !== currentUser?.id && (
                                <button
                                  onClick={() => handleRequestDeleteStaff(staff)}
                                  title="Delete Staff"
                                  className="p-1.5 bg-white border border-jenaka-border hover:border-red-300 hover:bg-red-50 text-jenaka-muted hover:text-jenaka-red rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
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
          <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-4 flex items-center justify-between shrink-0">
              <h3 className="font-black text-jenaka-navy text-base">
                {editingProduct ? "Edit Product" : "+ Add New Product — Modal Preview"}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 text-xs font-semibold overflow-y-auto flex-1">
              {/* Upload Foto Produk */}
              <div className="space-y-1.5">
                <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                  Product Photo
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handleImageFileChange}
                  className="hidden"
                />

                {imagePreviewUrl ? (
                  <div className="flex items-center gap-4 p-3 bg-white border border-jenaka-border rounded-xl">
                    <img
                      src={imagePreviewUrl}
                      alt="Product Preview"
                      className="w-16 h-16 rounded-xl object-cover border border-jenaka-border shrink-0 shadow-2xs"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-jenaka-navy truncate">
                        {selectedImageFile ? selectedImageFile.name : (editingProduct ? editingProduct.product_name : "Product Photo")}
                      </p>
                      <p className="text-[11px] text-jenaka-muted mt-0.5">
                        {selectedImageFile
                          ? `${(selectedImageFile.size / 1024).toFixed(0)} KB • Ready to upload`
                          : "Current active photo"}
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-[11px] font-bold text-jenaka-navy hover:text-jenaka-orange transition-colors underline"
                        >
                          Change Photo
                        </button>
                        <span className="text-jenaka-border">•</span>
                        <button
                          type="button"
                          onClick={handleRemoveSelectedImage}
                          className="text-[11px] font-bold text-red-600 hover:text-red-700 transition-colors underline"
                        >
                          Remove Photo
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-jenaka-border hover:border-jenaka-navy/40 bg-jenaka-bg/40 hover:bg-jenaka-bg/80 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all group"
                  >
                    <div className="w-10 h-10 rounded-full bg-jenaka-surface border border-jenaka-border flex items-center justify-center text-jenaka-muted group-hover:text-jenaka-navy group-hover:scale-105 transition-all mb-2 shadow-2xs">
                      <UploadCloud className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-jenaka-navy text-center">
                      Click to choose product photo
                    </p>
                    <p className="text-[11px] text-jenaka-muted text-center mt-0.5">
                      JPG, PNG, or WEBP format (Max 5 MB)
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.product_name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, product_name: e.target.value })
                    }
                    placeholder="e.g. Caramel Latte"
                    className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                    Category
                  </label>
                  <select
                    required
                    value={productForm.category_id}
                    onChange={(e) =>
                      setProductForm({ ...productForm, category_id: e.target.value })
                    }
                    className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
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
                <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  placeholder="Short product description..."
                  className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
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
                    className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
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
                    className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy disabled:bg-stone-100 disabled:text-jenaka-muted/50"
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
                    className="w-4 h-4 rounded border-jenaka-border text-jenaka-navy focus:ring-jenaka-navy accent-jenaka-navy"
                  />
                  <span className="text-jenaka-charcoal font-medium">Regular Only (disable Large size)</span>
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
                    className="w-4 h-4 rounded border-jenaka-border text-jenaka-navy focus:ring-jenaka-navy accent-jenaka-navy"
                  />
                  <span className="text-jenaka-charcoal font-medium">Available (visible in POS menu)</span>
                </label>
              </div>

              {/* Stock Management Configuration */}
              <div className="p-3.5 bg-jenaka-bg/70 border border-jenaka-border rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-jenaka-orange shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-jenaka-navy">Track Inventory Stock</span>
                      <p className="text-[11px] text-jenaka-muted">Auto-deduct stock upon sale and mark as Sold Out when empty</p>
                    </div>
                  </div>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.track_stock}
                      onChange={(e) =>
                        setProductForm({ ...productForm, track_stock: e.target.checked })
                      }
                      className="w-4 h-4 rounded border-jenaka-border text-jenaka-navy focus:ring-jenaka-navy accent-jenaka-navy"
                    />
                  </label>
                </div>

                {productForm.track_stock && (
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-dashed border-jenaka-border">
                    <div className="space-y-1">
                      <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                        Current Stock Qty
                      </label>
                      <input
                        type="number"
                        min={0}
                        required={productForm.track_stock}
                        value={productForm.stock_quantity}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            stock_quantity: Math.max(0, parseInt(e.target.value) || 0),
                          })
                        }
                        placeholder="e.g. 50"
                        className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm font-bold text-jenaka-navy focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                      />
                      <p className="text-[10px] text-jenaka-muted">Units/portions remaining</p>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                        Low Stock Alert Limit
                      </label>
                      <input
                        type="number"
                        min={1}
                        required={productForm.track_stock}
                        value={productForm.low_stock_threshold}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            low_stock_threshold: Math.max(1, parseInt(e.target.value) || 1),
                          })
                        }
                        placeholder="e.g. 5"
                        className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm font-bold text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                      />
                      <p className="text-[10px] text-jenaka-muted">Threshold for 'Low Stock' badge</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-jenaka-border shrink-0">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  disabled={isUploadingImage}
                  className="px-4 py-2.5 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-xl text-jenaka-muted hover:text-jenaka-charcoal font-bold text-xs transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingImage}
                  className="px-6 py-2.5 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white font-bold text-xs rounded-xl transition-colors shadow-sm flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isUploadingImage && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isUploadingImage ? "Saving & Uploading..." : "Save Product"}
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
          <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-4 flex items-center justify-between">
              <h3 className="font-black text-jenaka-navy text-base">+ Add New Staff</h3>
              <button
                onClick={() => setIsStaffModalOpen(false)}
                className="p-1 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="p-6 space-y-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={staffForm.full_name}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, full_name: e.target.value })
                  }
                  placeholder="e.g. Dewi Rahayu"
                  className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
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
                  className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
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
                  placeholder="Minimum 6 characters"
                  className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                  Role
                </label>
                <select
                  value={staffForm.role}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, role: e.target.value as UserRole })
                  }
                  className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy font-semibold"
                >
                  <option value="CASHIER">CASHIER (POS Cashier)</option>
                  <option value="BARISTA">BARISTA (KDS Display)</option>
                  <option value="ADMIN">ADMIN (Store Manager)</option>
                </select>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-jenaka-border">
                <button
                  type="button"
                  onClick={() => setIsStaffModalOpen(false)}
                  className="px-4 py-2.5 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-xl text-jenaka-muted hover:text-jenaka-charcoal font-bold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white font-bold text-xs rounded-xl transition-colors shadow-sm"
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
          <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-4 flex items-center justify-between">
              <h3 className="font-black text-jenaka-navy text-sm">
                Edit Role: {editingRoleUser.full_name}
              </h3>
              <button
                onClick={() => setEditingRoleUser(null)}
                className="p-1 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                  Select New Role
                </label>
                <select
                  value={newSelectedRole}
                  onChange={(e) => setNewSelectedRole(e.target.value as UserRole)}
                  className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-sm text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy font-semibold"
                >
                  <option value="CASHIER">CASHIER</option>
                  <option value="BARISTA">BARISTA</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-jenaka-border">
                <button
                  type="button"
                  onClick={() => setEditingRoleUser(null)}
                  className="px-3 py-2 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-xl text-xs font-bold text-jenaka-muted hover:text-jenaka-charcoal transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveStaffRole}
                  className="px-5 py-2 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                >
                  Update Role
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 4: DELETE PRODUCT CONFIRMATION MODAL                          */}
      {/* =================================================================== */}
      {isDeleteProductModalOpen && deletingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-jenaka-navy">
                <Trash2 className="w-5 h-5 text-jenaka-red" />
                <h3 className="font-black text-base">Delete Product</h3>
              </div>
              <button
                onClick={() => {
                  setIsDeleteProductModalOpen(false);
                  setDeletingProduct(null);
                }}
                className="p-1 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-sans">
              <div className="p-3 bg-jenaka-bg/50 border border-jenaka-border rounded-xl">
                <span className="text-jenaka-muted text-[11px] block">Product Name:</span>
                <span className="font-black text-sm text-jenaka-navy">{deletingProduct.product_name}</span>
              </div>

              {productTxCount > 0 ? (
                /* SKENARIO A: PRODUK MEMILIKI HISTORI TRANSAKSI (PROTEKSI KEUANGAN) */
                <div className="space-y-3">
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-1.5">
                    <div className="flex items-center gap-2 font-black text-xs text-amber-800">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Financial Report Integrity Protection</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      This product is recorded in <strong>{productTxCount} sales transactions</strong>.
                      To preserve audit history, bookkeeping reports, and customer receipt reprinting, this product <strong>cannot be permanently deleted</strong> from the database.
                    </p>
                  </div>
                  <p className="text-jenaka-muted text-[11px]">
                    Recommendation: Turn Off the product so it no longer appears on the POS register.
                  </p>
                  <div className="pt-2 flex items-center justify-end gap-2 border-t border-jenaka-border">
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeleteProductModalOpen(false);
                        setDeletingProduct(null);
                      }}
                      className="px-4 py-2 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-xl font-bold text-jenaka-muted hover:text-jenaka-charcoal transition-colors"
                    >
                      Cancel
                    </button>
                    {deletingProduct.is_available && (
                      <button
                        type="button"
                        onClick={() => {
                          handleToggleProduct(deletingProduct);
                          setIsDeleteProductModalOpen(false);
                          setDeletingProduct(null);
                        }}
                        className="px-4 py-2 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white rounded-xl font-bold transition-colors shadow-xs"
                      >
                        Turn Off Product
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* SKENARIO B: PRODUK BELUM MEMILIKI TRANSAKSI (AMAN DIHAPUS PERMANEN) */
                <div className="space-y-3">
                  <p className="text-jenaka-charcoal leading-relaxed">
                    Are you sure you want to permanently delete <strong>"{deletingProduct.product_name}"</strong>?
                  </p>
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[11px]">
                    ✓ This product has no transaction history, so it can be safely deleted without affecting sales data.
                  </div>
                  <div className="pt-2 flex items-center justify-end gap-2 border-t border-jenaka-border">
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeleteProductModalOpen(false);
                        setDeletingProduct(null);
                      }}
                      className="px-4 py-2 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-xl font-bold text-jenaka-muted hover:text-jenaka-charcoal transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDeleteProduct}
                      disabled={isDeleting}
                      className="px-5 py-2 bg-jenaka-red hover:bg-red-700 text-white rounded-xl font-bold transition-colors shadow-xs disabled:opacity-50"
                    >
                      {isDeleting ? "Deleting..." : "Delete Permanently"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 5: DELETE STAFF CONFIRMATION MODAL                            */}
      {/* =================================================================== */}
      {isDeleteStaffModalOpen && deletingStaff && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-jenaka-navy">
                <Trash2 className="w-5 h-5 text-jenaka-red" />
                <h3 className="font-black text-base">Delete Staff Account</h3>
              </div>
              <button
                onClick={() => {
                  setIsDeleteStaffModalOpen(false);
                  setDeletingStaff(null);
                }}
                className="p-1 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-sans">
              <div className="p-3 bg-jenaka-bg/50 border border-jenaka-border rounded-xl">
                <span className="text-jenaka-muted text-[11px] block">Staff Name & Role:</span>
                <span className="font-black text-sm text-jenaka-navy">
                  {deletingStaff.full_name} ({deletingStaff.role})
                </span>
                <span className="text-[11px] text-jenaka-muted block mt-0.5">{deletingStaff.email}</span>
              </div>

              {staffTxCount > 0 ? (
                /* SKENARIO A: STAF MEMILIKI HISTORI TRANSAKSI KASIR */
                <div className="space-y-3">
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-1.5">
                    <div className="flex items-center gap-2 font-black text-xs text-amber-800">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Cashier Audit Trail Protection</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      This staff member is recorded as cashier in <strong>{staffTxCount} sales transactions</strong>.
                      To preserve the cashier audit trail on receipts and shift reports, this account <strong>cannot be permanently deleted</strong>.
                    </p>
                  </div>
                  <p className="text-jenaka-muted text-[11px]">
                    Recommendation: Disable this account so they can no longer log in to the POS register or KDS.
                  </p>
                  <div className="pt-2 flex items-center justify-end gap-2 border-t border-jenaka-border">
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeleteStaffModalOpen(false);
                        setDeletingStaff(null);
                      }}
                      className="px-4 py-2 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-xl font-bold text-jenaka-muted hover:text-jenaka-charcoal transition-colors"
                    >
                      Cancel
                    </button>
                    {deletingStaff.is_active && (
                      <button
                        type="button"
                        onClick={() => {
                          handleToggleStaffActive(deletingStaff);
                          setIsDeleteStaffModalOpen(false);
                          setDeletingStaff(null);
                        }}
                        className="px-4 py-2 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white rounded-xl font-bold transition-colors shadow-xs"
                      >
                        Disable Account
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* SKENARIO B: STAF BELUM PERNAH MEMPROSES TRANSAKSI (AMAN DIHAPUS PERMANEN) */
                <div className="space-y-3">
                  <p className="text-jenaka-charcoal leading-relaxed">
                    Are you sure you want to permanently delete staff account <strong>"{deletingStaff.full_name}"</strong>?
                  </p>
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[11px]">
                    ✓ This account has never processed cashier transactions, so the profile and credentials can be safely deleted from the system.
                  </div>
                  <div className="pt-2 flex items-center justify-end gap-2 border-t border-jenaka-border">
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeleteStaffModalOpen(false);
                        setDeletingStaff(null);
                      }}
                      className="px-4 py-2 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-xl font-bold text-jenaka-muted hover:text-jenaka-charcoal transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDeleteStaff}
                      disabled={isDeleting}
                      className="px-5 py-2 bg-jenaka-red hover:bg-red-700 text-white rounded-xl font-bold transition-colors shadow-xs disabled:opacity-50"
                    >
                      {isDeleting ? "Deleting..." : "Delete Permanently"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 5. QUICK RESTOCK MODAL                                              */}
      {/* =================================================================== */}
      {restockingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl font-sans">
            <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-jenaka-navy">
                <Package className="w-5 h-5 text-jenaka-orange" />
                <h3 className="font-black text-base">Quick Restock Stock</h3>
              </div>
              <button
                onClick={() => setRestockingProduct(null)}
                className="p-1 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-sans">
              <div className="p-3.5 bg-jenaka-bg/50 border border-jenaka-border rounded-xl flex items-center gap-3">
                {getProductImageUrl(restockingProduct) ? (
                  <img
                    src={getProductImageUrl(restockingProduct)!}
                    alt={restockingProduct.product_name}
                    className="w-12 h-12 rounded-xl object-cover border border-jenaka-border shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-white border border-jenaka-border flex items-center justify-center shrink-0">
                    <Coffee className="w-6 h-6 text-jenaka-navy" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="font-extrabold text-sm text-jenaka-navy truncate">
                    {restockingProduct.product_name}
                  </h4>
                  <p className="text-[11px] text-jenaka-muted mt-0.5">
                    Category: {restockingProduct.category?.category_name || "General"}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-[11px] font-medium text-jenaka-muted">Current Stock:</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        (restockingProduct.stock_quantity ?? 0) <= 0
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : (restockingProduct.stock_quantity ?? 0) <= (restockingProduct.low_stock_threshold ?? 5)
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {restockingProduct.stock_quantity ?? 0} units
                    </span>
                  </div>
                </div>
              </div>

              {/* Add Quantity Input & Quick Presets */}
              <div className="space-y-2">
                <label className="block text-jenaka-navy uppercase tracking-wider text-[11px] font-bold">
                  Units to Add (+)
                </label>
                <input
                  type="number"
                  min={1}
                  value={restockAmount}
                  onChange={(e) => setRestockAmount(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full p-2.5 bg-white border border-jenaka-border rounded-xl text-base font-extrabold text-jenaka-navy focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy text-center"
                />

                <div className="flex items-center gap-1.5 pt-1">
                  {[5, 10, 20, 50, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRestockAmount(preset)}
                      className={`flex-1 py-1.5 rounded-lg border text-[11px] font-bold transition-all ${
                        restockAmount === preset
                          ? "bg-jenaka-navy text-white border-jenaka-navy shadow-2xs"
                          : "bg-white border-jenaka-border text-jenaka-charcoal hover:bg-jenaka-bg"
                      }`}
                    >
                      +{preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Calculated Result */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-emerald-900">
                <span className="font-semibold text-[11px]">Resulting Total Stock:</span>
                <span className="font-black text-sm">
                  {(restockingProduct.stock_quantity ?? 0) + Number(restockAmount)} units
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-jenaka-border">
                <button
                  type="button"
                  onClick={() => setRestockingProduct(null)}
                  disabled={isRestocking}
                  className="px-4 py-2 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-xl font-bold text-jenaka-muted hover:text-jenaka-charcoal transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRestock}
                  disabled={isRestocking}
                  className="px-5 py-2 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white rounded-xl font-bold transition-colors shadow-xs flex items-center gap-2 disabled:opacity-50"
                >
                  {isRestocking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Package className="w-4 h-4 text-jenaka-orange" />
                      <span>Confirm Restock</span>
                    </>
                  )}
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
