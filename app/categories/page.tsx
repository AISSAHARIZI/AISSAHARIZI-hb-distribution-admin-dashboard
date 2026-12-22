import { createClient } from '@/lib/supabase/server'
import { SectionPage } from '@/components/section-page'

export default async function CategoriesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return <SectionPage section="categories" email={user?.email ?? ''} />
}
