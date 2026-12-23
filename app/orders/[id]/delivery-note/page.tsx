import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DeliveryNoteDocument } from '@/components/delivery-note-document'

export default async function DeliveryNotePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ hidePrices?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const supabase = await createClient()
  const [order, items, note, settings] = await Promise.all([
    supabase.from('orders').select('*').eq('id', id).maybeSingle(),
    supabase.from('order_items').select('*').eq('order_id', id),
    supabase.from('delivery_notes').select('number,issued_at').eq('order_id', id).maybeSingle(),
    supabase.from('site_settings').select('company_name,phone,email,address,logo_url,currency,legal_info,document_footer').eq('id', 1).maybeSingle(),
  ])
  if (!order.data || !note.data || items.error) notFound()
  return <DeliveryNoteDocument order={order.data} items={items.data ?? []} note={note.data} settings={settings.data} hidePrices={query.hidePrices === '1'} />
}
