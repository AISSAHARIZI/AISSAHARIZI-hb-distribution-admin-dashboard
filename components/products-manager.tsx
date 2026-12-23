'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, Edit3, PackagePlus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { CategoryRow, ProductRow } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/client'

const pageSize = 20
const flags = [
  { key: 'is_active', label: 'Actif' },
  { key: 'is_featured', label: 'Vedette' },
  { key: 'show_on_home', label: 'Accueil' },
  { key: 'include_in_calculator', label: 'Calculateur' },
] as const

export function ProductsManager({ products: initialProducts, categories, initialStockFilter = 'all' }: { products: ProductRow[]; categories: CategoryRow[]; initialStockFilter?: string }) {
  const [products, setProducts] = useState(initialProducts)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const [visibility, setVisibility] = useState('all')
  const [stockFilter, setStockFilter] = useState(initialStockFilter)
  const [sort, setSort] = useState<'name_fr' | 'price' | 'stock_qty'>('name_fr')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [bulkOpen, setBulkOpen] = useState(false)
  const [percent, setPercent] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null)
  const [priceDraft, setPriceDraft] = useState('')

  const filtered = useMemo(() => products.filter((product) => {
    const term = search.trim().toLocaleLowerCase('fr')
    const matchesText = !term || [product.name_fr, product.name_ar, product.sku, product.slug].some((value) => value?.toLocaleLowerCase('fr').includes(term))
    return matchesText && (categoryId === 'all' || product.category_id === categoryId)
      && (visibility === 'all' || product.is_active === (visibility === 'active'))
      && (stockFilter === 'all' || (stockFilter === 'low' ? product.stock_qty <= 5 : product.stock_qty > 5))
  }).sort((a, b) => sort === 'name_fr' ? a.name_fr.localeCompare(b.name_fr, 'fr') : Number(a[sort]) - Number(b[sort])), [products, search, categoryId, visibility, stockFilter, sort])
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize)

  async function updateProduct(id: string, patch: Partial<ProductRow>) {
    const supabase = createClient()
    const { error } = await supabase.from('products').update(patch).eq('id', id)
    if (error) { toast.error('La modification n’a pas été enregistrée.'); return }
    setProducts((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item))
    toast.success('Produit mis à jour.')
  }

  async function saveInlinePrice(product: ProductRow) {
    const price = Number(priceDraft)
    if (!Number.isFinite(price) || price < 0) { toast.error('Saisissez un prix positif ou nul.'); return }
    await updateProduct(product.id, { price })
    setEditingPriceId(null)
  }

  async function removeProduct(product: ProductRow) {
    if (!window.confirm(`Supprimer « ${product.name_fr} » ? Cette action est définitive.`)) return
    const supabase = createClient()
    const imageResult = await supabase.from('product_images').select('id,storage_path').eq('product_id', product.id)
    if (imageResult.error) { toast.error('Impossible de vérifier les images liées au produit.'); return }
    const paths = imageResult.data.map((image) => image.storage_path).filter((path): path is string => Boolean(path))
    if (paths.length) {
      const { error } = await supabase.storage.from('product-images').remove(paths)
      if (error) { toast.error('Les images liées n’ont pas pu être supprimées.'); return }
    }
    const { error: imagesError } = await supabase.from('product_images').delete().eq('product_id', product.id)
    if (imagesError) { toast.error('Impossible de retirer les images liées.'); return }
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    if (error) { toast.error('Suppression impossible. Vérifiez que ce produit n’est pas lié à une commande.'); return }
    setProducts((items) => items.filter((item) => item.id !== product.id))
    setSelected((items) => items.filter((id) => id !== product.id))
    toast.success('Produit supprimé.')
  }

  async function applyBulk() {
    const amount = Number(percent)
    if (!Number.isFinite(amount) || amount < -90 || amount > 500) { toast.error('Saisissez un pourcentage entre -90 et 500.'); return }
    const targetIds = selected.length ? selected : filtered.map((product) => product.id)
    if (!targetIds.length) return
    setSaving(true)
    const supabase = createClient()
    const targets = products.filter((product) => targetIds.includes(product.id))
    const results = await Promise.all(targets.map((product) => supabase.from('products').update({ price: Math.round(product.price * (1 + amount / 100) * 100) / 100 }).eq('id', product.id)))
    const failedIds = new Set(results.flatMap((result, index) => result.error ? [targets[index].id] : []))
    const updated = new Map(targets.filter((product) => !failedIds.has(product.id)).map((product) => [product.id, Math.round(product.price * (1 + amount / 100) * 100) / 100]))
    setProducts((items) => items.map((product) => updated.has(product.id) ? { ...product, price: updated.get(product.id)! } : product))
    setSaving(false)
    if (failedIds.size) toast.error(`${updated.size} prix modifiés, ${failedIds.size} échec(s). Rechargez la page pour vérifier les valeurs.`)
    else { toast.success(`${targets.length} prix mis à jour.`); setBulkOpen(false); setPercent('') }
  }

  function selectVisible(checked: boolean) {
    setSelected((current) => checked ? Array.from(new Set([...current, ...visible.map((product) => product.id)])) : current.filter((id) => !visible.some((product) => product.id === id)))
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">Catalogue</p><h1>Produits</h1><p>Gérez les références, les prix, les stocks et leur visibilité sur la boutique.</p></div><Link className="button-primary" href="/products/new"><PackagePlus aria-hidden="true" /> Nouveau produit</Link></div>
    <section className="panel product-panel" aria-label="Catalogue des produits">
      <div className="manager-toolbar">
        <label className="search-box"><Search aria-hidden="true" /><span className="sr-only">Rechercher les produits</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} placeholder="Nom, SKU ou slug…" /></label>
        <select aria-label="Filtrer par catégorie" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(0) }}><option value="all">Toutes les catégories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name_fr}</option>)}</select>
        <select aria-label="Filtrer par visibilité" value={visibility} onChange={(event) => { setVisibility(event.target.value); setPage(0) }}><option value="all">Tous les statuts</option><option value="active">Actifs</option><option value="inactive">Inactifs</option></select>
        <select aria-label="Filtrer par stock" value={stockFilter} onChange={(event) => { setStockFilter(event.target.value); setPage(0) }}><option value="all">Tous les stocks</option><option value="low">Stock bas (≤ 5)</option><option value="available">Stock disponible (&gt; 5)</option></select>
      </div>
      {selected.length > 0 && <div className="bulk-bar"><span>{selected.length} sélectionné{selected.length > 1 ? 's' : ''}</span><button type="button" className="button-secondary" onClick={() => setBulkOpen(true)}>Modifier les prix</button><button className="text-button" type="button" onClick={() => setSelected([])}>Effacer la sélection</button></div>}
      <div className="table-wrap"><table className="data-table product-table"><thead><tr><th><input type="checkbox" aria-label="Sélectionner les produits visibles" checked={visible.length > 0 && visible.every((product) => selected.includes(product.id))} onChange={(event) => selectVisible(event.target.checked)} /></th><th>Produit</th><th>Catégorie</th><th><button className="sort-button" onClick={() => setSort('price')} type="button">Prix <ArrowDown aria-hidden="true" /></button></th><th><button className="sort-button" onClick={() => setSort('stock_qty')} type="button">Stock <ArrowDown aria-hidden="true" /></button></th>{flags.map((flag) => <th key={flag.key}>{flag.label}</th>)}<th>Actions</th></tr></thead><tbody>
        {visible.map((product) => <tr key={product.id}><td><input type="checkbox" aria-label={`Sélectionner ${product.name_fr}`} checked={selected.includes(product.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))} /></td><td className="product-name-cell"><Link href={`/products/${product.id}`}><strong>{product.name_fr}</strong><span>{product.sku || product.slug}</span></Link></td><td>{categories.find((category) => category.id === product.category_id)?.name_fr ?? 'Sans catégorie'}</td><td>{editingPriceId === product.id ? <div className="inline-price-editor"><input aria-label={`Nouveau prix pour ${product.name_fr}`} type="number" min="0" step="0.01" value={priceDraft} onChange={(event) => setPriceDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void saveInlinePrice(product); if (event.key === 'Escape') setEditingPriceId(null) }} /><button className="icon-button" type="button" aria-label="Enregistrer le prix" onClick={() => void saveInlinePrice(product)}><Check /></button></div> : <button className="inline-price" type="button" onClick={() => { setEditingPriceId(product.id); setPriceDraft(String(product.price)) }}>{Number(product.price).toLocaleString('fr-DZ')} DA</button>}</td><td><span className={product.stock_qty <= 5 ? 'stock-low' : ''}>{product.stock_qty}</span></td>{flags.map((flag) => <td key={flag.key}><button className={`toggle ${product[flag.key] ? 'is-on' : ''}`} type="button" role="switch" aria-checked={product[flag.key]} aria-label={`${flag.label} : ${product.name_fr}`} onClick={() => void updateProduct(product.id, { [flag.key]: !product[flag.key] })}><span /></button></td>)}<td><div className="row-actions"><Link className="icon-button" href={`/products/${product.id}`} aria-label={`Modifier ${product.name_fr}`}><Edit3 /></Link><button className="icon-button danger-action" type="button" onClick={() => void removeProduct(product)} aria-label={`Supprimer ${product.name_fr}`}><Trash2 /></button></div></td></tr>)}
        {visible.length === 0 && <tr><td colSpan={10} className="empty-state">{products.length ? 'Aucun produit ne correspond à ces filtres.' : 'Aucun produit enregistré pour le moment.'}</td></tr>}
      </tbody></table></div>
      <div className="manager-footer"><span>{filtered.length} produit{filtered.length === 1 ? '' : 's'} · page {page + 1} sur {pageCount}</span><div className="pagination"><button className="icon-button" type="button" aria-label="Page précédente" disabled={page === 0} onClick={() => setPage((value) => value - 1)}><ChevronLeft /></button><button className="icon-button" type="button" aria-label="Page suivante" disabled={page + 1 >= pageCount} onClick={() => setPage((value) => value + 1)}><ChevronRight /></button></div></div>
    </section>
    {bulkOpen && <div className="modal-backdrop" role="presentation"><section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="bulk-title"><button className="dialog-close" type="button" onClick={() => setBulkOpen(false)} aria-label="Fermer">×</button><p className="eyebrow">Tarification</p><h2 id="bulk-title">Mise à jour groupée</h2><p>{selected.length ? `${selected.length} produit(s) sélectionné(s)` : `${filtered.length} produit(s) filtré(s)`} recevront le même ajustement de prix.</p><label>Variation en pourcentage<input type="number" min="-90" max="500" step="0.5" value={percent} onChange={(event) => setPercent(event.target.value)} placeholder="Ex. 8 ou -5" /></label>{percent && <div className="price-preview"><strong>Aperçu</strong>{products.filter((product) => (selected.length ? selected : filtered.map((item) => item.id)).includes(product.id)).slice(0, 3).map((product) => <span key={product.id}>{product.name_fr} <b>{Number(product.price).toLocaleString('fr-DZ')} → {Math.round(product.price * (1 + Number(percent) / 100) * 100) / 100} DA</b></span>)}</div>}<div className="dialog-actions"><button className="button-secondary" type="button" onClick={() => setBulkOpen(false)}>Annuler</button><button className="button-primary" type="button" disabled={saving || !percent} onClick={() => void applyBulk()}>{saving ? 'Mise à jour…' : 'Appliquer'}</button></div></section></div>}
  </>
}
