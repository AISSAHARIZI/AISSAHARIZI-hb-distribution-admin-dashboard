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

type Table<Row> = {
  Row: Row
  Insert: Partial<Row>
  Update: Partial<Row>
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      orders: Table<OrderRow>
      products: Table<{ id: string; name_fr: string; stock_qty: number; price: number; is_active: boolean; created_at: string }>
      categories: Table<{ id: string; name_fr: string; name_ar: string | null; slug: string; is_active: boolean }>
    }
    Views: Record<string, never>
    Functions: { is_admin: { Args: Record<string, never>; Returns: boolean } }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
