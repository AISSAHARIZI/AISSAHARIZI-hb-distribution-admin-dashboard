'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

export function LoginForm({ denied, setup }: { denied: boolean; setup: boolean }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const supabase = createClient()
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) {
        const message = error.status === 429
          ? 'Trop de tentatives. Veuillez réessayer plus tard.'
          : error.code === 'email_not_confirmed'
            ? 'Confirmez votre adresse e-mail avant de vous connecter.'
            : 'Adresse e-mail ou mot de passe invalide.'
        toast.error(message)
        return
      }
      const { data: isAdmin, error: adminError } = await supabase.rpc('is_admin')
      if (adminError || !isAdmin) {
        await supabase.auth.signOut()
        toast.error('Accès refusé', { description: 'Ce compte ne dispose pas des droits administrateur.' })
        return
      }
      router.replace('/dashboard')
      router.refresh()
    } catch {
      toast.error('Connexion impossible', { description: 'Vérifiez votre connexion puis réessayez.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      {denied && <div className="login-denied" role="alert">Accès refusé. Vérifiez que votre compte est autorisé.</div>}
      {setup && <div className="login-denied" role="alert">La connexion au service n’est pas configurée.</div>}
      <label htmlFor="email">Adresse e-mail</label>
      <div className="login-input-wrap"><Mail aria-hidden="true" /><input id="email" type="email" autoComplete="username" placeholder="nom@entreprise.dz" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
      <label className="password-label" htmlFor="password">Mot de passe</label>
      <div className="login-input-wrap"><LockKeyhole aria-hidden="true" /><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Votre mot de passe" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} /><button type="button" className="show-password" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>{showPassword ? <EyeOff /> : <Eye />}</button></div>
      <button className="login-submit" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" aria-hidden="true" /> : null}<span>{busy ? 'Connexion…' : 'Se connecter'}</span>{!busy && <ArrowRight aria-hidden="true" />}</button>
    </form>
  )
}
