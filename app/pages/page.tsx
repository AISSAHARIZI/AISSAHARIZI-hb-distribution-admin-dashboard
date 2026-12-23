import { createClient } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin-shell'
import { PagesManager } from '@/components/pages-manager'

export default async function PagesPage() {
  const supabase = await createClient()
  const [{ data: { user } }, result] = await Promise.all([supabase.auth.getUser(), supabase.from('landing_pages').select('*').order('slug').limit(1000)])
  return <AdminShell email={user?.email ?? ''}><PagesManager pages={result.data ?? []} storeUrl={process.env.NEXT_PUBLIC_STORE_URL ?? ''} /></AdminShell>
}
