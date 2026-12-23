import { createClient } from '@/lib/supabase/server'
import { ProductsManager } from '@/components/products-manager'
import { AdminShell } from '@/components/admin-shell'

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter } = await searchParams
  const supabase = await createClient()
  const [{ data: { user } }, productResult, categoryResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('products').select('*').order('name_fr').limit(1000),
    supabase.from('categories').select('*').order('sort_order'),
  ])
  return <AdminShell email={user?.email ?? ''}><ProductsManager products={productResult.data ?? []} categories={categoryResult.data ?? []} initialStockFilter={filter === 'low-stock' ? 'low' : 'all'} /></AdminShell>
}
