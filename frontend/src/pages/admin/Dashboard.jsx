import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../lib/api'

const statusLabels = {
  DRAFT: 'Draft',
  SENT: 'Sent',
  SUBMITTED: 'Submitted',
  SIGNED: 'Signed',
  COMPLETED: 'Completed',
}

export default function Dashboard() {
  const [intakes, setIntakes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/intakes')
      .then(({ data }) => setIntakes(data))
      .catch(() => setError('Unable to load client intakes'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main className="page">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">M</span><span>Migration Onboarding</span></div>
        <Link className="primary-button" to="/admin/new">New intake</Link>
      </header>
      <section className="page-content">
        <div className="page-heading">
          <div><p className="eyebrow">Administration</p><h1>Client intakes</h1></div>
        </div>
        {error && <div className="alert error">{error}</div>}
        {loading ? <p>Loading intakes...</p> : (
          <div className="table-card">
            <table>
              <thead><tr><th>Client</th><th>Visa</th><th>Status</th><th>Sent</th><th></th></tr></thead>
              <tbody>
                {intakes.map((intake) => (
                  <tr key={intake._id}>
                    <td><strong>{intake.clientName}</strong><span className="subtext">{intake.clientEmail}</span></td>
                    <td>{intake.visaType || '—'}</td>
                    <td><span className={`status status-${intake.status.toLowerCase()}`}>{statusLabels[intake.status]}</span></td>
                    <td>{intake.sentAt ? new Date(intake.sentAt).toLocaleDateString('en-AU') : '—'}</td>
                    <td><Link className="table-link" to={`/admin/${intake._id}`}>View →</Link></td>
                  </tr>
                ))}
                {!intakes.length && <tr><td colSpan="5" className="empty-state">No client intakes yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
