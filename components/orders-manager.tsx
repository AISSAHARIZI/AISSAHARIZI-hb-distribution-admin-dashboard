'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { OrderRow } from '@/lib/database.types'

const labels: Record<string, string> = { new: 'Nouvelle', confirmed: 'Confirmée', preparing: 'En préparation', delivered: 'Livrée', cancelled: 'Annulée' }

export function OrdersManager({ orders }: { orders: OrderRow[] }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const filtered = useMemo(() => orders.filter((order) => {
    const query = search.trim().toLocaleLowerCase('fr')
    const timestamp = new Date(order.created_at).toISOString().slice(0, 10)
    const textMatch = !query || [order.order_number, order.customer_name, order.phone].some((value) => value.toLocaleLowerCase('fr').includes(query))
    return textMatch && (status === 'all' || order.status === status) && (!from || timestamp >= from) && (!to || timestamp <= to)
  }), [orders, search, status, from, to])
  return <>
    <div className="page-heading"><div><p className="eyebrow">Ventes</p><h1>Commandes</h1><p>Consultez les demandes clients et suivez leur traitement.</p></div></div>
    <section className="panel product-panel" aria-label="Liste des commandes"><div className="manager-toolbar"><label className="search-box"><Search aria-hidden="true" /><span className="sr-only">Rechercher commandes</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="N° commande, client ou téléphone…" /></label><select aria-label="Filtrer par statut" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Tous les statuts</option>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><label className="date-filter">Du<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label className="date-filter">Au<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label></div><div className="table-wrap"><table className="data-table"><thead><tr><th>Commande</th><th>Client</th><th>Date</th><th>Quantité</th><th>Surface</th><th>Total</th><th>Statut</th><th></th></tr></thead><tbody>{filtered.map((order) => <tr key={order.id}><td><Link href={`/orders/${order.id}`}>{order.order_number}</Link></td><td className="customer-cell"><strong>{order.customer_name}</strong><span>{order.phone}</span></td><td>{new Date(order.created_at).toLocaleDateString('fr-DZ')}</td><td>{Number(order.total_quantity).toLocaleString('fr-DZ')}</td><td>{Number(order.total_area_m2).toLocaleString('fr-DZ')} m²</td><td>{Number(order.total_amount).toLocaleString('fr-DZ')} DA</td><td><span className={`status-pill status-${order.status}`}>{labels[order.status] ?? order.status}</span></td><td><Link className="text-link" href={`/orders/${order.id}`}>Détails</Link></td></tr>)}{filtered.length === 0 && <tr><td colSpan={8} className="empty-state">{orders.length ? 'Aucune commande ne correspond à ces filtres.' : 'Aucune commande reçue pour le moment.'}</td></tr>}</tbody></table></div><div className="manager-footer">{filtered.length} commande{filtered.length === 1 ? '' : 's'} affichée{filtered.length === 1 ? '' : 's'}</div></section>
  </>
}
