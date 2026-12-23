'use client'

import Link from 'next/link'
import { useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowLeft, ArrowUp, Check, ImagePlus, LoaderCircle, Plus, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import type { CategoryRow, LandingPageRow, ProductRow } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/client'

type SectionType = 'features' | 'banner' | 'products' | 'testimonials' | 'faq' | 'cta' | 'text'
type LandingSection = { id: string; type: SectionType; enabled: boolean; data: Record<string, any> }
const types: SectionType[] = ['features', 'banner', 'products', 'testimonials', 'faq', 'cta', 'text']
const labels: Record<SectionType, string> = { features: 'Avantages', banner: 'Bannière', products: 'Produits', testimonials: 'Témoignages', faq: 'FAQ', cta: 'Appel à l’action', text: 'Texte' }
const sectionDefaults: Record<SectionType, Record<string, any>> = {
  features: { title_fr: '', title_ar: '', items: [{ icon: 'check', title_fr: '', title_ar: '', text_fr: '', text_ar: '' }] },
  banner: { image_url: '', title_fr: '', title_ar: '', subtitle_fr: '', subtitle_ar: '', cta_label_fr: '', cta_label_ar: '', cta_href: '' },
  products: { title_fr: '', title_ar: '', mode: 'featured', category_id: '' },
  testimonials: { title_fr: '', title_ar: '', items: [{ name: '', text_fr: '', text_ar: '', rating: 5 }] },
  faq: { title_fr: '', title_ar: '', items: [{ q_fr: '', q_ar: '', a_fr: '', a_ar: '' }] },
  cta: { title_fr: '', title_ar: '', text_fr: '', text_ar: '', button_fr: '', button_ar: '' },
  text: { title_fr: '', title_ar: '', body_fr: '', body_ar: '' },
}
const pageSchema = z.object({ title: z.string().trim().min(2).max(160), slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), hero_title_fr: z.string().max(250), hero_title_ar: z.string().max(250), hero_subtitle_fr: z.string().max(1200), hero_subtitle_ar: z.string().max(1200) })
const slugify = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function LandingPageEditor({ page, products, categories, storeUrl }: { page: LandingPageRow | null; products: ProductRow[]; categories: CategoryRow[]; storeUrl: string }) {
  const router = useRouter()
  const [title, setTitle] = useState(page?.title ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(page))
  const [sections, setSections] = useState<LandingSection[]>(Array.isArray(page?.sections) ? page.sections as LandingSection[] : [])
  const [productIds, setProductIds] = useState<string[]>(page?.product_ids ?? [])
  const [heroImage, setHeroImage] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [imageUrl, setImageUrl] = useState(page?.hero_image_url ?? '')
  const [productSearch, setProductSearch] = useState('')
  const [newSection, setNewSection] = useState<SectionType>('features')
  const formId = 'landing-page-form'
  const publicPath = page?.slug === 'home' ? '/' : `/lp/${page?.slug ?? ''}`
  const filteredProducts = useMemo(() => products.filter((product) => !productSearch || `${product.name_fr} ${product.sku ?? ''}`.toLocaleLowerCase('fr').includes(productSearch.toLocaleLowerCase('fr'))), [products, productSearch])

  function updateSection(index: number, patch: Partial<LandingSection>) { setSections((current) => current.map((section, i) => i === index ? { ...section, ...patch } : section)) }
  function updateData(index: number, key: string, value: unknown) { setSections((current) => current.map((section, i) => i === index ? { ...section, data: { ...section.data, [key]: value } } : section)) }
  function moveSection(index: number, delta: number) { const next = [...sections]; const target = index + delta; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target], next[index]]; setSections(next) }
  function addSection() { setSections((current) => [...current, { id: crypto.randomUUID(), type: newSection, enabled: true, data: structuredClone(sectionDefaults[newSection]) }]) }
  function updateArrayItem(sectionIndex: number, key: string, itemIndex: number, field: string, value: string | number) { const array = Array.isArray(sections[sectionIndex].data[key]) ? [...sections[sectionIndex].data[key]] : []; array[itemIndex] = { ...array[itemIndex], [field]: value }; updateData(sectionIndex, key, array) }
  function addArrayItem(sectionIndex: number, key: string) { const section = sections[sectionIndex]; const seed = sectionDefaults[section.type][key]?.[0] ?? {}; updateData(sectionIndex, key, [...(section.data[key] ?? []), structuredClone(seed)]) }
  function removeArrayItem(sectionIndex: number, key: string, itemIndex: number) { updateData(sectionIndex, key, (sections[sectionIndex].data[key] ?? []).filter((_: unknown, index: number) => index !== itemIndex)) }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const parsed = pageSchema.safeParse({ title: String(formData.get('title') ?? ''), slug: String(formData.get('slug') ?? ''), hero_title_fr: String(formData.get('hero_title_fr') ?? ''), hero_title_ar: String(formData.get('hero_title_ar') ?? ''), hero_subtitle_fr: String(formData.get('hero_subtitle_fr') ?? ''), hero_subtitle_ar: String(formData.get('hero_subtitle_ar') ?? '') })
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? 'Vérifiez le titre et le slug.'); return }
    if (new Set(sections.map((section) => section.id)).size !== sections.length || sections.some((section) => !types.includes(section.type))) { toast.error('La structure de sections est invalide.'); return }
    setSaving(true)
    const supabase = createClient()
    let hero_image_url = imageUrl || null
    if (heroImage) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(heroImage.type) || heroImage.size > 5 * 1024 * 1024) { setSaving(false); toast.error('Choisissez une image JPEG, PNG ou WebP de 5 Mo maximum.'); return }
      const path = `pages/${crypto.randomUUID()}-${heroImage.name.replace(/[^a-zA-Z0-9.-]/g, '-')}`
      const { error } = await supabase.storage.from('site-assets').upload(path, heroImage, { contentType: heroImage.type, upsert: false })
      if (error) { setSaving(false); toast.error('L’image de couverture n’a pas pu être téléversée.'); return }
      hero_image_url = supabase.storage.from('site-assets').getPublicUrl(path).data.publicUrl
    }
    const normalizedSections = sections.map((section) => { if (section.type !== 'products') return section; const data = { ...section.data }; if (data.mode !== 'category') delete data.category_id; return { ...section, data } })
    if (normalizedSections.some((section) => section.type === 'products' && section.data.mode === 'category' && !section.data.category_id)) { setSaving(false); toast.error('Choisissez une catégorie pour la section produits.'); return }
    const draft = { ...parsed.data, hero_title_fr: parsed.data.hero_title_fr || null, hero_title_ar: parsed.data.hero_title_ar || null, hero_subtitle_fr: parsed.data.hero_subtitle_fr || null, hero_subtitle_ar: parsed.data.hero_subtitle_ar || null, hero_image_url, sections: normalizedSections, product_ids: productIds, updated_at: new Date().toISOString() }
    const result = page ? await supabase.from('landing_pages').update(draft).eq('id', page.id).select('id').single() : await supabase.from('landing_pages').insert({ ...draft, is_published: false }).select('id').single()
    setSaving(false)
    if (result.error || !result.data) { toast.error('La page n’a pas pu être enregistrée. Vérifiez que le slug est unique.'); return }
    toast.success('Page enregistrée.'); router.push('/pages'); router.refresh()
  }

  return <>
    <div className="page-heading"><div><Link className="back-link" href="/pages"><ArrowLeft /> Retour aux pages</Link><p className="eyebrow">Éditeur bilingue</p><h1>{page ? `Modifier : ${page.title}` : 'Nouvelle page'}</h1><p>Les clés de sections suivent le format attendu par la boutique.</p></div><button className="button-primary" type="submit" form={formId} disabled={saving}>{saving ? <LoaderCircle className="spin" /> : <Check />} {saving ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    <form id={formId} className="page-editor-layout" onSubmit={submit}><div className="page-editor-main"><section className="panel editor-panel"><div className="panel-header"><div><h2>Contenu principal</h2><p>Titre, adresse et textes de couverture</p></div></div><div className="form-grid"><label>Titre administratif<input name="title" defaultValue={page?.title ?? ''} onChange={(event) => { setTitle(event.target.value); if (!slugTouched) { const slugInput = event.currentTarget.form?.elements.namedItem('slug') as HTMLInputElement | null; if (slugInput) slugInput.value = slugify(event.target.value) } }} required maxLength={160} /></label><label>Slug<input name="slug" defaultValue={page?.slug ?? ''} required placeholder="exemple-de-page" onChange={() => setSlugTouched(true)} /></label><label>Titre héro (français)<input name="hero_title_fr" defaultValue={page?.hero_title_fr ?? ''} maxLength={250} /></label><label>Titre héro (arabe)<input name="hero_title_ar" dir="rtl" defaultValue={page?.hero_title_ar ?? ''} maxLength={250} /></label><label>Sous-titre héro (français)<textarea name="hero_subtitle_fr" rows={3} defaultValue={page?.hero_subtitle_fr ?? ''} maxLength={1200} /></label><label>Sous-titre héro (arabe)<textarea name="hero_subtitle_ar" dir="rtl" rows={3} defaultValue={page?.hero_subtitle_ar ?? ''} maxLength={1200} /></label><label className="full-field">Image de couverture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setHeroImage(event.target.files?.[0] ?? null)} /><span className="field-hint">{heroImage?.name ?? (imageUrl ? 'Image actuelle conservée' : 'JPEG, PNG ou WebP')}</span></label></div>{imageUrl && !heroImage && <img className="hero-preview" src={imageUrl} alt="Aperçu de la couverture actuelle" />}</section>
      <section className="panel editor-panel"><div className="panel-header"><div><h2>Produits sélectionnés</h2><p>{productIds.length} produit(s) inclus dans cette page</p></div></div><label className="search-box page-product-search"><span className="sr-only">Rechercher un produit à associer</span><input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Rechercher un produit…" /></label><div className="product-picker">{filteredProducts.map((product) => <label key={product.id}><input type="checkbox" checked={productIds.includes(product.id)} onChange={(event) => setProductIds((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))} /><span>{product.name_fr}</span><small>{Number(product.price).toLocaleString('fr-DZ')} DA</small></label>)}{filteredProducts.length === 0 && <p className="empty-state">Aucun produit correspondant.</p>}</div></section>
      <section className="panel editor-panel"><div className="panel-header"><div><h2>Sections de la page</h2><p>Structure publiée consommée directement par la boutique</p></div></div><div className="section-builder-toolbar"><select aria-label="Type de section à ajouter" value={newSection} onChange={(event) => setNewSection(event.target.value as SectionType)}>{types.map((type) => <option key={type} value={type}>{labels[type]}</option>)}</select><button type="button" className="button-secondary" onClick={addSection}><Plus /> Ajouter une section</button></div>{sections.length === 0 && <div className="empty-state">Aucune section. Ajoutez-en une pour structurer le contenu.</div>}<div className="section-builder">{sections.map((section, sectionIndex) => <article className="section-builder-card" key={section.id}><div className="section-builder-heading"><div><strong>{labels[section.type]}</strong><span>{section.type}</span></div><div className="section-builder-actions"><button className="icon-button" type="button" aria-label="Monter la section" disabled={sectionIndex === 0} onClick={() => moveSection(sectionIndex, -1)}><ArrowUp /></button><button className="icon-button" type="button" aria-label="Descendre la section" disabled={sectionIndex === sections.length - 1} onClick={() => moveSection(sectionIndex, 1)}><ArrowDown /></button><label className="section-enabled"><input type="checkbox" checked={section.enabled} onChange={(event) => updateSection(sectionIndex, { enabled: event.target.checked })} /> Activée</label><button className="icon-button danger-action" type="button" aria-label="Supprimer cette section" onClick={() => setSections((current) => current.filter((_, index) => index !== sectionIndex))}><Trash2 /></button></div></div><div className="form-grid section-data-grid">{Object.entries(section.data).filter(([key]) => key !== 'items').map(([key, value]) => <label key={key}>{key.replaceAll('_', ' ')}{key === 'mode' ? <select value={String(value)} onChange={(event) => updateData(sectionIndex, key, event.target.value)}><option value="featured">Produits vedettes</option><option value="selected">Produits sélectionnés</option><option value="category">Catégorie</option></select> : key === 'category_id' ? <select value={String(value)} onChange={(event) => updateData(sectionIndex, key, event.target.value)}><option value="">Choisir une catégorie</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name_fr}</option>)}</select> : (key.includes('text') || key.includes('body') || key.includes('subtitle') || key.startsWith('a_')) ? <textarea rows={3} dir={key.endsWith('_ar') ? 'rtl' : undefined} value={String(value ?? '')} onChange={(event) => updateData(sectionIndex, key, event.target.value)} /> : <input dir={key.endsWith('_ar') ? 'rtl' : undefined} value={String(value ?? '')} onChange={(event) => updateData(sectionIndex, key, event.target.value)} />}</label>)}</div>{Array.isArray(section.data.items) && <div className="section-items"><strong>Éléments</strong>{section.data.items.map((item: Record<string, unknown>, itemIndex: number) => <div className="section-item-row" key={`${section.id}-${itemIndex}`}><div className="form-grid">{Object.entries(item).map(([key, value]) => <label key={key}>{key.replaceAll('_', ' ')}{key === 'rating' ? <input type="number" min="1" max="5" value={String(value ?? 5)} onChange={(event) => updateArrayItem(sectionIndex, 'items', itemIndex, key, Number(event.target.value))} /> : (key.includes('text') || key.startsWith('a_')) ? <textarea rows={2} dir={key.endsWith('_ar') ? 'rtl' : undefined} value={String(value ?? '')} onChange={(event) => updateArrayItem(sectionIndex, 'items', itemIndex, key, event.target.value)} /> : <input dir={key.endsWith('_ar') ? 'rtl' : undefined} value={String(value ?? '')} onChange={(event) => updateArrayItem(sectionIndex, 'items', itemIndex, key, event.target.value)} />}</label>)}</div><button type="button" className="text-button" onClick={() => removeArrayItem(sectionIndex, 'items', itemIndex)}>Supprimer cet élément</button></div>)}<button className="button-secondary" type="button" onClick={() => addArrayItem(sectionIndex, 'items')}><Plus /> Ajouter un élément</button></div>}</article>)}</div></section></div>
      <aside className="page-editor-side"><section className="panel editor-panel"><div className="panel-header"><div><h2>Publication</h2><p>Prévisualisez le chemin public</p></div></div><span className="category-slug">{page?.slug === 'home' ? '/' : `/lp/${page?.slug ?? 'nouvelle-page'}`}</span>{storeUrl && page?.is_published && <a className="text-link" href={`${storeUrl.replace(/\/$/, '')}${publicPath}`} target="_blank" rel="noreferrer">Ouvrir dans la boutique</a>}{page?.slug === 'home' && <div className="data-notice">La page d’accueil ne peut pas être supprimée.</div>}</section><section className="data-notice"><strong>Contrat de contenu</strong><br />Les sections enregistrées gardent le format {`{ id, type, enabled, data }`} pour compatibilité avec la boutique.</section></aside></form>
  </>
}
