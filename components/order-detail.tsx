'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ExternalLink, Printer, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { OrderItemRow, OrderRow, ProductRow } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/client'
import { amountInFrenchWords } from '@/lib/french-number'

const statuses = ['new', 'confirmed', 'preparing', 'delivered', 'cancelled'] as const
const statusLabels: Record<string, string> = { new: 'Nouvelle', confirmed: 'Confirmée', preparing: 'En préparation', delivered: 'Livrée', cancelled: 'Annulée' }
const nextStatuses: Record<string, typeof statuses[number][]> = { new: ['new', 'confirmed', 'cancelled'], confirmed: ['confirmed', 'preparing', 'cancelled'], preparing: ['preparing', 'delivered', 'cancelled'], delivered: ['delivered'], cancelled: ['cancelled'] }

export function OrderDetail({ order, items: initialItems, products, settings }: { order: OrderRow; items: OrderItemRow[]; products: ProductRow[]; settings: { company_name: string; phone: string | null; email: string | null; address: string | null; logo_url: string | null; currency: string; legal_info: unknown; document_footer: string | null } | null }) {
  const router = useRouter()
  const [items, setItems] = useState(initialItems)
  const [status, setStatus] = useState(order.status)
  const [saving, setSaving] = useState(false)
  const [addProduct, setAddProduct] = useState('')
  const [addQuantity, setAddQuantity] = useState('1')
  const [addPrice, setAddPrice] = useState('')
  const [addArea, setAddArea] = useState('0')
  const [hidePrices, setHidePrices] = useState(false)
  const [issuingNote, setIssuingNote] = useState(false)
  useEffect(() => setItems(initialItems), [initialItems])
  useEffect(() => setStatus(order.status), [order.status])
  const total = Number(order.total_amount).toLocaleString('fr-DZ', { maximumFractionDigits: 2 })
  const whatsAppPhone = order.phone.replace(/\D/g, '')
  const whatsAppText = encodeURIComponent(`Bonjour ${order.customer_name}, concernant votre commande ${order.order_number} d’un montant de ${total} ${settings?.currency ?? 'DA'}.`)

  async function changeStatus(nextStatus: typeof statuses[number]) {
    setStatus(nextStatus); setSaving(true)
    const { error } = await createClient().from('orders').update({ status: nextStatus }).eq('id', order.id)
    setSaving(false)
    if (error) { setStatus(order.status); toast.error('Le statut n’a pas pu être modifié.'); return }
    toast.success('Statut de la commande mis à jour.'); router.refresh()
  }

  async function issueDeliveryNote() {
    if (issuingNote) return
    setIssuingNote(true)
    const supabase = createClient()
    const existing = await supabase.from('delivery_notes').select('id').eq('order_id', order.id).maybeSingle()
    if (existing.error) { setIssuingNote(false); toast.error('Impossible de vérifier le bon de livraison.'); return }
    let noteId = existing.data?.id
    if (!noteId) {
      const created = await supabase.from('delivery_notes').insert({ order_id: order.id, status: 'issued' }).select('id').single()
      if (created.error) { setIssuingNote(false); toast.error('Le bon de livraison n’a pas pu être créé.'); return }
      noteId = created.data.id
    }
    router.push(`/orders/${order.id}/delivery-note?hidePrices=${hidePrices ? '1' : '0'}`)
    setIssuingNote(false)
  }

  async function saveItem(item: OrderItemRow) {
    if (!Number.isFinite(Number(item.quantity)) || Number(item.quantity) <= 0 || !Number.isFinite(Number(item.unit_price_snapshot)) || Number(item.unit_price_snapshot) < 0) { toast.error('La quantité doit être positive et le prix non négatif.'); return }
    const { error } = await createClient().from('order_items').update({ quantity: Number(item.quantity), unit_price_snapshot: Number(item.unit_price_snapshot) }).eq('id', item.id).eq('order_id', order.id)
    if (error) { toast.error('La ligne n’a pas pu être enregistrée.'); return }
    toast.success('Ligne enregistrée. Les totaux sont recalculés par la base de données.'); router.refresh()
  }

  async function removeItem(item: OrderItemRow) {
    if (!window.confirm(`Retirer « ${item.product_name_snapshot} » de la commande ?`)) return
    const { error } = await createClient().from('order_items').delete().eq('id', item.id).eq('order_id', order.id)
    if (error) { toast.error('Impossible de supprimer cette ligne.'); return }
    setItems((current) => current.filter((row) => row.id !== item.id)); toast.success('Article retiré.'); router.refresh()
  }

  async function addLine() {
    const product = products.find((row) => row.id === addProduct)
    const quantity = Number(addQuantity), price = Number(addPrice), area = Number(addArea)
    if (!product || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0 || !Number.isFinite(area) || area < 0) { toast.error('Vérifiez l’article, la quantité, le prix et la surface.'); return }
    const { error } = await createClient().from('order_items').insert({ order_id: order.id, product_id: product.id, product_name_snapshot: product.name_fr, sku_snapshot: product.sku, unit_snapshot: product.unit, unit_price_snapshot: price, area_per_unit_snapshot: area, quantity })
    if (error) { toast.error('Impossible d’ajouter cet article.'); return }
    setAddProduct(''); setAddPrice(''); setAddQuantity('1'); setAddArea('0'); toast.success('Article ajouté. Les totaux seront recalculés.'); router.refresh()
  }

  return <>
    <div className="page-heading"><div><Link className="back-link" href="/orders"><ArrowLeft aria-hidden="true" /> Retour aux commandes</Link><p className="eyebrow">Commande client</p><h1>{order.order_number}</h1><p>Créée le {new Date(order.created_at).toLocaleString('fr-DZ')}</p></div><div className="document-actions"><label className="print-option"><input type="checkbox" checked={hidePrices} onChange={(event) => setHidePrices(event.target.checked)} /> Sans prix</label><button className="button-secondary" type="button" onClick={() => window.print()}><Printer /> Bon de commande</button><button className="button-primary" type="button" disabled={issuingNote} onClick={() => void issueDeliveryNote()}><Printer /> {issuingNote ? 'Préparation…' : 'Bon de livraison'}</button></div></div>
    <div className="order-detail-grid"><div className="order-main-column"><section className="panel editor-panel"><div className="panel-header"><div><h2>Articles commandés</h2><p>{items.length} ligne{items.length === 1 ? '' : 's'} · total mis à jour automatiquement par le déclencheur de base</p></div></div><div className="table-wrap"><table className="data-table"><thead><tr><th>Désignation</th><th>Qté</th><th>Prix unitaire</th><th>Total ligne</th><th></th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td className="customer-cell"><strong>{item.product_name_snapshot}</strong><span>{item.sku_snapshot || item.unit_snapshot || ''}</span></td><td><input className="compact-input" type="number" min="0.01" step="0.01" value={item.quantity} onChange={(event) => setItems((current) => current.map((row) => row.id === item.id ? { ...row, quantity: Number(event.target.value) } : row))} aria-label={`Quantité pour ${item.product_name_snapshot}`} /></td><td><input className="compact-input" type="number" min="0" step="0.01" value={item.unit_price_snapshot} onChange={(event) => setItems((current) => current.map((row) => row.id === item.id ? { ...row, unit_price_snapshot: Number(event.target.value) } : row))} aria-label={`Prix unitaire pour ${item.product_name_snapshot}`} /> DA</td><td>{Number(item.line_total ?? Number(item.quantity) * Number(item.unit_price_snapshot)).toLocaleString('fr-DZ')} DA</td><td><div className="row-actions"><button className="icon-button" type="button" aria-label={`Enregistrer ${item.product_name_snapshot}`} onClick={() => void saveItem(item)}><Save /></button><button className="icon-button danger-action" type="button" aria-label={`Supprimer ${item.product_name_snapshot}`} onClick={() => void removeItem(item)}><Trash2 /></button></div></td></tr>)}{items.length === 0 && <tr><td colSpan={5} className="empty-state">Aucun article associé à cette commande.</td></tr>}</tbody></table></div><div className="order-totals"><span>Quantité totale <strong>{Number(order.total_quantity).toLocaleString('fr-DZ')}</strong></span><span>Surface totale <strong>{Number(order.total_area_m2).toLocaleString('fr-DZ')} m²</strong></span><span>Montant total <strong>{total} {settings?.currency ?? 'DA'}</strong></span></div><div className="add-order-item"><strong>Ajouter un article</strong><div className="manager-toolbar"><select aria-label="Produit à ajouter" value={addProduct} onChange={(event) => { const product = products.find((row) => row.id === event.target.value); setAddProduct(event.target.value); setAddPrice(product ? String(product.price) : ''); setAddArea(product?.coverage_m2 ? String(product.coverage_m2) : '0') }}><option value="">Choisir un produit</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name_fr}</option>)}</select><input aria-label="Quantité à ajouter" type="number" min="0.01" step="0.01" value={addQuantity} onChange={(event) => setAddQuantity(event.target.value)} /><input aria-label="Prix à ajouter" type="number" min="0" step="0.01" value={addPrice} onChange={(event) => setAddPrice(event.target.value)} placeholder="Prix unitaire" /><input aria-label="Surface par unité à ajouter" type="number" min="0" step="0.01" value={addArea} onChange={(event) => setAddArea(event.target.value)} placeholder="m² / unité" /><button className="button-primary" type="button" onClick={() => void addLine()}><Plus /> Ajouter</button></div></div></section></div>
      <aside className="order-side-column"><section className="panel editor-panel"><div className="panel-header"><div><h2>Client</h2><p>Coordonnées enregistrées sur la commande</p></div></div><dl className="customer-details"><dt>Nom</dt><dd>{order.customer_name}</dd><dt>Téléphone</dt><dd>{order.phone}</dd><dt>Wilaya</dt><dd>{order.wilaya || '—'}</dd><dt>Adresse</dt><dd>{order.address || '—'}</dd><dt>Notes internes</dt><dd>{order.notes || 'Aucune note'}</dd></dl><a className="button-secondary whatsapp-button" href={`https://wa.me/${whatsAppPhone}?text=${whatsAppText}`} target="_blank" rel="noreferrer"><ExternalLink /> WhatsApp client</a></section><section className="panel editor-panel"><div className="panel-header"><div><h2>Suivi</h2><p>Avancement de la commande</p></div></div><label className="field-stack">Statut<select value={status} onChange={(event) => void changeStatus(event.target.value as typeof statuses[number])} disabled={saving}>{nextStatuses[status].map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}</select></label><div className="status-stepper">{statuses.filter((value) => value !== 'cancelled').map((value, index) => <div className={`status-step ${statuses.indexOf(status) >= index ? 'is-complete' : ''}`} key={value}><span>{index + 1}</span><strong>{statusLabels[value]}</strong></div>)}</div></section></aside>
    </div>
    <section className="print-document"><header><div className="print-company">{settings?.logo_url && <img src={settings.logo_url} alt="Logo de l’entreprise" />}<div><h2>{settings?.company_name ?? 'HB Distribution'}</h2><p>{settings?.address ?? ''}</p><p>{settings?.phone ?? ''} {settings?.email ?? ''}</p></div></div><div><h1>Bon de commande</h1><p>{order.order_number}</p><p>{new Date(order.created_at).toLocaleDateString('fr-DZ')}</p></div></header><section className="print-customer"><strong>Client</strong><span>{order.customer_name}</span><span>{order.phone}</span><span>{order.wilaya ?? ''} {order.address ?? ''}</span></section><table><thead><tr><th>Désignation</th><th>Quantité</th>{!hidePrices && <><th>Prix unitaire</th><th>Total</th></>}</tr></thead><tbody>{items.map((item) => <tr key={item.id}><td>{item.product_name_snapshot}</td><td>{Number(item.quantity)}</td>{!hidePrices && <><td>{Number(item.unit_price_snapshot).toLocaleString('fr-DZ')} DA</td><td>{Number(item.line_total ?? 0).toLocaleString('fr-DZ')} DA</td></>}</tr>)}</tbody></table><div className="print-totals"><p>Quantité totale : {Number(order.total_quantity).toLocaleString('fr-DZ')}</p><p>Surface totale : {Number(order.total_area_m2).toLocaleString('fr-DZ')} m²</p>{!hidePrices && <p>Total : {total} {settings?.currency ?? 'DA'}</p>}</div><p className="print-amount-words">Arrêté le présent document à la somme de {amountInFrenchWords(Number(order.total_amount))}.</p><footer><p>{settings?.document_footer ?? ''}</p><div><span>Client</span><span>HB Distribution</span></div></footer></section>
  </>
}
