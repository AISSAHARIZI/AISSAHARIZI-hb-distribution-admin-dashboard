'use client'

import Link from 'next/link'
import { useMemo, useState, type DragEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, ImagePlus, LoaderCircle, Star, Trash2, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import type { CategoryRow, ProductImageRow, ProductRow } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/client'

type ProductDraft = Omit<ProductRow, 'id' | 'created_at' | 'updated_at'>
const schema = z.object({
  name_fr: z.string().trim().min(2).max(160), name_ar: z.string().trim().max(160), slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description_fr: z.string().max(10000), description_ar: z.string().max(10000), sku: z.string().trim().max(80), category_id: z.string(),
  price: z.number().finite().min(0), old_price: z.number().finite().min(0).nullable(), stock_qty: z.number().int().min(0).max(1000000), unit: z.enum(['panel', 'm2', 'piece']), coverage_m2: z.number().finite().positive().nullable(),
  is_active: z.boolean(), is_featured: z.boolean(), show_on_home: z.boolean(), include_in_calculator: z.boolean(), calc_type: z.string(), calc_family: z.string(), width_cm: z.number().positive().nullable(), length_cm: z.number().positive().nullable(), thickness_mm: z.number().positive().nullable(), yield_m2: z.number().positive().nullable(), default_gap_cm: z.number().min(0).nullable(),
}).refine((value) => value.unit !== 'panel' || value.coverage_m2 !== null, { path: ['coverage_m2'], message: 'La couverture est obligatoire pour une vente au panneau.' })

const slugify = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const blankProduct: ProductDraft = { category_id: null, name_fr: '', name_ar: null, slug: '', description_fr: null, description_ar: null, sku: null, price: 0, old_price: null, unit: 'panel', coverage_m2: null, stock_qty: 0, is_active: true, is_featured: false, show_on_home: false, include_in_calculator: true, calc_type: 'area', calc_family: null, width_cm: null, length_cm: null, thickness_mm: null, yield_m2: null, default_gap_cm: null }

function numberOrNull(value: FormDataEntryValue | null) { if (value === null || value === '') return null; const result = Number(value); return Number.isFinite(result) ? result : null }

async function toWebp(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio)); canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Image non prise en charge')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Conversion impossible')), 'image/webp', 0.86))
  return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' })
}

