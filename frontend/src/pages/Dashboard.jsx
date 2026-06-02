import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, Users, ShoppingCart, AlertTriangle, TrendingUp, ArrowRight } from 'lucide-react'
import { dashboardApi } from '../api/client'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    dashboardApi.getStats()
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      {/* Top Bar */}
      <div className="topbar">
        <div>
          <div className="topbar-title">Dashboard</div>
          <div className="topbar-subtitle">Overview of your inventory & orders</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TrendingUp size={16} color="var(--accent-green)" />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Live data</span>
        </div>
      </div>

      <div className="page-container">
        {loading && <div className="spinner" />}

        {error && (
          <div style={{
            background: 'rgba(252,129,129,0.1)', border: '1px solid rgba(252,129,129,0.3)',
            borderRadius: 'var(--radius-md)', padding: '16px 20px', color: 'var(--accent-red)',
            marginBottom: 24, fontSize: 14
          }}>
            ⚠️ Could not connect to backend: {error}. Make sure the API is running.
          </div>
        )}

        {stats && (
          <>
            {/* Stats Grid */}
            <div className="stats-grid">
              <div className="stat-card blue">
                <div className="stat-icon blue"><Package size={22} /></div>
                <div>
                  <div className="stat-value">{stats.total_products}</div>
                  <div className="stat-label">Total Products</div>
                </div>
              </div>
              <div className="stat-card purple">
                <div className="stat-icon purple"><Users size={22} /></div>
                <div>
                  <div className="stat-value">{stats.total_customers}</div>
                  <div className="stat-label">Total Customers</div>
                </div>
              </div>
              <div className="stat-card green">
                <div className="stat-icon green"><ShoppingCart size={22} /></div>
                <div>
                  <div className="stat-value">{stats.total_orders}</div>
                  <div className="stat-label">Total Orders</div>
                </div>
              </div>
              <div className="stat-card orange">
                <div className="stat-icon red"><AlertTriangle size={22} /></div>
                <div>
                  <div className="stat-value">{stats.low_stock_count}</div>
                  <div className="stat-label">Low Stock Alerts</div>
                </div>
              </div>
            </div>

            {/* Low Stock Table */}
            <div className="card">
              <div className="section-header" style={{ marginBottom: 20 }}>
                <div>
                  <div className="section-title" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AlertTriangle size={18} color="var(--accent-orange)" />
                    Low Stock Products
                  </div>
                  <div className="section-subtitle">Products with 10 or fewer units remaining</div>
                </div>
                <Link to="/products" className="btn btn-ghost btn-sm">
                  View All <ArrowRight size={14} />
                </Link>
              </div>

              {stats.low_stock_products.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)', fontSize: 14 }}>
                  ✅ All products are well stocked!
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.low_stock_products.map((p) => (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 600 }}>{p.name}</td>
                          <td>
                            <code style={{ background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}>
                              {p.sku}
                            </code>
                          </td>
                          <td>${parseFloat(p.price).toFixed(2)}</td>
                          <td>
                            <span style={{ fontWeight: 700, color: p.quantity_in_stock === 0 ? 'var(--accent-red)' : 'var(--accent-orange)' }}>
                              {p.quantity_in_stock}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${p.quantity_in_stock === 0 ? 'badge-cancelled' : 'badge-low-stock'}`}>
                              {p.quantity_in_stock === 0 ? 'Out of Stock' : 'Low Stock'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px,1fr))', gap: 16, marginTop: 24 }}>
              {[
                { to: '/products', label: 'Add Product',  sub: 'Manage your inventory',      icon: Package,      color: 'var(--accent-blue)' },
                { to: '/customers',label: 'Add Customer', sub: 'Register new customers',     icon: Users,        color: 'var(--accent-purple)' },
                { to: '/orders',   label: 'Place Order',  sub: 'Create a new order',         icon: ShoppingCart, color: 'var(--accent-green)' },
              ].map(({ to, label, sub, icon: Icon, color }) => (
                <Link key={to} to={to} className="card" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer' }}>
                  <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={20} color={color} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>{label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{sub}</div>
                  </div>
                  <ArrowRight size={16} color="var(--text-muted)" style={{ marginLeft: 'auto' }} />
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}
