import { useEffect, useState } from 'react'
import { ShoppingCart, Plus, Trash2, X, Search, Eye } from 'lucide-react'
import { ordersApi, customersApi, productsApi } from '../api/client'
import { useToast } from '../context/ToastContext'

/* ── Modals ──────────────────────────────────────────────────────────────── */

function OrderModal({ onClose, onSaved }) {
  const { addToast } = useToast()
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [items, setItems] = useState([{ product_id: '', quantity: '1' }])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([customersApi.getAll(), productsApi.getAll()])
      .then(([customersData, productsData]) => {
        setCustomers(customersData)
        setProducts(productsData)
      })
      .catch((err) => addToast('Failed to load customers or products: ' + err.message, 'error'))
      .finally(() => setLoading(false))
  }, [])

  const handleAddItem = () => {
    setItems((p) => [...p, { product_id: '', quantity: '1' }])
  }

  const handleRemoveItem = (index) => {
    setItems((p) => p.filter((_, i) => i !== index))
    // Clear errors for the removed index by resetting errors object
    setErrors({})
  }

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    )
    setErrors((p) => ({ ...p, [`item_${index}_${field}`]: '', general: '' }))
  }

  const itemSubtotal = (item) => {
    const prod = products.find((p) => p.id === parseInt(item.product_id))
    if (prod && item.quantity && !isNaN(item.quantity)) {
      return (parseFloat(prod.price) * parseInt(item.quantity)).toFixed(2)
    }
    return '0.00'
  }

  const runningTotal = items.reduce((sum, item) => {
    const prod = products.find((p) => p.id === parseInt(item.product_id))
    if (prod && item.quantity && !isNaN(item.quantity)) {
      return sum + parseFloat(prod.price) * parseInt(item.quantity)
    }
    return sum
  }, 0)

  const validate = () => {
    const e = {}
    if (!selectedCustomerId) e.customer = 'Customer selection is required'
    
    if (items.length === 0) {
      e.general = 'At least one product must be added'
    } else {
      const productQuantities = {}
      items.forEach((item, index) => {
        if (!item.product_id) {
          e[`item_${index}_product`] = 'Product is required'
        } else {
          const qty = parseInt(item.quantity)
          if (isNaN(qty) || qty <= 0) {
            e[`item_${index}_quantity`] = 'Qty must be > 0'
          } else {
            productQuantities[item.product_id] = (productQuantities[item.product_id] || 0) + qty
          }
        }
      })

      // Cross-reference aggregate quantities with database stock
      items.forEach((item, index) => {
        if (item.product_id) {
          const prod = products.find((p) => p.id === parseInt(item.product_id))
          if (prod) {
            const aggQty = productQuantities[item.product_id]
            if (aggQty > prod.quantity_in_stock) {
              e[`item_${index}_quantity`] = `Insufficient stock. Max available: ${prod.quantity_in_stock}`
            }
          }
        }
      })
    }
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }

    setSaving(true)
    try {
      const payload = {
        customer_id: parseInt(selectedCustomerId),
        items: items.map((item) => ({
          product_id: parseInt(item.product_id),
          quantity: parseInt(item.quantity),
        })),
      }
      await ordersApi.create(payload)
      addToast('Order placed successfully!', 'success')
      onSaved()
      onClose()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">Place New Order</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        {loading ? (
          <div className="modal-body"><div className="spinner" /></div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {/* Customer selection */}
              <div className="form-group">
                <label>Select Customer *</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => {
                    setSelectedCustomerId(e.target.value)
                    setErrors((p) => ({ ...p, customer: '' }))
                  }}
                  className={errors.customer ? 'input-error' : ''}
                >
                  <option value="">-- Choose Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.email})
                    </option>
                  ))}
                </select>
                {errors.customer && <span className="field-error">{errors.customer}</span>}
              </div>

              {/* Items List */}
              <div style={{ marginTop: 8 }}>
                <label style={{ display: 'block', marginBottom: 8 }}>Order Items *</label>
                {errors.general && <div className="field-error" style={{ marginBottom: 12 }}>{errors.general}</div>}
                
                <div className="order-items-list">
                  {items.map((item, index) => (
                    <div key={index}>
                      <div className="order-item-row">
                        {/* Product Select */}
                        <select
                          value={item.product_id}
                          onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                          className={errors[`item_${index}_product`] ? 'input-error' : ''}
                          style={{ flex: 1 }}
                        >
                          <option value="">-- Select Product --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id} disabled={p.quantity_in_stock <= 0}>
                              {p.name} ({p.sku}) - ${parseFloat(p.price).toFixed(2)} (Stock: {p.quantity_in_stock})
                            </option>
                          ))}
                        </select>

                        {/* Quantity */}
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          style={{ width: 80 }}
                          className={errors[`item_${index}_quantity`] ? 'input-error' : ''}
                        />

                        {/* Subtotal */}
                        <span style={{ minWidth: 80, textAlign: 'right', fontSize: 14, fontWeight: 600 }}>
                          ${itemSubtotal(item)}
                        </span>

                        {/* Delete button */}
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => handleRemoveItem(index)}
                          disabled={items.length === 1}
                        >
                          <X size={15} />
                        </button>
                      </div>
                      
                      {/* Errors beneath the row */}
                      {errors[`item_${index}_product`] && (
                        <div className="field-error" style={{ marginLeft: 4, marginTop: 4 }}>{errors[`item_${index}_product`]}</div>
                      )}
                      {errors[`item_${index}_quantity`] && (
                        <div className="field-error" style={{ marginLeft: 4, marginTop: 4 }}>{errors[`item_${index}_quantity`]}</div>
                      )}
                    </div>
                  ))}
                </div>

                <button type="button" className="btn btn-ghost add-item-btn" onClick={handleAddItem}>
                  <Plus size={14} /> Add Product
                </button>
              </div>

              {/* Total Summary */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 20,
                padding: '16px 20px',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)'
              }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Total Order Amount:</span>
                <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-blue)' }}>
                  ${runningTotal.toFixed(2)}
                </span>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Placing Order…' : 'Place Order'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function OrderDetailModal({ orderId, onClose }) {
  const { addToast } = useToast()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ordersApi.getById(orderId)
      .then(setOrder)
      .catch((err) => addToast('Failed to load order details: ' + err.message, 'error'))
      .finally(() => setLoading(false))
  }, [orderId])

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">Order Details #{orderId}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div className="spinner" />
          ) : !order ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Could not load order details.</div>
          ) : (
            <>
              {/* Customer and info grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 20,
                paddingBottom: 20,
                borderBottom: '1px solid var(--border)'
              }}>
                <div>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: 0.5, marginBottom: 8 }}>
                    Customer Info
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)' }}>
                    {order.customer?.full_name || 'Unknown'}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--accent-blue)', marginTop: 4 }}>
                    {order.customer?.email}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {order.customer?.phone || '—'}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: 0.5, marginBottom: 8 }}>
                    Order Info
                  </div>
                  <div>
                    <span className="badge badge-confirmed" style={{ textTransform: 'capitalize' }}>
                      {order.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 8 }}>
                    Date: {new Date(order.created_at).toLocaleString()}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent-blue)', marginTop: 8 }}>
                    Total: ${parseFloat(order.total_amount).toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div>
                <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: 0.5, marginBottom: 12 }}>
                  Products Ordered
                </div>
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th style={{ textAlign: 'right' }}>Unit Price</th>
                        <th style={{ textAlign: 'center' }}>Quantity</th>
                        <th style={{ textAlign: 'right' }}>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items?.map((item) => (
                        <tr key={item.id}>
                          <td style={{ fontWeight: 600 }}>{item.product?.name || 'Deleted Product'}</td>
                          <td>
                            <code style={{ background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>
                              {item.product?.sku || 'N/A'}
                            </code>
                          </td>
                          <td style={{ textAlign: 'right' }}>${parseFloat(item.unit_price).toFixed(2)}</td>
                          <td style={{ textAlign: 'center', fontWeight: 600 }}>{item.quantity}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--accent-blue)' }}>
                            ${(parseFloat(item.unit_price) * item.quantity).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

function ConfirmDeleteModal({ order, onClose, onConfirm, loading }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-body" style={{ textAlign: 'center', paddingTop: 32 }}>
          <div className="confirm-icon"><Trash2 size={26} /></div>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Cancel Order?</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Are you sure you want to cancel order <strong style={{ color: 'var(--text-primary)' }}>#{order.id}</strong>?
            This will restore the product stock and remove the order record.
          </p>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center', gap: 12 }}>
          <button className="btn btn-ghost" onClick={onClose}>No, Keep Order</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Cancelling…' : 'Cancel Order'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Main Page ───────────────────────────────────────────────────────────── */

export default function Orders() {
  const { addToast } = useToast()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [selectedOrderDetailId, setSelectedOrderDetailId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = () => {
    setLoading(true)
    ordersApi.getAll()
      .then(setOrders)
      .catch((e) => addToast('Failed to load orders: ' + e.message, 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await ordersApi.delete(deleteTarget.id)
      addToast('Order cancelled and inventory restored.', 'success')
      setDeleteTarget(null)
      load()
    } catch (e) {
      addToast(e.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const filtered = orders.filter((o) => {
    const orderIdStr = String(o.id)
    const customerName = o.customer?.full_name?.toLowerCase() || ''
    const searchQuery = search.toLowerCase()
    
    // Check if any product matches the search (SKU or Name)
    const matchesProduct = o.items?.some((item) =>
      item.product?.name?.toLowerCase().includes(searchQuery) ||
      item.product?.sku?.toLowerCase().includes(searchQuery)
    )

    return (
      orderIdStr.includes(searchQuery) ||
      customerName.includes(searchQuery) ||
      matchesProduct
    )
  })

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">Orders</div>
          <div className="topbar-subtitle">{orders.length} total orders processed</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowOrderModal(true)}>
          <Plus size={16} /> Place Order
        </button>
      </div>

      <div className="page-container">
        {/* Search */}
        <div style={{ marginBottom: 20, maxWidth: 360 }}>
          <div className="search-bar">
            <Search className="search-icon" />
            <input
              placeholder="Search by ID, customer or product…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Orders Table */}
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Products</th>
                <th>Total Price</th>
                <th>Date Placed</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr className="loading-row"><td colSpan={7}>Loading orders…</td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr className="loading-row">
                  <td colSpan={7}>
                    <div className="empty-state">
                      <ShoppingCart size={48} className="empty-state-icon" style={{ display: 'block', margin: '0 auto 12px' }} />
                      <h3>No orders found</h3>
                      <p>Place your first order to get started.</p>
                    </div>
                  </td>
                </tr>
              )}
              {!loading && filtered.map((o) => (
                <tr key={o.id}>
                  <td>
                    <code style={{ background: 'rgba(255,255,255,0.06)', padding: '4px 8px', borderRadius: 4, fontSize: 13, fontWeight: 700 }}>
                      #{o.id}
                    </code>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.customer?.full_name || 'Unknown'}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{o.customer?.email}</div>
                  </td>
                  <td>
                    <div style={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {o.items?.map((item) => `${item.product?.name || 'Product'} (x${item.quantity})`).join(', ') || 'No products'}
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--accent-green)' }}>
                    ${parseFloat(o.total_amount).toFixed(2)}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {new Date(o.created_at).toLocaleString()}
                  </td>
                  <td>
                    <span className="badge badge-confirmed" style={{ textTransform: 'capitalize' }}>
                      {o.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        title="View Details"
                        onClick={() => setSelectedOrderDetailId(o.id)}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        className="btn btn-danger btn-icon btn-sm"
                        title="Cancel Order"
                        onClick={() => setDeleteTarget(o)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showOrderModal && (
        <OrderModal
          onClose={() => setShowOrderModal(false)}
          onSaved={load}
        />
      )}

      {selectedOrderDetailId && (
        <OrderDetailModal
          orderId={selectedOrderDetailId}
          onClose={() => setSelectedOrderDetailId(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          order={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          loading={deleting}
        />
      )}
    </>
  )
}
