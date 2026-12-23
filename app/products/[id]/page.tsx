import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin-shell'
import { ProductEditor } from '@/components/product-editor'

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const [{ data: { user } }, productResult, categoryResult, imageResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('products').select('*').eq('id', id).maybeSingle(),
    supabase.from('categories').select('*').order('sort_order'),
    supabase.from('product_images').select('*').eq('product_id', id).order('sort_order'),
  ])
  if (!productResult.data || categoryResult.error || imageResult.error) notFound()
  return <AdminShell email={user?.email ?? ''}><ProductEditor product={productResult.data} categories={categoryResult.data ?? []} initialImages={imageResult.data ?? []} /></AdminShell>
}
