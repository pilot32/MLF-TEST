import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../../lib/api'

export default function IntakeDetail() {
  const { id } = useParams()
  const [intake, setIntake] = useState(null)
  const [emailLogs, setEmailLogs] = useState([])
  const [error, setError] = useState('')
  const [signedFile, setSignedFile] = useState(null)

  const loadIntake = () => {
    api.get(`/intakes/${id}`)
      .then(({ data }) => setIntake(data))
      .catch(() => setError('Unable to load this intake'))
    api.get(`/intakes/${id}/email-logs`)
      .then(({ data }) => setEmailLogs(data))
      .catch(() => setError('Unable to load email history'))
  }

  useEffect(loadIntake, [id])

  const updateStatus = async (status) => {
    try {
      const { data } = await api.patch(`/intakes/${id}`, { status })
      setIntake(data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update status')
    }
  }

  const uploadSignedPdf = async () => {
    if (!signedFile) return
    const formData = new FormData()
    formData.append('signedPdf', signedFile)
    try {
      const { data } = await api.post(`/intakes/${id}/signed-pdf`, formData)
      setIntake(data)
      setSignedFile(null)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to archive signed PDF')
    }
  }

  if (!intake) return <main className="page"><section className="page-content">{error || 'Loading intake...'}</section></main>

  return (
    <main className="page">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">M</span><span>Migration Onboarding</span></div>
        <Link className="back-link" to="/admin">← All intakes</Link>
      </header>
      <section className="page-content">
        {error && <div className="alert error">{error}</div>}
        <div className="page-heading">
          <div><p className="eyebrow">{intake.status}</p><h1>{intake.clientName}</h1><p>{intake.clientEmail}</p></div>
          <div className="button-row">
            {intake.answers && <a className="secondary-button" href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/intakes/${id}/pdf`} download>Download contract</a>}
            {intake.status === 'SUBMITTED' && <button className="primary-button" onClick={() => updateStatus('SIGNED')}>Mark signed</button>}
            {intake.status === 'SIGNED' && <button className="primary-button" onClick={() => updateStatus('COMPLETED')}>Mark completed</button>}
          </div>
        </div>
        <div className="detail-grid">
          <section className="form-card">
            <p className="eyebrow">Client details</p>
            <dl className="details-list">
              <div><dt>Visa type</dt><dd>{intake.visaType || '—'}</dd></div>
              <div><dt>Owner</dt><dd>{intake.ownerEmail}</dd></div>
              <div><dt>Submitted</dt><dd>{intake.submittedAt ? new Date(intake.submittedAt).toLocaleString('en-AU') : '—'}</dd></div>
            </dl>
            <label className="upload-label">Archive signed PDF
              <input type="file" accept="application/pdf" onChange={(event) => setSignedFile(event.target.files[0] || null)} />
            </label>
            <button className="secondary-button" type="button" disabled={!signedFile} onClick={uploadSignedPdf}>Upload signed copy</button>
            {intake.signedPdfUrl && <a className="table-link" href={`${import.meta.env.VITE_API_URL?.replace(/\/api$/, '') || 'http://localhost:5000'}${intake.signedPdfUrl}`}>View archived PDF</a>}
          </section>
          <section className="form-card">
            <p className="eyebrow">Questionnaire responses</p>
            {intake.answers ? intake.questions.map((question) => (
              <div className="response" key={question.id}>
                <strong>{question.label}</strong>
                <p>{Array.isArray(intake.answers[question.id]) ? intake.answers[question.id].join(', ') : intake.answers[question.id] === true ? 'Yes' : intake.answers[question.id] === false ? 'No' : intake.answers[question.id] || 'Not provided'}</p>
              </div>
            )) : <p className="muted">The client has not submitted a response yet.</p>}
          </section>
        </div>
        <section className="form-card email-history">
          <p className="eyebrow">Email history</p>
          {emailLogs.length ? emailLogs.map((log) => (
            <article className="email-log" key={log._id}>
              <div className="email-log-heading">
                <strong>{log.type === 'INVITE' ? 'Portal invitation' : 'Contract PDF'}</strong>
                <span className={`status ${log.status === 'ACCEPTED' ? 'status-completed' : 'status-failed'}`}>
                  {log.status === 'ACCEPTED' ? 'Accepted by email provider' : 'Failed'}
                </span>
                <time dateTime={log.createdAt}>{new Date(log.createdAt).toLocaleString('en-AU')}</time>
              </div>
              <dl className="email-recipients">
                <div><dt>To</dt><dd>{log.to.length ? log.to.join(', ') : '—'}</dd></div>
                <div><dt>CC</dt><dd>{log.cc.length ? log.cc.join(', ') : '—'}</dd></div>
                <div><dt>BCC</dt><dd>{log.bcc.length ? log.bcc.join(', ') : '—'}</dd></div>
                {log.providerMessageId && <div><dt>Provider ID</dt><dd>{log.providerMessageId}</dd></div>}
                {log.error && <div><dt>Error</dt><dd>{log.error}</dd></div>}
              </dl>
            </article>
          )) : <p className="muted">No email attempts have been logged.</p>}
          <p className="email-history-note">“Accepted” means the email provider accepted the message; it does not confirm delivery to the recipient’s inbox.</p>
        </section>
      </section>
    </main>
  )
}
