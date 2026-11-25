/**
 * Helper utilitas pemetaan gambar menu Jenaka Coffee.
 * Menyediakan fallback cerdas antara kolom database (image_url)
 * dan file fisik di folder public/images/menu/.
 */

const PRODUCT_IMAGE_MAP: Record<string, string> = {
  // Coffee Category (Sesuai file fisik yang diupload)
  "americano": "/images/menu/americano.png",
  "jenaka coffee": "/images/menu/jenaka-coffe.png",
  "jenaka aren": "/images/menu/jenaka-aren.png",
  "coffee latte": "/images/menu/coffee-latte.png",
  "butterscotch coffee": "/images/menu/butterscotch-coffee.png",
  "hazelnut coffee": "/images/menu/hazelnut-coffee.png",
  "cappuccino latte": "/images/menu/cappucino-latte.png",
  "cappucino latte": "/images/menu/cappucino-latte.png",
  "caramel coffee": "/images/menu/caramel-coffee.png",
  "pandan coffee": "/images/menu/pandan-latte.png",
  "pandan latte": "/images/menu/pandan-latte.png",

  // Non-Coffee & Signature Shake (Sesuai file fisik yang diupload)
  "matcha latte": "/images/menu/matcha-latte.png",
  "matcha": "/images/menu/matcha-latte.png",
  "pink rush": "/images/menu/pink-rush.png",
  "green rush": "/images/menu/green-rush.png",
  "rush berry": "/images/menu/rush-berry.png",
  "dark choco": "/images/menu/dark-choco.png",
  "dark chocolate": "/images/menu/dark-choco.png",
  "choco hazel": "/images/menu/choco-hazel.png",
  "choco hazelnut": "/images/menu/choco-hazel.png",
  "chocolate hazelnut": "/images/menu/choco-hazel.png",

  // Tea & Soda Category (Sesuai file fisik yang diupload)
  "lemon tea": "/images/menu/lemon-tea.png",
  "iced lemon tea": "/images/menu/lemon-tea.png",
  "red hell": "/images/menu/red-hell.png",
  "red hell soda": "/images/menu/red-hell.png",
  "green chill": "/images/menu/green-chill.png",
  "green chill soda": "/images/menu/green-chill.png",

  // Snack Category (Sesuai file fisik yang diupload)
  "french fries": "/images/menu/french-fries.png",
  "crispy enoki": "/images/menu/crispy-enoki.png",
  "onion rings": "/images/menu/onion-rings.png",
  "mix platter": "/images/menu/mix-platter.png",
  "cheese cake": "/images/menu/cheese-cake.png",
  "pisang ganduik": "/images/menu/pisang-ganduik.png",

  // Food Category (Sesuai file fisik yang diupload)
  "jenaka rice bowl": "/images/menu/ricebowl.png",
  "rice bowl": "/images/menu/ricebowl.png",
  "ricebowl": "/images/menu/ricebowl.png",
  "cheasy chicken mac": "/images/menu/cheesy-chicken-mac.png",
  "cheesy chicken mac": "/images/menu/cheesy-chicken-mac.png",
  "chicken mac": "/images/menu/cheesy-chicken-mac.png",
  "jenaka ramen": "/images/menu/jenaka-ramen.png",
  "ramen": "/images/menu/jenaka-ramen.png",
  "jenaka spaghetti": "/images/menu/jenaka-spaghetti.png",
  "spaghetti": "/images/menu/jenaka-spaghetti.png",
  "ayam sambal matah": "/images/menu/ayam-sambalmatah.png",
  "ayam sambalmatah": "/images/menu/ayam-sambalmatah.png",
  "ayam black pepper": "/images/menu/ayam-blackpepper.png",
  "ayam blackpepper": "/images/menu/ayam-blackpepper.png",
};

/**
 * Mendapatkan URL gambar produk dengan prioritas:
 * 1. image_url dari database (jika ada)
 * 2. Pemetaan file lokal di public/images/menu/
 * 3. null (fallback ke ikon cangkir kopi Jenaka Coffee)
 */
export function getProductImageUrl(product?: {
  product_name?: string;
  image_url?: string | null;
}): string | null {
  if (!product) return null;
  if (product.image_url && product.image_url.trim() !== "") {
    return product.image_url;
  }

  if (product.product_name) {
    const key = product.product_name.toLowerCase().trim();
    if (PRODUCT_IMAGE_MAP[key]) {
      return PRODUCT_IMAGE_MAP[key];
    }
  }

  return null;
}
