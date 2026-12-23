import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin-shell'
import { OrderDetail } from '@/components/order-detail'

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const [{ data: { user } }, orderResult, itemResult, productResult, settingsResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('orders').select('*').eq('id', id).maybeSingle(),
    supabase.from('order_items').select('*').eq('order_id', id),
    supabase.from('products').select('*').order('name_fr'),
    supabase.from('site_settings').select('company_name,phone,email,address,logo_url,currency,legal_info,document_footer').eq('id', 1).maybeSingle(),
  ])
  if (!orderResult.data || itemResult.error || productResult.error) notFound()
  return <AdminShell email={user?.email ?? ''}><OrderDetail order={orderResult.data} items={itemResult.data ?? []} products={productResult.data ?? []} settings={settingsResult.data} /></AdminShell>
}
