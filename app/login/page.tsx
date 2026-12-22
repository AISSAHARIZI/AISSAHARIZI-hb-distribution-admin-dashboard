import type { Metadata } from 'next'
import { LoginForm } from '@/components/login-form'

export const metadata: Metadata = { title: 'Connexion' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ denied?: string; setup?: string }> }) {
  const params = await searchParams
  return (
    <main className="login-page">
      <section className="login-brand-panel" aria-label="HB Distribution">
        <div className="brand-mark" aria-hidden="true">HB</div>
        <div className="login-brand-inner">
          <p className="eyebrow">HB Distribution · Algérie</p>
          <h1>La matière, <em>maîtrisée.</em></h1>
          <p className="login-brand-copy">Un espace privé pour piloter vos produits, commandes et contenus avec précision.</p>
        </div>
        <div className="login-side-note">FAUX MARBRE · DEPUIS L’ALGÉRIE</div>
      </section>
      <section className="login-form-panel">
        <div className="login-form-wrap">
          <div className="login-mobile-brand"><span className="brand-mark" aria-hidden="true">HB</span><strong>HB Distribution</strong></div>
          <p className="eyebrow">Espace d’administration</p>
          <h2>Bon retour.</h2>
          <p className="login-intro">Connectez-vous avec votre compte administrateur.</p>
          <LoginForm denied={params.denied === '1'} setup={params.setup === '1'} />
          <p className="login-footer">Accès réservé à l’équipe HB Distribution.</p>
        </div>
      </section>
    </main>
  )
}
