import { createClient } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin-shell'
import { LandingPageEditor } from '@/components/landing-page-editor'

export default async function NewLandingPage() {
  const supabase = await createClient()
  const [{ data: { user } }, products, categories] = await Promise.all([supabase.auth.getUser(), supabase.from('products').select('*').order('name_fr').limit(1000), supabase.from('categories').select('*').order('sort_order')])
  return <AdminShell email={user?.email ?? ''}><LandingPageEditor page={null} products={products.data ?? []} categories={categories.data ?? []} storeUrl={process.env.NEXT_PUBLIC_STORE_URL ?? ''} /></AdminShell>
}
