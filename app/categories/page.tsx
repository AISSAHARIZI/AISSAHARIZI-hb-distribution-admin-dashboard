import { createClient } from '@/lib/supabase/server'
import { CategoriesManager } from '@/components/categories-manager'
import { AdminShell } from '@/components/admin-shell'

export default async function CategoriesPage() {
  const supabase = await createClient()
  const [{ data: { user } }, result] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('categories').select('*').order('sort_order'),
  ])
  return <AdminShell email={user?.email ?? ''}><CategoriesManager initialCategories={result.data ?? []} /></AdminShell>
}
