'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { ArrowUpRight, Boxes, ChartNoAxesColumnIncreasing, CircleDollarSign, ClipboardList, PackageCheck } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import type { OrderRow } from '@/lib/database.types'

type ChartPoint = { label: string; count: number }
type Props = { todayOrders: number | null; newOrders: number | null; monthlyRevenue: number | null; lowStock: number | null; recentOrders: OrderRow[]; chart: ChartPoint[]; dataUnavailable: boolean }

const statusLabel: Record<OrderRow['status'], string> = {
  new: 'Nouvelle', confirmed: 'Confirmée', preparing: 'En préparation', delivered: 'Livrée', cancelled: 'Annulée',
}

const money = new Intl.NumberFormat('fr-DZ', { style: 'currency', currency: 'DZD', maximumFractionDigits: 0 })
const dateTime = new Intl.DateTimeFormat('fr-DZ', { day: '2-digit', month: 'short' })

function formatValue(value: number | null, suffix = '') {
  return value === null ? '—' : `${new Intl.NumberFormat('fr-FR').format(value)}${suffix}`
}

function OrdersChart({ points }: { points: ChartPoint[] }) {
  const values = points.map((point) => point.count)
  const max = Math.max(1, ...values)
  const coords = values.map((value, index) => {
    const x = values.length < 2 ? 0 : (index / (values.length - 1)) * 600
    const y = 148 - (value / max) * 125
    return `${x},${y}`
  }).join(' ')
  const area = values.length ? `0,148 ${coords} 600,148` : ''
  return <>
    <svg className="chart-svg" viewBox="0 0 600 160" role="img" aria-label="Nombre de commandes par jour sur les 30 derniers jours" preserveAspectRatio="none">
      {[25, 65, 105, 148].map((y) => <line key={y} className="chart-gridline" x1="0" x2="600" y1={y} y2={y} />)}
      {values.length > 0 && <><polygon className="chart-area" points={area} /><polyline className="chart-line" points={coords} /></>}
    </svg>
    <div className="chart-labels"><span>Il y a 30 jours</span><span>Il y a 20 jours</span><span>Il y a 10 jours</span><span>Aujourd’hui</span></div>
  </>
}

export function DashboardOverview({ todayOrders, newOrders, monthlyRevenue, lowStock, recentOrders, chart, dataUnavailable }: Props) {
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel('admin-orders-feed').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
      const orderNumber = typeof payload.new.order_number === 'string' ? payload.new.order_number : 'nouvelle commande'
      toast('Nouvelle commande', { description: orderNumber })
    }).subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [])

  return <>
    <div className="page-heading">
      <div><p className="eyebrow">HB Distribution · Tableau de bord</p><h1>Bonjour, bienvenue.</h1><p>Une vue claire de l’activité de votre boutique, des commandes et des stocks.</p></div>
      <Link className="button-primary" href="/orders">Voir les commandes <ArrowUpRight aria-hidden="true" /></Link>
    </div>
    {dataUnavailable && <div className="data-notice" role="status">Les données sont momentanément indisponibles. Vérifiez les droits de lecture du compte administrateur et réessayez.</div>}
    <section className="kpi-grid" aria-label="Indicateurs clés">
      <article className="kpi-card"><div className="kpi-top"><span>Commandes aujourd’hui</span><span className="kpi-icon"><ClipboardList aria-hidden="true" /></span></div><strong className="kpi-value">{formatValue(todayOrders)}</strong><p className="kpi-foot">Volume reçu depuis minuit</p></article>
      <article className="kpi-card"><div className="kpi-top"><span>Nouvelles commandes</span><span className="kpi-icon"><PackageCheck aria-hidden="true" /></span></div><strong className="kpi-value">{formatValue(newOrders)}</strong><p className="kpi-foot"><b>À traiter</b> dans votre espace</p></article>
      <article className="kpi-card"><div className="kpi-top"><span>Chiffre d’affaires</span><span className="kpi-icon"><CircleDollarSign aria-hidden="true" /></span></div><strong className="kpi-value">{monthlyRevenue === null ? '—' : money.format(monthlyRevenue)}</strong><p className="kpi-foot">Depuis le début du mois · hors annulations</p></article>
      <article className="kpi-card"><div className="kpi-top"><span>Stocks à surveiller</span><span className="kpi-icon"><Boxes aria-hidden="true" /></span></div><strong className="kpi-value">{formatValue(lowStock)}</strong><p className="kpi-foot">Produits actifs avec 5 unités ou moins</p></article>
    </section>
    <section className="dashboard-grid" aria-label="Activité récente">
      <article className="panel">
        <div className="panel-header"><div><h2>Commandes reçues</h2><p>Évolution sur les 30 derniers jours</p></div><ChartNoAxesColumnIncreasing aria-hidden="true" size={17} color="var(--muted-ink)" /></div>
        <div className="chart-wrap"><div className="chart-summary"><strong>{formatValue(chart.reduce((sum, point) => sum + point.count, 0))}</strong><span>commandes hors annulations</span></div><OrdersChart points={chart} /></div>
      </article>
      <article className="panel">
        <div className="panel-header"><div><h2>Dernières commandes</h2><p>Les commandes les plus récentes</p></div><Link className="text-link" href="/orders">Tout voir</Link></div>
        {recentOrders.length === 0 ? <div className="empty-state">Aucune commande récente à afficher.</div> : <div className="activity-list">{recentOrders.map((order) => <Link className="activity-item" href={`/orders/${order.id}`} key={order.id}>
          <span className="activity-marker" aria-hidden="true" />
          <span className="activity-copy"><strong>{order.order_number}</strong><span>{order.customer_name} · {dateTime.format(new Date(order.created_at))}</span></span>
          <span className="activity-amount">{money.format(Number(order.total_amount) || 0)}</span>
        </Link>)}</div>}
      </article>
    </section>
    <Link className="inventory-strip" href="/products?filter=low-stock">
      <span className="inventory-icon"><Boxes aria-hidden="true" /></span>
      <span className="inventory-copy"><strong>État du stock</strong><span>Consultez les produits dont le stock est bas et préparez le réassort.</span></span>
      <span className="inventory-value">{formatValue(lowStock)}</span>
      <ArrowUpRight aria-hidden="true" size={15} color="var(--muted-ink)" />
    </Link>
  </>
}
