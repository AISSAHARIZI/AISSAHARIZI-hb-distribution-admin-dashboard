import { createClient } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin-shell'
import { SettingsForm } from '@/components/settings-form'

export default async function SettingsPage() {
  const supabase = await createClient()
  const [{ data: { user } }, result] = await Promise.all([supabase.auth.getUser(), supabase.from('site_settings').select('*').eq('id', 1).maybeSingle()])
  return <AdminShell email={user?.email ?? ''}><SettingsForm settings={result.data} /></AdminShell>
}
