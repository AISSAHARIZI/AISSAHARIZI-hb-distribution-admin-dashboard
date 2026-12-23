import { createClient } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin-shell'
import { OrdersManager } from '@/components/orders-manager'

export default async function OrdersPage() {
  const supabase = await createClient()
  const [{ data: { user } }, result] = await Promise.all([supabase.auth.getUser(), supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(1000)])
  return <AdminShell email={user?.email ?? ''}><OrdersManager orders={result.data ?? []} /></AdminShell>
}
