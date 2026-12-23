import { AdminShell } from '@/components/admin-shell'
import { DashboardOverview } from '@/components/dashboard-overview'
import { createClient } from '@/lib/supabase/server'
import type { OrderRow } from '@/lib/database.types'

export const dynamic = 'force-dynamic'

function getDayStart() {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return now.toISOString()
}

function getMonthStart() {
  const now = new Date()
  now.setDate(1)
  now.setHours(0, 0, 0, 0)
  return now.toISOString()
}

function getThirtyDaysAgo() {
  const date = new Date()
  date.setDate(date.getDate() - 29)
  date.setHours(0, 0, 0, 0)
  return date
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const thirtyDaysAgo = getThirtyDaysAgo()
  const [todayResult, newResult, revenueResult, stockResult, recentResult, chartResult, authResult] = await Promise.all([
    supabase.from('orders').select('id', { count: 'exact', head: true }).gte('created_at', getDayStart()),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('orders').select('total_amount').neq('status', 'cancelled').gte('created_at', getMonthStart()),
    supabase.from('products').select('id').eq('is_active', true).lte('stock_qty', 5),
    supabase.from('orders').select('id,order_number,customer_name,phone,wilaya,address,notes,status,total_amount,total_quantity,total_area_m2,created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('orders').select('created_at').neq('status', 'cancelled').gte('created_at', thirtyDaysAgo.toISOString()),
    supabase.auth.getUser(),
  ])
  const anyError = [todayResult.error, newResult.error, revenueResult.error, stockResult.error, recentResult.error, chartResult.error].some(Boolean)
  const recentOrders = (recentResult.data ?? []) as OrderRow[]
  const monthlyRevenue = revenueResult.data?.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0) ?? null
  const counts = new Map<string, number>()
  for (const order of chartResult.data ?? []) {
    const key = new Date(order.created_at).toISOString().slice(0, 10)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const chart = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(thirtyDaysAgo)
    date.setDate(date.getDate() + index)
    return { label: date.toISOString().slice(5, 10), count: counts.get(date.toISOString().slice(0, 10)) ?? 0 }
  })

  return <AdminShell email={authResult.data.user?.email ?? ''}>
    <DashboardOverview
      todayOrders={todayResult.error ? null : todayResult.count ?? 0}
      newOrders={newResult.error ? null : newResult.count ?? 0}
      monthlyRevenue={revenueResult.error ? null : monthlyRevenue}
      lowStock={stockResult.error ? null : stockResult.data?.length ?? 0}
      recentOrders={recentOrders}
      chart={chart}
      dataUnavailable={anyError}
    />
  </AdminShell>
}
