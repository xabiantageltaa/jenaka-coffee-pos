/**
 * Helper untuk mendeteksi apakah suatu produk termasuk kategori Makanan / Snack
 * sehingga dapat menyesuaikan kustomisasi (tanpa level gula & es) pada POS, KDS, dan Struk.
 */

const FOOD_SNACK_KEYWORDS = [
  "french fries",
  "crispy enoki",
  "onion rings",
  "mix platter",
  "cheese cake",
  "pisang ganduik",
  "jenaka rice bowl",
  "rice bowl",
  "ricebowl",
  "cheasy chicken mac",
  "cheesy chicken mac",
  "chicken mac",
  "jenaka ramen",
  "ramen",
  "jenaka spaghetti",
  "spaghetti",
  "ayam sambal matah",
  "ayam sambalmatah",
  "ayam black pepper",
  "ayam blackpepper",
];

export function isFoodOrSnack(product?: {
  product_name?: string;
  category?: { category_name?: string } | null;
  category_name?: string;
}): boolean {
  if (!product) return false;

  // Cek berdasarkan nama kategori jika tersedia
  const catName =
    product.category?.category_name?.toLowerCase().trim() ||
    product.category_name?.toLowerCase().trim() ||
    "";

  if (
    catName.includes("snack") ||
    catName.includes("food") ||
    catName.includes("makan") ||
    catName.includes("camilan")
  ) {
    return true;
  }

  // Fallback cek berdasarkan nama produk
  if (product.product_name) {
    const prodName = product.product_name.toLowerCase().trim();
    return FOOD_SNACK_KEYWORDS.some((keyword) => prodName.includes(keyword));
  }

  return false;
}
