import type { Metadata, Viewport } from 'next'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'HB Distribution · Administration', template: '%s · HB Distribution' },
  description: 'Espace de gestion privé de HB Distribution.',
  robots: { index: false, follow: false, noarchive: true },
}

export const viewport: Viewport = {
  themeColor: '#f6f7f4',
  width: 'device-width',
  initialScale: 1,
  userScalable: false,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className="bg-background">
      <body className="font-sans">
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  )
}
