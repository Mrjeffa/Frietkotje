export interface Category {
  id: string
  name: string
  sort_order: number
  created_at: string
}

export interface ProductVariant {
  id: string
  product_id: string
  name: string
  price: number
  sort_order: number
}

export interface ProductOption {
  id: string
  product_id: string
  name: string
  price: number
  sort_order: number
}

export interface Product {
  id: string
  category_id: string | null
  name: string
  description: string | null
  image_url: string | null
  base_price: number
  is_available: boolean
  sort_order: number
  created_at: string
  updated_at: string
  variants?: ProductVariant[]
  options?: ProductOption[]
}

export interface OpeningHours {
  id: string
  day_of_week: number
  is_open: boolean
  open_time: string | null
  close_time: string | null
}

export interface SpecialDay {
  id: string
  date: string
  is_closed: boolean
  reason: string | null
  open_time: string | null
  close_time: string | null
}

export interface Order {
  id: string
  order_number: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  pickup_time: string
  payment_method: 'ideal' | 'cash'
  payment_status: 'pending' | 'paid' | 'failed' | 'cancelled'
  mollie_payment_id: string | null
  order_status: 'new' | 'processing' | 'ready' | 'picked_up' | 'cancelled'
  customer_notes: string | null
  total_amount: number
  created_at: string
  updated_at: string
  order_items?: OrderItem[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string | null
  product_name: string
  variant_name: string | null
  options: { name: string; price: number }[]
  unit_price: number
  quantity: number
  subtotal: number
}

export interface CartItem {
  cartId: string
  productId: string
  productName: string
  variantId?: string
  variantName?: string
  selectedOptions: { id: string; name: string; price: number }[]
  unitPrice: number
  quantity: number
  subtotal: number
}

export type Settings = Record<string, string>
export type OrderStatus = Order['order_status']
export type PaymentMethod = Order['payment_method']

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Nieuw',
  processing: 'In behandeling',
  ready: 'Klaar om af te halen',
  picked_up: 'Opgehaald',
  cancelled: 'Geannuleerd',
}

export const DAY_NAMES = ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag']
