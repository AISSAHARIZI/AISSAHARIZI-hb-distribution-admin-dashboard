import { createClient } from '@/lib/supabase/server'
import { SectionPage } from '@/components/section-page'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return <SectionPage section="settings" email={user?.email ?? ''} />
}
