// Separate service module for the DummyJSON product data source.
// Keeping all network calls here lets us swap the data provider later
// without touching the UI.
export const DUMMYJSON_BASE_URL = 'https://dummyjson.com';

export interface DummyReview {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
}

export interface DummyProduct {
  id: number;
  title: string;
  description: string;
  price: number;
  category: string;
  brand: string;
  rating: number;
  stock: number;
  images: string[];
  thumbnail: string;
  discountPercentage: number;
  sku: string;
  tags: string[];
  reviews: DummyReview[];
  availabilityStatus: string;
  warrantyInformation: string;
  shippingInformation: string;
  returnPolicy: string;
  minimumOrderQuantity: number;
}

export interface DummyCategory {
  slug: string;
  name: string;
  url: string;
}

export interface DummyProductList {
  products: DummyProduct[];
  total: number;
  skip: number;
  limit: number;
}

interface RawProduct {
  id: number;
  title?: string;
  description?: string;
  price?: number;
  category?: string;
  brand?: string;
  rating?: number;
  stock?: number;
  images?: string[];
  thumbnail?: string;
  discountPercentage?: number;
  sku?: string;
  tags?: string[];
  reviews?: DummyReview[];
  availabilityStatus?: string;
  warrantyInformation?: string;
  shippingInformation?: string;
  returnPolicy?: string;
  minimumOrderQuantity?: number;
}

interface RawList {
  products?: RawProduct[];
  total?: number;
  skip?: number;
  limit?: number;
}

function mapProduct(raw: RawProduct): DummyProduct {
  const images = Array.isArray(raw.images) ? raw.images.filter(Boolean) : [];
  const thumbnail = raw.thumbnail || images[0] || '';
  return {
    id: raw.id,
    title: raw.title ?? 'Untitled product',
    description: raw.description ?? '',
    price: typeof raw.price === 'number' ? raw.price : 0,
    category: raw.category ?? 'general',
    brand: raw.brand ?? '',
    rating: typeof raw.rating === 'number' ? raw.rating : 0,
    stock: typeof raw.stock === 'number' ? raw.stock : 0,
    images: images.length ? images : (thumbnail ? [thumbnail] : []),
    thumbnail,
    discountPercentage: typeof raw.discountPercentage === 'number' ? raw.discountPercentage : 0,
    sku: raw.sku ?? '',
    tags: Array.isArray(raw.tags) ? raw.tags.filter(Boolean) : [],
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    availabilityStatus: raw.availabilityStatus ?? '',
    warrantyInformation: raw.warrantyInformation ?? '',
    shippingInformation: raw.shippingInformation ?? '',
    returnPolicy: raw.returnPolicy ?? '',
    minimumOrderQuantity: typeof raw.minimumOrderQuantity === 'number' ? raw.minimumOrderQuantity : 1,
  };
}

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${DUMMYJSON_BASE_URL}${path}`);
  if (!res.ok) throw new Error(`DummyJSON request failed: ${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

// Fetch every product in one call (limit=0), as required.
export async function fetchAllProducts(): Promise<DummyProduct[]> {
  const data = await request<RawList>('/products?limit=0');
  return (data.products ?? []).map(mapProduct);
}

export async function fetchProductById(id: number | string): Promise<DummyProduct> {
  const raw = await request<RawProduct>(`/products/${id}`);
  return mapProduct(raw);
}

export async function fetchCategories(): Promise<DummyCategory[]> {
  const data = await request<DummyCategory[]>('/products/categories');
  return Array.isArray(data) ? data : [];
}

export async function searchProducts(query: string): Promise<DummyProduct[]> {
  const q = encodeURIComponent(query.trim());
  if (!q) return fetchAllProducts();
  const data = await request<RawList>(`/products/search?q=${q}`);
  return (data.products ?? []).map(mapProduct);
}

// Client-side helpers kept here so pages stay thin.
// All selectors use only real API fields — no invented sales or growth numbers.

export function originalPrice(p: DummyProduct): number {
  if (p.discountPercentage <= 0) return p.price;
  return p.price / (1 - p.discountPercentage / 100);
}

// Flash sale = products with a real API discount, biggest discount first.
export function getFlashSaleProducts(products: DummyProduct[], minDiscount = 8): DummyProduct[] {
  return products
    .filter((p) => p.discountPercentage >= minDiscount && p.stock > 0)
    .sort((a, b) => b.discountPercentage - a.discountPercentage);
}

// "Trending / growing" = highest rated products (rating is the only live
// popularity signal DummyJSON gives; reviews count is included when present).
export function getTrendingProducts(products: DummyProduct[], limit = 10): DummyProduct[] {
  return [...products]
    .filter((p) => p.stock > 0)
    .sort((a, b) => b.rating - a.rating || b.reviews.length - a.reviews.length || b.discountPercentage - a.discountPercentage)
    .slice(0, limit);
}

export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'discount';

export function sortProducts(products: DummyProduct[], sort: SortKey): DummyProduct[] {
  const list = [...products];
  switch (sort) {
    case 'price-asc': return list.sort((a, b) => a.price - b.price);
    case 'price-desc': return list.sort((a, b) => b.price - a.price);
    case 'rating': return list.sort((a, b) => b.rating - a.rating);
    case 'discount': return list.sort((a, b) => b.discountPercentage - a.discountPercentage);
    default: return list;
  }
}
export function filterByCategory(products: DummyProduct[], category: string): DummyProduct[] {
  if (category === 'all') return products;
  return products.filter((p) => p.category === category);
}

export function filterBySearch(products: DummyProduct[], query: string): DummyProduct[] {
  const q = query.trim().toLowerCase();
  if (!q) return products;
  return products.filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q),
  );
}
