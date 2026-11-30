export type UserRole = "ADMIN" | "CASHIER" | "BARISTA";

export interface UserProfile {
  id: string; // references auth.users.id
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  category_id: string;
  category_name: string;
  description?: string | null;
}

export interface Product {
  product_id: string;
  category_id: string;
  product_name: string;
  description?: string | null;
  image_url?: string | null;
  price_regular: number;
  price_large: number;
  is_regular_only: boolean;
  is_available: boolean;
  track_stock?: boolean;
  stock_quantity?: number;
  low_stock_threshold?: number;
  category?: Category;
}

export type OrderType = "DINE_IN" | "TAKEAWAY";
export type PaymentMethod = "CASH" | "QRIS";
export type TransactionStatus = "PAID" | "CANCELLED";

export type ItemSize = "REGULAR" | "LARGE";
export type SugarLevel = "100%" | "50%" | "0%";
export type IceLevel = "NORMAL" | "LESS" | "EXTRA";
export type ItemStatus = "PENDING" | "IN_PROGRESS" | "READY";

export interface TransactionItem {
  item_id: string;
  transaction_id: string;
  product_id: string;
  size: ItemSize;
  sugar_level: SugarLevel;
  ice_level: IceLevel;
  special_notes?: string | null;
  quantity: number;
  unit_price: number;
  subtotal_price: number;
  item_status: ItemStatus;
  updated_at: string;
  product?: Product;
}

export interface Transaction {
  transaction_id: string;
  cashier_id: string;
  ticket_number: string;
  customer_name: string;
  order_type: OrderType;
  subtotal: number;
  tax_amount: number;
  grand_total: number;
  payment_method: PaymentMethod;
  cash_received: number;
  change_given: number;
  transaction_status: TransactionStatus;
  created_at: string;
  items?: TransactionItem[];
  cashier?: UserProfile;
}

export interface CartItem {
  id: string; // unique client id
  product: Product;
  size: ItemSize;
  sugar_level: SugarLevel;
  ice_level: IceLevel;
  special_notes: string;
  quantity: number;
  unit_price: number;
  subtotal_price: number;
}
