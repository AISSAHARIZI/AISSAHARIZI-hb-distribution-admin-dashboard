import { createClient } from '@/lib/supabase/server'
import { SectionPage } from '@/components/section-page'

export default async function ProductsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return <SectionPage section="products" email={user?.email ?? ''} />
}
