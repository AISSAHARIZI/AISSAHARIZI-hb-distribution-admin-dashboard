import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { AdminShell } from '@/components/admin-shell'

const sectionCopy: Record<string, { title: string; description: string; link: string; action: string }> = {
  products: { title: 'Produits', description: 'Gérez le catalogue, les prix et les niveaux de stock de HB Distribution.', link: '/dashboard', action: 'Retour au tableau de bord' },
  categories: { title: 'Catégories', description: 'Organisez les collections de produits pour la boutique.', link: '/products', action: 'Consulter les produits' },
  pages: { title: 'Pages & contenu', description: 'Gérez les contenus éditoriaux publiés sur la boutique.', link: '/dashboard', action: 'Retour au tableau de bord' },
  orders: { title: 'Commandes', description: 'Suivez les demandes reçues et leur progression.', link: '/dashboard', action: 'Consulter les dernières commandes' },
  settings: { title: 'Paramètres', description: 'Configurez les informations de votre entreprise et de votre boutique.', link: '/dashboard', action: 'Retour au tableau de bord' },
}

export function SectionPage({ section, email }: { section: keyof typeof sectionCopy; email: string }) {
  const content = sectionCopy[section]
  return <AdminShell email={email}>
    <div className="page-heading"><div><p className="eyebrow">Espace de gestion</p><h1>{content.title}</h1><p>{content.description}</p></div></div>
    <section className="panel section-placeholder">
      <span className="eyebrow">Interface en cours de restauration</span>
      <h2>{content.title}</h2>
      <p>Le code de cette section n’était pas présent dans le dépôt relié. Le tableau de bord et la connexion sécurisée ont été restaurés à partir des éléments conservés dans la conversation.</p>
      <Link className="button-primary" href={content.link}>{content.action}<ArrowUpRight aria-hidden="true" /></Link>
    </section>
  </AdminShell>
}
