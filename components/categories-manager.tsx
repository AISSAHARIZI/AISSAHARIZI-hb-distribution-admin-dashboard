'use client'

import { useState } from 'react'
import { Edit3, ImagePlus, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import type { CategoryRow } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/client'

const categorySchema = z.object({ name_fr: z.string().trim().min(2).max(100), name_ar: z.string().trim().max(100), slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), sort_order: z.number().int().min(0).max(10000) })
const slugify = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function CategoriesManager({ initialCategories }: { initialCategories: CategoryRow[] }) {
  const [categories, setCategories] = useState(initialCategories)
  const [editing, setEditing] = useState<CategoryRow | null | 'new'>(null)
  const [saving, setSaving] = useState(false)
  const [image, setImage] = useState<File | null>(null)

  async function save(formData: FormData) {
    const input = { name_fr: String(formData.get('name_fr') ?? ''), name_ar: String(formData.get('name_ar') ?? ''), slug: String(formData.get('slug') ?? ''), sort_order: Number(formData.get('sort_order') ?? 0) }
    const parsed = categorySchema.safeParse(input)
    if (!parsed.success) { toast.error('Vérifiez le nom, le slug et l’ordre de tri.'); return }
    setSaving(true)
    const supabase = createClient()
    let image_url = editing !== 'new' && editing ? editing.image_url : null
    if (image) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 5 * 1024 * 1024) { setSaving(false); toast.error('Choisissez une image JPEG, PNG ou WebP de 5 Mo maximum.'); return }
      const path = `categories/${crypto.randomUUID()}.${image.name.split('.').pop()?.toLowerCase() || 'img'}`
      const { error: uploadError } = await supabase.storage.from('site-assets').upload(path, image, { upsert: false, contentType: image.type })
      if (uploadError) { setSaving(false); toast.error('Impossible de téléverser cette image.'); return }
      image_url = supabase.storage.from('site-assets').getPublicUrl(path).data.publicUrl
    }
    const payload = { ...parsed.data, name_ar: parsed.data.name_ar || null, image_url }
    if (editing !== 'new' && editing) {
      const { data, error } = await supabase.from('categories').update(payload).eq('id', editing.id).select().single()
      if (error) { toast.error('Enregistrement impossible.'); setSaving(false); return }
      setCategories((current) => current.map((row) => row.id === editing.id ? data : row))
    } else {
      const { data, error } = await supabase.from('categories').insert({ ...payload, is_active: true }).select().single()
      if (error) { toast.error('Création impossible. Vérifiez que ce slug est unique.'); setSaving(false); return }
      setCategories((current) => [...current, data].sort((a, b) => a.sort_order - b.sort_order))
    }
    setSaving(false); setEditing(null); setImage(null); toast.success('Catégorie enregistrée.')
  }

  async function toggle(category: CategoryRow) {
    const active = !category.is_active
    const { error } = await createClient().from('categories').update({ is_active: active }).eq('id', category.id)
    if (error) { toast.error('Modification impossible.'); return }
    setCategories((current) => current.map((row) => row.id === category.id ? { ...row, is_active: active } : row))
  }

  async function remove(category: CategoryRow) {
    if (!window.confirm(`Supprimer la catégorie « ${category.name_fr} » ?`)) return
    const { error } = await createClient().from('categories').delete().eq('id', category.id)
    if (error) { toast.error('Suppression impossible. Vérifiez qu’aucun produit n’utilise cette catégorie.'); return }
    setCategories((current) => current.filter((row) => row.id !== category.id)); toast.success('Catégorie supprimée.')
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">Organisation du catalogue</p><h1>Catégories</h1><p>Créez les familles de produits et contrôlez leur ordre et leur visibilité.</p></div><button className="button-primary" type="button" onClick={() => setEditing('new')}><Plus aria-hidden="true" /> Ajouter une catégorie</button></div>
    {categories.length === 0 ? <section className="panel empty-manager"><span className="empty-mark"><ImagePlus /></span><h2>Le catalogue commence ici</h2><p>Créez une catégorie pour classer vos produits.</p><button className="button-primary" type="button" onClick={() => setEditing('new')}><Plus /> Créer une catégorie</button></section> : <section className="category-grid" aria-label="Liste des catégories">{[...categories].sort((a, b) => a.sort_order - b.sort_order).map((category) => <article className="panel category-card" key={category.id}><div className="category-art">{category.image_url ? <img src={category.image_url} alt="" /> : <span>{category.name_fr.slice(0, 1).toUpperCase()}</span>}<span className={`status-pill ${category.is_active ? 'status-delivered' : 'status-cancelled'}`}>{category.is_active ? 'Active' : 'Inactive'}</span></div><div className="category-copy"><h2>{category.name_fr}</h2>{category.name_ar && <p dir="rtl">{category.name_ar}</p>}<span className="category-slug">/{category.slug}</span><span className="category-order">Ordre · {category.sort_order}</span></div><div className="category-actions"><button className={`toggle ${category.is_active ? 'is-on' : ''}`} type="button" role="switch" aria-checked={category.is_active} aria-label={`Activer ${category.name_fr}`} onClick={() => void toggle(category)}><span /></button><button className="icon-button" type="button" aria-label={`Modifier ${category.name_fr}`} onClick={() => setEditing(category)}><Edit3 /></button><button className="icon-button danger-action" type="button" aria-label={`Supprimer ${category.name_fr}`} onClick={() => void remove(category)}><Trash2 /></button></div></article>)}</section>}
    {editing && <div className="modal-backdrop" role="presentation"><section className="dialog-card category-dialog" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title"><button className="dialog-close" type="button" onClick={() => { setEditing(null); setImage(null) }} aria-label="Fermer"><X /></button><p className="eyebrow">Catégorie</p><h2 id="category-dialog-title">{editing === 'new' ? 'Nouvelle catégorie' : 'Modifier la catégorie'}</h2><form action={save} className="manager-form"><label>Nom en français<input name="name_fr" defaultValue={editing === 'new' ? '' : editing.name_fr} required maxLength={100} onChange={(event) => { const slug = document.querySelector<HTMLInputElement>('[name="slug"]'); if (slug && (editing === 'new' || slug.dataset.edited !== 'true')) slug.value = slugify(event.target.value) }} /></label><label>Nom en arabe<input name="name_ar" dir="rtl" defaultValue={editing === 'new' ? '' : editing.name_ar ?? ''} maxLength={100} /></label><label>Slug<input name="slug" defaultValue={editing === 'new' ? '' : editing.slug} required onChange={(event) => { event.currentTarget.dataset.edited = 'true' }} /></label><label>Ordre d’affichage<input name="sort_order" type="number" min="0" defaultValue={editing === 'new' ? categories.length + 1 : editing.sort_order} required /></label><label className="file-input-label">Image de catégorie<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] ?? null)} /><span>{image?.name ?? (editing !== 'new' && editing.image_url ? 'Image actuelle conservée' : 'Choisir une image')}</span></label><div className="dialog-actions"><button type="button" className="button-secondary" onClick={() => { setEditing(null); setImage(null) }}>Annuler</button><button type="submit" className="button-primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button></div></form></section></div>}
  </>
}
