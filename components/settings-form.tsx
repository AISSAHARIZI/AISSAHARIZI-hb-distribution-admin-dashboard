'use client'

import { useState } from 'react'
import { Check, LoaderCircle, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'

type SiteSettings = { id: number; company_name: string; whatsapp_number: string | null; phone: string | null; email: string | null; address: string | null; logo_url: string | null; currency: string; default_waste_percent: number; legal_info: unknown; document_footer: string | null; social_links: unknown; updated_at: string }
const settingsSchema = z.object({ company_name: z.string().trim().min(2).max(140), whatsapp_number: z.string().trim().regex(/^$|^[0-9]{8,16}$/, 'Utilisez un numéro international composé uniquement de chiffres.'), phone: z.string().trim().max(40), email: z.string().trim().email().or(z.literal('')), address: z.string().trim().max(400), currency: z.string().trim().min(1).max(12), default_waste_percent: z.number().min(0).max(100), rc: z.string().max(100), nif: z.string().max(100), nis: z.string().max(100), ai: z.string().max(100), document_footer: z.string().max(1500), instagram: z.string().max(300), facebook: z.string().max(300), website: z.string().max(300) })

export function SettingsForm({ settings }: { settings: SiteSettings | null }) {
  const [saving, setSaving] = useState(false)
  const [logo, setLogo] = useState<File | null>(null)
  if (!settings) return <><div className="page-heading"><div><p className="eyebrow">Boutique</p><h1>Paramètres</h1></div></div><div className="data-notice">La ligne de configuration (id = 1) est absente de la base. Aucun changement n’a été appliqué.</div></>
  const legal = settings.legal_info && typeof settings.legal_info === 'object' ? settings.legal_info as Record<string, string> : {}
  const socials = settings.social_links && typeof settings.social_links === 'object' ? settings.social_links as Record<string, string> : {}

  async function save(formData: FormData) {
    const values = { company_name: String(formData.get('company_name') ?? ''), whatsapp_number: String(formData.get('whatsapp_number') ?? ''), phone: String(formData.get('phone') ?? ''), email: String(formData.get('email') ?? ''), address: String(formData.get('address') ?? ''), currency: String(formData.get('currency') ?? ''), default_waste_percent: Number(formData.get('default_waste_percent')), rc: String(formData.get('rc') ?? ''), nif: String(formData.get('nif') ?? ''), nis: String(formData.get('nis') ?? ''), ai: String(formData.get('ai') ?? ''), document_footer: String(formData.get('document_footer') ?? ''), instagram: String(formData.get('instagram') ?? ''), facebook: String(formData.get('facebook') ?? ''), website: String(formData.get('website') ?? '') }
    const parsed = settingsSchema.safeParse(values)
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? 'Vérifiez les champs.'); return }
    setSaving(true)
    const supabase = createClient()
    let logo_url = settings?.logo_url ?? null
    if (logo) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(logo.type) || logo.size > 5 * 1024 * 1024) { setSaving(false); toast.error('Choisissez une image JPEG, PNG ou WebP de 5 Mo maximum.'); return }
      const path = `site/logo-${crypto.randomUUID()}.${logo.name.split('.').pop()?.toLowerCase() || 'webp'}`
      const { error } = await supabase.storage.from('site-assets').upload(path, logo, { contentType: logo.type, upsert: false })
      if (error) { setSaving(false); toast.error('Le logo n’a pas pu être téléversé.'); return }
      logo_url = supabase.storage.from('site-assets').getPublicUrl(path).data.publicUrl
    }
    const { error } = await supabase.from('site_settings').update({ company_name: parsed.data.company_name, whatsapp_number: parsed.data.whatsapp_number || null, phone: parsed.data.phone || null, email: parsed.data.email || null, address: parsed.data.address || null, logo_url, currency: parsed.data.currency, default_waste_percent: parsed.data.default_waste_percent, legal_info: { rc: parsed.data.rc, nif: parsed.data.nif, nis: parsed.data.nis, ai: parsed.data.ai }, document_footer: parsed.data.document_footer || null, social_links: { instagram: parsed.data.instagram, facebook: parsed.data.facebook, website: parsed.data.website }, updated_at: new Date().toISOString() }).eq('id', 1)
    setSaving(false)
    if (error) { toast.error('Les paramètres n’ont pas pu être enregistrés.'); return }
    setLogo(null); toast.success('Paramètres enregistrés.')
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">Identité et documents</p><h1>Paramètres</h1><p>Coordonnées, identité de la boutique et informations qui apparaissent sur les documents.</p></div><button className="button-primary" type="submit" form="settings-form" disabled={saving}>{saving ? <LoaderCircle className="spin" /> : <Check />} {saving ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    <form id="settings-form" action={save} className="settings-layout"><div className="settings-main"><section className="panel editor-panel"><div className="panel-header"><div><h2>Informations de l’entreprise</h2><p>Coordonnées officielles de HB Distribution</p></div></div><div className="form-grid"><label>Nom de l’entreprise<input name="company_name" defaultValue={settings.company_name} required maxLength={140} /></label><label>Téléphone<input name="phone" defaultValue={settings.phone ?? ''} maxLength={40} /></label><label>E-mail<input name="email" type="email" defaultValue={settings.email ?? ''} /></label><label>WhatsApp international<input name="whatsapp_number" defaultValue={settings.whatsapp_number ?? ''} placeholder="213..." /><span className="field-hint">Indicatif pays, chiffres uniquement. Le signe + est facultatif.</span></label><label className="full-field">Adresse<input name="address" defaultValue={settings.address ?? ''} maxLength={400} /></label><label>Devise<input name="currency" defaultValue={settings.currency} maxLength={12} required /></label><label>Pourcentage de perte par défaut<input name="default_waste_percent" type="number" min="0" max="100" step="0.1" defaultValue={settings.default_waste_percent} required /></label></div></section><section className="panel editor-panel"><div className="panel-header"><div><h2>Informations légales</h2><p>Utilisées sur les bons et documents imprimés</p></div></div><div className="form-grid form-grid-2"><label>RC<input name="rc" defaultValue={legal.rc ?? ''} /></label><label>NIF<input name="nif" defaultValue={legal.nif ?? ''} /></label><label>NIS<input name="nis" defaultValue={legal.nis ?? ''} /></label><label>AI<input name="ai" defaultValue={legal.ai ?? ''} /></label></div></section><section className="panel editor-panel"><div className="panel-header"><div><h2>Réseaux et pied de page</h2><p>Liens de la boutique et texte des documents</p></div></div><div className="form-grid"><label>Instagram<input name="instagram" type="url" defaultValue={socials.instagram ?? ''} /></label><label>Facebook<input name="facebook" type="url" defaultValue={socials.facebook ?? ''} /></label><label className="full-field">Site web<input name="website" type="url" defaultValue={socials.website ?? ''} /></label><label className="full-field">Pied de page des documents<textarea name="document_footer" rows={3} defaultValue={settings.document_footer ?? ''} maxLength={1500} /></label></div></section></div><aside className="settings-side"><section className="panel editor-panel"><div className="panel-header"><div><h2>Logo de l’entreprise</h2><p>Affiché sur la boutique et les documents imprimés</p></div></div>{settings.logo_url && !logo && <img className="settings-logo" src={settings.logo_url} alt="Logo actuel de l’entreprise" />}<label className="upload-zone"><Upload aria-hidden="true" /><strong>{logo?.name ?? 'Choisir un fichier'}</strong><span>JPG, PNG ou WebP · 5 Mo maximum</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setLogo(event.target.files?.[0] ?? null)} /></label></section><div className="data-notice">Dernière mise à jour : {new Date(settings.updated_at).toLocaleString('fr-DZ')}</div></aside></form>
  </>
}