export function ProductEditor({ product, categories, initialImages }: { product: ProductRow | null; categories: CategoryRow[]; initialImages: ProductImageRow[] }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState(product?.name_fr ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [unit, setUnit] = useState(product?.unit ?? 'panel')
  const [images, setImages] = useState(initialImages)
  const [uploads, setUploads] = useState<File[]>([])
  const [dragId, setDragId] = useState<string | null>(null)
  const [pendingImages, setPendingImages] = useState<string[]>([])
  const [uploadProgress, setUploadProgress] = useState(0)
  const title = product ? 'Modifier le produit' : 'Nouveau produit'
  const formId = 'product-editor-form'
  const previews = useMemo(() => uploads.map((file) => ({ file, url: URL.createObjectURL(file) })), [uploads])

  async function submit(formData: FormData) {
    const draft = {
      name_fr: String(formData.get('name_fr') ?? ''), name_ar: String(formData.get('name_ar') ?? ''), slug: String(formData.get('slug') ?? ''),
      description_fr: String(formData.get('description_fr') ?? ''), description_ar: String(formData.get('description_ar') ?? ''), sku: String(formData.get('sku') ?? ''), category_id: String(formData.get('category_id') ?? ''),
      price: Number(formData.get('price')), old_price: numberOrNull(formData.get('old_price')), stock_qty: Number(formData.get('stock_qty')), unit: String(formData.get('unit')),
      coverage_m2: numberOrNull(formData.get('coverage_m2')), is_active: formData.get('is_active') === 'on', is_featured: formData.get('is_featured') === 'on', show_on_home: formData.get('show_on_home') === 'on', include_in_calculator: formData.get('include_in_calculator') === 'on',
      calc_type: String(formData.get('calc_type') ?? 'area'), calc_family: String(formData.get('calc_family') ?? ''), width_cm: numberOrNull(formData.get('width_cm')), length_cm: numberOrNull(formData.get('length_cm')), thickness_mm: numberOrNull(formData.get('thickness_mm')), yield_m2: numberOrNull(formData.get('yield_m2')), default_gap_cm: numberOrNull(formData.get('default_gap_cm')),
    }
    const parsed = schema.safeParse(draft)
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? 'Vérifiez les champs du formulaire.'); return }
    setBusy(true)
    const supabase = createClient()
    const payload: ProductDraft = { ...parsed.data, name_ar: parsed.data.name_ar || null, description_fr: parsed.data.description_fr || null, description_ar: parsed.data.description_ar || null, sku: parsed.data.sku || null, category_id: parsed.data.category_id || null, old_price: parsed.data.old_price, coverage_m2: parsed.data.coverage_m2, calc_family: parsed.data.calc_family || null }
    const result = product
      ? await supabase.from('products').update(payload).eq('id', product.id).select('id').single()
      : await supabase.from('products').insert(payload).select('id').single()
    if (result.error || !result.data) { setBusy(false); toast.error('Impossible d’enregistrer le produit. Vérifiez le slug et les champs requis.'); return }
    const productId = result.data.id
    if (uploads.length) {
      const uploaded: Array<{ product_id: string; url: string; storage_path: string; sort_order: number; is_primary: boolean }> = []
      setUploadProgress(0)
      for (const [index, file] of uploads.entries()) {
        try {
          const webp = await toWebp(file)
          const path = `products/${productId}/${crypto.randomUUID()}.webp`
          setPendingImages((current) => [...current, path])
          const { error: storageError } = await supabase.storage.from('product-images').upload(path, webp, { contentType: 'image/webp', upsert: false })
          if (storageError) throw storageError
          const url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
          uploaded.push({ product_id: productId, url, storage_path: path, sort_order: images.length + index, is_primary: images.length === 0 && index === 0 })
          setUploadProgress(Math.round(((index + 1) / uploads.length) * 100))
        } catch { toast.error(`Une image (${file.name}) n’a pas pu être envoyée.`) }
      }
      if (uploaded.length) {
        const { error } = await supabase.from('product_images').insert(uploaded)
        if (error) {
          await Promise.all(uploaded.map((image) => supabase.storage.from('product-images').remove([image.storage_path])))
          toast.error('Les images n’ont pas pu être associées au produit.')
        }
      }
    }
    setPendingImages([]); setBusy(false); toast.success('Produit enregistré.'); router.push('/products'); router.refresh()
  }

  function addFiles(files: FileList | null) {
    if (!files) return
    const allowed = Array.from(files).filter((file) => {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { toast.error(`${file.name} : choisissez un JPEG, PNG ou WebP de 5 Mo maximum.`); return false }
      return true
    })
    setUploads((current) => [...current, ...allowed].slice(0, Math.max(0, 12 - current.length)))
  }

  async function setPrimary(image: ProductImageRow) {
    const supabase = createClient()
    const updates = images.map((row) => supabase.from('product_images').update({ is_primary: row.id === image.id }).eq('id', row.id))
    const results = await Promise.all(updates)
    if (results.some((result) => result.error)) { toast.error('Image principale non modifiée.'); return }
    setImages((current) => current.map((row) => ({ ...row, is_primary: row.id === image.id })))
  }

  async function reorderImages(next: ProductImageRow[]) {
    setImages(next)
    const supabase = createClient()
    const results = await Promise.all(next.map((row, sort_order) => supabase.from('product_images').update({ sort_order }).eq('id', row.id)))
    if (results.some((result) => result.error)) toast.error('L’ordre des images n’a pas été enregistré.')
  }

  async function deleteImage(image: ProductImageRow) {
    const supabase = createClient()
    if (image.storage_path) {
      const { error } = await supabase.storage.from('product-images').remove([image.storage_path])
      if (error) { toast.error('Impossible de supprimer le fichier image.'); return }
    }
    const { error } = await supabase.from('product_images').delete().eq('id', image.id)
    if (error) { toast.error('Impossible de supprimer cette image.'); return }
    const next = images.filter((row) => row.id !== image.id)
    if (image.is_primary && next.length) {
      const { error: primaryError } = await supabase.from('product_images').update({ is_primary: true }).eq('id', next[0].id)
      if (primaryError) { toast.error('Image supprimée, mais aucune nouvelle image principale n’a été définie.'); setImages(next); return }
      next[0] = { ...next[0], is_primary: true }
    }
    setImages(next); toast.success('Image supprimée.')
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, target: ProductImageRow) {
    event.preventDefault()
    const sourceId = dragId
    if (!sourceId || sourceId === target.id) return
    const next = [...images]
    const from = next.findIndex((row) => row.id === sourceId)
    const to = next.findIndex((row) => row.id === target.id)
    const [moved] = next.splice(from, 1); next.splice(to, 0, moved)
    setDragId(null); void reorderImages(next)
  }

  return <>
    <div className="page-heading"><div><Link className="back-link" href="/products"><ArrowLeft aria-hidden="true" /> Retour au catalogue</Link><p className="eyebrow">Catalogue · {product ? 'Référence' : 'Nouvelle fiche'}</p><h1>{title}</h1><p>Les champs français et arabes sont conservés séparément pour la boutique.</p></div><button className="button-primary" type="submit" form={formId} disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <Check />} {busy ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    <form id={formId} action={submit} className="product-editor-layout">
      <div className="editor-main-column">
        <section className="panel editor-panel"><div className="panel-header"><div><h2>Informations produit</h2><p>Nom, référence et description</p></div></div><div className="form-grid"><label>Nom (français)<input name="name_fr" value={name} onChange={(event) => { setName(event.target.value); if (!slugTouched) { const slugInput = event.currentTarget.form?.elements.namedItem('slug') as HTMLInputElement | null; if (slugInput) slugInput.value = slugify(event.target.value) } }} required maxLength={160} /></label><label>Nom (arabe)<input name="name_ar" dir="rtl" defaultValue={product?.name_ar ?? ''} maxLength={160} /></label><label>Slug<input name="slug" defaultValue={product?.slug ?? ''} required onChange={(event) => setSlugTouched(true)} onBlur={(event) => { if (!slugTouched && !product) event.currentTarget.value = slugify(name) }} /></label><label>Référence SKU<input name="sku" defaultValue={product?.sku ?? ''} maxLength={80} /></label><label className="full-field">Description (français)<textarea name="description_fr" rows={4} defaultValue={product?.description_fr ?? ''} maxLength={10000} /></label><label className="full-field">Description (arabe)<textarea name="description_ar" dir="rtl" rows={4} defaultValue={product?.description_ar ?? ''} maxLength={10000} /></label></div></section>
        <section className="panel editor-panel"><div className="panel-header"><div><h2>Prix et stock</h2><p>Prix en dinars algériens</p></div></div><div className="form-grid form-grid-3"><label>Prix actuel (DA)<input name="price" type="number" min="0" step="0.01" defaultValue={product?.price ?? 0} required /></label><label>Ancien prix (DA)<input name="old_price" type="number" min="0" step="0.01" defaultValue={product?.old_price ?? ''} /></label><label>Quantité en stock<input name="stock_qty" type="number" min="0" step="1" defaultValue={product?.stock_qty ?? 0} required /></label><label>Unité de vente<select name="unit" value={unit} onChange={(event) => setUnit(event.target.value)}><option value="panel">Panneau</option><option value="m2">m²</option><option value="piece">Pièce</option></select></label>{unit === 'panel' && <label>Couverture par panneau (m²)<input name="coverage_m2" type="number" min="0.01" step="0.01" defaultValue={product?.coverage_m2 ?? ''} required /><span className="field-hint">Exemple : 1,22 × 2,44 m = 2,98 m²</span></label>}<label>Catégorie<select name="category_id" defaultValue={product?.category_id ?? ''}><option value="">Sans catégorie</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name_fr}</option>)}</select></label></div></section>
        <section className="panel editor-panel"><div className="panel-header"><div><h2>Calculateur et dimensions</h2><p>Paramètres consommés par le calculateur de la boutique</p></div></div><div className="form-grid form-grid-3"><label>Type de calcul<select name="calc_type" defaultValue={product?.calc_type ?? 'area'}><option value="area">Surface</option><option value="piece">Pièces</option><option value="fixed">Fixe</option><option value="wall">Mur</option></select></label><label>Famille de calcul<input name="calc_family" defaultValue={product?.calc_family ?? ''} placeholder="Ex. mural, sol" /></label><label>Rendement (m²)<input name="yield_m2" type="number" min="0.01" step="0.01" defaultValue={product?.yield_m2 ?? ''} /></label><label>Largeur (cm)<input name="width_cm" type="number" min="0.01" step="0.01" defaultValue={product?.width_cm ?? ''} /></label><label>Longueur (cm)<input name="length_cm" type="number" min="0.01" step="0.01" defaultValue={product?.length_cm ?? ''} /></label><label>Épaisseur (mm)<input name="thickness_mm" type="number" min="0.01" step="0.01" defaultValue={product?.thickness_mm ?? ''} /></label><label>Joint par défaut (cm)<input name="default_gap_cm" type="number" min="0" step="0.01" defaultValue={product?.default_gap_cm ?? ''} /></label></div></section>
        {product && <section className="panel editor-panel image-manager"><div className="panel-header"><div><h2>Images du produit</h2><p>JPEG, PNG ou WebP · 5 Mo maximum · converties en WebP jusqu’à 1600 px</p></div></div><label className="upload-zone"><Upload aria-hidden="true" /><strong>Ajouter des images</strong><span>Glissez des fichiers ici ou sélectionnez-les depuis votre appareil</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => addFiles(event.target.files)} /></label>{pendingImages.length > 0 && <div className="upload-progress"><span>Téléversement des images · {uploadProgress}%</span><progress max="100" value={uploadProgress} aria-label={`Téléversement des images ${uploadProgress}%`} /></div>}<div className="image-grid">{images.map((image) => <div className="image-tile" key={image.id} draggable onDragStart={() => setDragId(image.id)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDrop(event, image)}><img src={image.url} alt="Image du produit" /><div className="image-tile-actions"><button type="button" className={`image-primary ${image.is_primary ? 'selected' : ''}`} aria-label={image.is_primary ? 'Image principale' : 'Définir comme image principale'} onClick={() => void setPrimary(image)}><Star fill={image.is_primary ? 'currentColor' : 'none'} /></button><button type="button" className="icon-button danger-action" aria-label="Supprimer l’image" onClick={() => void deleteImage(image)}><Trash2 /></button></div>{image.is_primary && <span className="primary-label">Principale</span>}</div>)}{previews.map(({ file, url }) => <div className="image-tile pending" key={`${file.name}-${file.lastModified}`}><img src={url} alt={`Aperçu : ${file.name}`} /><button type="button" className="icon-button danger-action" aria-label={`Retirer ${file.name}`} onClick={() => setUploads((current) => current.filter((item) => item !== file))}><X /></button><span className="primary-label">À enregistrer</span></div>)}</div>{!product && <p className="field-hint">Enregistrez d’abord le produit pour activer le gestionnaire d’images.</p>}</section>}
      </div>
      <aside className="editor-side-column"><section className="panel editor-panel"><div className="panel-header"><div><h2>Publication</h2><p>Choisissez où afficher ce produit</p></div></div><div className="check-list"><label><input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} /> Produit actif</label><label><input type="checkbox" name="is_featured" defaultChecked={product?.is_featured ?? false} /> Produit vedette</label><label><input type="checkbox" name="show_on_home" defaultChecked={product?.show_on_home ?? false} /> Afficher sur l’accueil</label><label><input type="checkbox" name="include_in_calculator" defaultChecked={product?.include_in_calculator ?? true} /> Inclure au calculateur</label></div></section><section className="data-notice"><strong>Accès sécurisé</strong><br />Les changements sont envoyés avec votre session administrateur et contrôlés par les politiques Supabase.</section></aside>
    </form>
  </>
}
