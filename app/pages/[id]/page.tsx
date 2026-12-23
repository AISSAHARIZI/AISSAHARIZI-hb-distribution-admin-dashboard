import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin-shell'
import { LandingPageEditor } from '@/components/landing-page-editor'

export default async function EditLandingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const [{ data: { user } }, pageResult, products, categories] = await Promise.all([supabase.auth.getUser(), supabase.from('landing_pages').select('*').eq('id', id).maybeSingle(), supabase.from('products').select('*').order('name_fr').limit(1000), supabase.from('categories').select('*').order('sort_order')])
  if (!pageResult.data || products.error || categories.error) notFound()
  return <AdminShell email={user?.email ?? ''}><LandingPageEditor page={pageResult.data} products={products.data ?? []} categories={categories.data ?? []} storeUrl={process.env.NEXT_PUBLIC_STORE_URL ?? ''} /></AdminShell>
}
