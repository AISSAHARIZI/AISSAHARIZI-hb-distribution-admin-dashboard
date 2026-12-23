import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin-shell'
import { ProductEditor } from '@/components/product-editor'

export default async function NewProductPage() {
  const supabase = await createClient()
  const [{ data: { user } }, categoryResult] = await Promise.all([supabase.auth.getUser(), supabase.from('categories').select('*').order('sort_order')])
  if (categoryResult.error) notFound()
  return <AdminShell email={user?.email ?? ''}><ProductEditor product={null} categories={categoryResult.data ?? []} initialImages={[]} /></AdminShell>
}
