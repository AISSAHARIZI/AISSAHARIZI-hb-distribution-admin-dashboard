'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Copy, ExternalLink, FilePlus2, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { LandingPageRow } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/client'

export function PagesManager({ pages: initialPages, storeUrl }: { pages: LandingPageRow[]; storeUrl: string }) {
  const [pages, setPages] = useState(initialPages)
  async function publish(page: LandingPageRow) {
    const next = !page.is_published
    const { error } = await createClient().from('landing_pages').update({ is_published: next, updated_at: new Date().toISOString() }).eq('id', page.id)
    if (error) { toast.error('Le statut de publication n’a pas été modifié.'); return }
    setPages((current) => current.map((row) => row.id === page.id ? { ...row, is_published: next } : row))
    toast.success(next ? 'Page publiée.' : 'Page dépubliée.')
  }
  async function duplicate(page: LandingPageRow) {
    const base = `${page.slug}-copie`.slice(0, 160)
    const { data, error } = await createClient().from('landing_pages').insert({ ...page, id: undefined, title: `${page.title} — copie`, slug: base, is_published: false, created_at: undefined, updated_at: new Date().toISOString() }).select().single()
    if (error) { toast.error('La copie n’a pas pu être créée. Choisissez un slug unique depuis l’éditeur.'); return }
    setPages((current) => [...current, data].sort((a, b) => Number(b.slug === 'home') - Number(a.slug === 'home')))
    toast.success('Copie créée.')
  }
  async function remove(page: LandingPageRow) {
    if (page.slug === 'home') { toast.error('La page d’accueil ne peut pas être supprimée.'); return }
    if (!window.confirm(`Supprimer la page « ${page.title} » ?`)) return
    const { error } = await createClient().from('landing_pages').delete().eq('id', page.id)
    if (error) { toast.error('La page n’a pas pu être supprimée.'); return }
    setPages((current) => current.filter((row) => row.id !== page.id)); toast.success('Page supprimée.')
  }
  const sorted = [...pages].sort((a, b) => Number(b.slug === 'home') - Number(a.slug === 'home') || a.title.localeCompare(b.title, 'fr'))
  return <>
    <div className="page-heading"><div><p className="eyebrow">Contenu éditorial</p><h1>Pages &amp; contenu</h1><p>Gérez les pages de la boutique en français et en arabe, puis publiez-les selon vos besoins.</p></div><Link className="button-primary" href="/pages/new"><FilePlus2 /> Créer une page</Link></div>
    {sorted.length === 0 ? <section className="panel empty-manager"><span className="empty-mark"><FilePlus2 /></span><h2>Aucune page éditoriale</h2><p>Créez une première page ou configurez le contenu d’accueil.</p><Link className="button-primary" href="/pages/new">Créer une page</Link></section> : <section className="page-list" aria-label="Pages éditoriales">{sorted.map((page) => { const publicPath = page.slug === 'home' ? '/' : `/lp/${page.slug}`; return <article className="panel page-list-row" key={page.id}><div className="page-list-art">{page.hero_image_url ? <img src={page.hero_image_url} alt="" /> : <span>{page.slug === 'home' ? 'HB' : page.title.slice(0, 1).toUpperCase()}</span>}</div><div className="page-list-copy"><div className="page-title-line"><h2>{page.title}</h2>{page.slug === 'home' && <span className="status-pill status-delivered">Accueil</span>}<span className={`status-pill ${page.is_published ? 'status-delivered' : 'status-cancelled'}`}>{page.is_published ? 'Publiée' : 'Brouillon'}</span></div><p>{page.hero_title_fr || page.slug}</p><span className="category-slug">{publicPath} · Modifiée le {new Date(page.updated_at).toLocaleDateString('fr-DZ')}</span></div><div className="page-list-actions">{storeUrl && page.is_published && <a className="icon-button" href={`${storeUrl.replace(/\/$/, '')}${publicPath}`} target="_blank" rel="noreferrer" aria-label="Ouvrir dans la boutique"><ExternalLink /></a>}<button className="icon-button" type="button" onClick={() => void duplicate(page)} aria-label={`Dupliquer ${page.title}`}><Copy /></button><Link className="icon-button" href={`/pages/${page.id}`} aria-label={`Modifier ${page.title}`}><Pencil /></Link><button className="icon-button danger-action" type="button" disabled={page.slug === 'home'} onClick={() => void remove(page)} aria-label={`Supprimer ${page.title}`}><Trash2 /></button><button className="button-secondary" type="button" onClick={() => void publish(page)}>{page.is_published ? 'Dépublier' : 'Publier'}</button></div></article> })}</section>}
    {!storeUrl && <p className="field-hint">Définissez NEXT_PUBLIC_STORE_URL pour activer le lien « Ouvrir dans la boutique ».</p>}
  </>
}
