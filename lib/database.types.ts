export type OrderStatus = 'new' | 'confirmed' | 'preparing' | 'delivered' | 'cancelled'

export type OrderRow = {
  id: string
  order_number: string
  customer_name: string
  phone: string
  wilaya: string | null
  address: string | null
  notes: string | null
  status: OrderStatus
  total_amount: number
  total_quantity: number
  total_area_m2: number
  created_at: string
}

export type CategoryRow = {
  id: string
  name_fr: string
  name_ar: string | null
  slug: string
  image_url: string | null
  sort_order: number
  is_active: boolean
  created_at: string
}

export type ProductRow = {
  id: string
  category_id: string | null
  name_fr: string
  name_ar: string | null
  slug: string
  description_fr: string | null
  description_ar: string | null
  sku: string | null
  price: number
  old_price: number | null
  unit: string
  coverage_m2: number | null
  stock_qty: number
  is_active: boolean
  is_featured: boolean
  show_on_home: boolean
  include_in_calculator: boolean
  calc_type: string
  calc_family: string | null
  width_cm: number | null
  length_cm: number | null
  thickness_mm: number | null
  yield_m2: number | null
  default_gap_cm: number | null
  created_at: string
  updated_at: string
}

export type ProductImageRow = {
  id: string
  product_id: string
  url: string
  storage_path: string | null
  sort_order: number
  is_primary: boolean
}

export type OrderItemRow = {
  id: string
  order_id: string
  product_id: string | null
  product_name_snapshot: string
  unit_price_snapshot: number
  area_per_unit_snapshot: number
  quantity: number
  line_total: number | null
  area_m2: number | null
  sku_snapshot: string | null
  unit_snapshot: string | null
}

export type LandingPageRow = {
  id: string
  slug: string
  title: string
  hero_title_fr: string | null
  hero_title_ar: string | null
  hero_subtitle_fr: string | null
  hero_subtitle_ar: string | null
  hero_image_url: string | null
  sections: unknown
  product_ids: string[]
  is_published: boolean
  created_at: string
  updated_at: string
}

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      admins: Table<{ user_id: string; created_at: string }>
      categories: Table<CategoryRow, Omit<CategoryRow, 'id' | 'created_at'> & { id?: string; created_at?: string }>
      products: Table<ProductRow, Omit<ProductRow, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string }>
      product_images: Table<ProductImageRow, Omit<ProductImageRow, 'id'> & { id?: string }>
      orders: Table<OrderRow>
      order_items: Table<OrderItemRow, Partial<OrderItemRow>, Partial<OrderItemRow>>
      delivery_notes: Table<{ id: string; number: string; order_id: string; issued_at: string; delivered_at: string | null; status: string }>
      landing_pages: Table<LandingPageRow>
      site_settings: Table<{ id: number; company_name: string; whatsapp_number: string | null; phone: string | null; email: string | null; address: string | null; logo_url: string | null; currency: string; default_waste_percent: number; legal_info: unknown; document_footer: string | null; social_links: unknown; updated_at: string }>
    }
    Views: Record<string, never>
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean }
      create_order: { Args: { p_address: string; p_customer_name: string; p_items: unknown; p_notes: string; p_phone: string; p_wilaya: string }; Returns: unknown }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
