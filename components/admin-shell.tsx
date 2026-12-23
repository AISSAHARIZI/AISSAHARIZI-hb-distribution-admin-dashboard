'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Bell, Boxes, ChevronRight, LayoutDashboard, LogOut, Menu, Package, Settings2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const navigation = [
  { href: '/dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { href: '/products', label: 'Produits', icon: Package },
  { href: '/categories', label: 'Catégories', icon: Boxes },
  { href: '/pages', label: 'Pages & contenu', icon: ChevronRight },
  { href: '/orders', label: 'Commandes', icon: Bell },
  { href: '/settings', label: 'Paramètres', icon: Settings2 },
]

const titleByPath: Record<string, string> = {
  '/dashboard': 'Vue d’ensemble',
  '/products': 'Produits',
  '/categories': 'Catégories',
  '/pages': 'Pages & contenu',
  '/orders': 'Commandes',
  '/settings': 'Paramètres',
}

export function AdminShell({ children, email }: { children: React.ReactNode; email: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const currentTitle = titleByPath[pathname] ?? 'Administration'

  async function signOut() {
    setSigningOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <div className={`admin-frame${menuOpen ? ' sidebar-open' : ''}`}>
      {menuOpen && <button className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu" />}
      <aside className="admin-sidebar" aria-label="Navigation principale">
        <Link className="admin-brand" href="/dashboard" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true">HB</span>
          <span className="brand-copy"><strong>HB Distribution</strong><span>Administration</span></span>
        </Link>
        <p className="nav-label">Espace de gestion</p>
        <nav className="admin-nav">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`))
            return <Link key={href} href={href} aria-current={active ? 'page' : undefined} onClick={() => setMenuOpen(false)}><Icon aria-hidden="true" /><span>{label}</span></Link>
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><strong>Gestion sécurisée</strong>Les données du magasin sont accessibles selon vos autorisations administrateur.</div>
          <div className="sidebar-account">
            <span className="account-avatar" aria-hidden="true">{email.slice(0, 1).toUpperCase() || 'A'}</span>
            <span className="account-copy"><strong>{email || 'Administrateur'}</strong><span>Compte administrateur</span></span>
            <button className="icon-button logout-button" type="button" onClick={signOut} disabled={signingOut} aria-label="Se déconnecter" title="Se déconnecter"><LogOut /></button>
          </div>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-context">
            <button className="icon-button mobile-menu" type="button" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu"><Menu /></button>
            <span>HB Distribution</span><ChevronRight aria-hidden="true" /><strong>{currentTitle}</strong>
          </div>
          <div className="topbar-actions"><span className="topbar-date">Espace privé · Algérie</span><span className="account-avatar" aria-label={`Connecté : ${email}`}>{email.slice(0, 1).toUpperCase() || 'A'}</span></div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  )
}
