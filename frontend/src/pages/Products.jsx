import { useEffect, useState } from 'react'
import { Package, Plus, Pencil, Trash2, X, Search } from 'lucide-react'
import { productsApi } from '../api/client'
import { useToast } from '../context/ToastContext'

/* ── Modals ──────────────────────────────────────────────────────────────── */
function ProductModal({ product, onClose, onSaved }) {
  const { addToast } = useToast()
  const isEdit = Boolean(product)
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    description: product?.description || '',
    price: product?.price || '',
    quantity_in_stock: product?.quantity_in_stock ?? '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.sku.trim()) e.sku = 'SKU is required'
    if (!form.price || isNaN(form.price) || Number(form.price) <= 0) e.price = 'Price must be > 0'
    if (form.quantity_in_stock === '' || isNaN(form.quantity_in_stock) || Number(form.quantity_in_stock) < 0)
      e.quantity_in_stock = 'Stock must be ≥ 0'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      const payload = {
        ...form,
        price: parseFloat(form.price),
        quantity_in_stock: parseInt(form.quantity_in_stock),
      }
      if (isEdit) {
        await productsApi.update(product.id, payload)
        addToast('Product updated successfully!', 'success')
      } else {
        await productsApi.create(payload)
        addToast('Product created successfully!', 'success')
      }
      onSaved()
      onClose()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const f = (field) => ({
    value: form[field],
    onChange: (e) => { setForm((p) => ({ ...p, [field]: e.target.value })); setErrors((p) => ({ ...p, [field]: '' })) },
    className: errors[field] ? 'input-error' : '',
  })

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group">
                <label>Product Name *</label>
                <input placeholder="e.g. Wireless Mouse" {...f('name')} />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label>SKU / Code *</label>
                <input placeholder="e.g. WM-001" {...f('sku')} />
                {errors.sku && <span className="field-error">{errors.sku}</span>}
              </div>
              <div className="form-group">
                <label>Price (USD) *</label>
                <input type="number" step="0.01" min="0.01" placeholder="0.00" {...f('price')} />
                {errors.price && <span className="field-error">{errors.price}</span>}
              </div>
              <div className="form-group">
                <label>Quantity in Stock *</label>
                <input type="number" min="0" placeholder="0" {...f('quantity_in_stock')} />
                {errors.quantity_in_stock && <span className="field-error">{errors.quantity_in_stock}</span>}
              </div>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea rows={3} placeholder="Optional product description..." {...f('description')} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ConfirmDeleteModal({ product, onClose, onConfirm, loading }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-body" style={{ textAlign: 'center', paddingTop: 32 }}>
          <div className="confirm-icon"><Trash2 size={26} /></div>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Delete Product?</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{product.name}</strong>?
            This action cannot be undone.
          </p>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center', gap: 12 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting…' : 'Delete Product'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Main Page ───────────────────────────────────────────────────────────── */
export default function Products() {
  const { addToast } = useToast()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = () => {
    setLoading(true)
    productsApi.getAll()
      .then(setProducts)
      .catch((e) => addToast(e.message, 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await productsApi.delete(deleteTarget.id)
      addToast('Product deleted.', 'success')
      setDeleteTarget(null)
      load()
    } catch (e) {
      addToast(e.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">Products</div>
          <div className="topbar-subtitle">{products.length} products in inventory</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditProduct(null); setShowModal(true) }}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      <div className="page-container">
        {/* Search */}
        <div style={{ marginBottom: 20, maxWidth: 360 }}>
          <div className="search-bar">
            <Search className="search-icon" />
            <input placeholder="Search by name or SKU…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>SKU</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr className="loading-row"><td colSpan={7}>Loading…</td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr className="loading-row">
                  <td colSpan={7}>
                    <div className="empty-state">
                      <Package size={48} className="empty-state-icon" style={{ display: 'block', margin: '0 auto 12px' }} />
                      <h3>No products found</h3>
                      <p>Add your first product to get started.</p>
                    </div>
                  </td>
                </tr>
              )}
              {!loading && filtered.map((p, i) => (
                <tr key={p.id}>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{i + 1}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    {p.description && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        {p.description.length > 50 ? p.description.slice(0, 50) + '…' : p.description}
                      </div>
                    )}
                  </td>
                  <td>
                    <code style={{ background: 'rgba(255,255,255,0.06)', padding: '3px 8px', borderRadius: 4, fontSize: 12, letterSpacing: 0.5 }}>
                      {p.sku}
                    </code>
                  </td>
                  <td style={{ fontWeight: 600, color: 'var(--accent-blue)' }}>
                    ${parseFloat(p.price).toFixed(2)}
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, color: p.quantity_in_stock === 0 ? 'var(--accent-red)' : p.quantity_in_stock <= 10 ? 'var(--accent-orange)' : 'var(--accent-green)' }}>
                      {p.quantity_in_stock}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${p.quantity_in_stock === 0 ? 'badge-cancelled' : p.quantity_in_stock <= 10 ? 'badge-low-stock' : 'badge-in-stock'}`}>
                      {p.quantity_in_stock === 0 ? 'Out of Stock' : p.quantity_in_stock <= 10 ? 'Low Stock' : 'In Stock'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-ghost btn-icon btn-sm" title="Edit" onClick={() => { setEditProduct(p); setShowModal(true) }}>
                        <Pencil size={15} />
                      </button>
                      <button className="btn btn-danger btn-icon btn-sm" title="Delete" onClick={() => setDeleteTarget(p)}>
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

      {showModal && (
        <ProductModal
          product={editProduct}
          onClose={() => setShowModal(false)}
          onSaved={load}
        />
      )}
      {deleteTarget && (
        <ConfirmDeleteModal
          product={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          loading={deleting}
        />
      )}
    </>
  )
}
