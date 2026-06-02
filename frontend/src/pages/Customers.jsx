import { useEffect, useState } from 'react'
import { Users, Plus, Trash2, X, Search } from 'lucide-react'
import { customersApi } from '../api/client'
import { useToast } from '../context/ToastContext'

function CustomerModal({ onClose, onSaved }) {
  const { addToast } = useToast()
  const [form, setForm] = useState({ full_name: '', email: '', phone: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.full_name.trim()) e.full_name = 'Full name is required'
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email address'
    return e
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      await customersApi.create(form)
      addToast('Customer created successfully!', 'success')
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
          <h2 className="modal-title">Add New Customer</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Full Name *</label>
              <input placeholder="e.g. John Doe" {...f('full_name')} />
              {errors.full_name && <span className="field-error">{errors.full_name}</span>}
            </div>
            <div className="form-group">
              <label>Email Address *</label>
              <input type="email" placeholder="e.g. john@example.com" {...f('email')} />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input placeholder="e.g. +1 555 000 0000" {...f('phone')} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Create Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ConfirmDeleteModal({ customer, onClose, onConfirm, loading }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-body" style={{ textAlign: 'center', paddingTop: 32 }}>
          <div className="confirm-icon"><Trash2 size={26} /></div>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Delete Customer?</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{customer.full_name}</strong>?
            All their orders will also be removed.
          </p>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center', gap: 12 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting…' : 'Delete Customer'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Customers() {
  const { addToast } = useToast()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = () => {
    setLoading(true)
    customersApi.getAll()
      .then(setCustomers)
      .catch((e) => addToast(e.message, 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await customersApi.delete(deleteTarget.id)
      addToast('Customer deleted.', 'success')
      setDeleteTarget(null)
      load()
    } catch (e) {
      addToast(e.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const filtered = customers.filter((c) =>
    c.full_name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">Customers</div>
          <div className="topbar-subtitle">{customers.length} registered customers</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Add Customer
        </button>
      </div>

      <div className="page-container">
        <div style={{ marginBottom: 20, maxWidth: 360 }}>
          <div className="search-bar">
            <Search className="search-icon" />
            <input placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr className="loading-row"><td colSpan={6}>Loading…</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr className="loading-row">
                  <td colSpan={6}>
                    <div className="empty-state">
                      <Users size={48} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />
                      <h3>No customers found</h3>
                      <p>Add your first customer to get started.</p>
                    </div>
                  </td>
                </tr>
              )}
              {!loading && filtered.map((c, i) => (
                <tr key={c.id}>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{i + 1}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 34, height: 34, borderRadius: '50%',
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: 13, flexShrink: 0
                      }}>
                        {c.full_name.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600 }}>{c.full_name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--accent-blue)' }}>{c.email}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{c.phone || '—'}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    {new Date(c.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <button className="btn btn-danger btn-icon btn-sm" title="Delete" onClick={() => setDeleteTarget(c)}>
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && <CustomerModal onClose={() => setShowModal(false)} onSaved={load} />}
      {deleteTarget && (
        <ConfirmDeleteModal
          customer={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          loading={deleting}
        />
      )}
    </>
  )
}
