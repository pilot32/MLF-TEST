import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../../lib/api'
import DynamicForm from '../../components/portal/DynamicForm'

export default function ClientPortal() {
  const { token } = useParams()
  const [portal, setPortal] = useState(null)
  const [values, setValues] = useState({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    api.get(`/portal/${token}`)
      .then(({ data }) => setPortal(data))
      .catch((requestError) => setError(requestError.response?.status === 404 ? 'This portal link is invalid or has expired.' : 'Unable to load the questionnaire'))
  }, [token])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await api.post(`/portal/${token}`, { answers: values })
      setSuccess(true)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to submit your questionnaire')
    } finally {
      setSubmitting(false)
    }
  }

  if (error && !portal) return <main className="portal-page"><div className="portal-card state-card"><p className="eyebrow">Onboarding</p><h1>Portal unavailable</h1><p>{error}</p></div></main>
  if (!portal) return <main className="portal-page"><div className="portal-card state-card"><p>Loading questionnaire...</p></div></main>
  if (portal.readOnly && !portal.alreadySubmitted) return (
    <main className="portal-page">
      <div className="portal-card state-card">
        <p className="eyebrow">Onboarding</p>
        <h1>This questionnaire is not available yet</h1>
        <p>The firm has not sent this portal link for submission.</p>
      </div>
    </main>
  )
  if (success || portal.alreadySubmitted) return (
    <main className="portal-page">
      <div className="portal-card state-card">
        <div className="success-mark">✓</div>
        <p className="eyebrow">Questionnaire complete</p>
        <h1>Thank you, already submitted</h1>
        <p>Your responses have been received and a contract has been emailed to you and the firm.</p>
      </div>
    </main>
  )

  return (
    <main className="portal-page">
      <form className="portal-card" onSubmit={submit}>
        <header className="portal-header">
          <div className="brand"><span className="brand-mark">M</span><span>Migration Onboarding</span></div>
          <p>Secure questionnaire</p>
        </header>
        <div className="portal-introduction">
          <p className="eyebrow">Initial consultation</p>
          <h1>{portal.clientName}</h1>
          <p>Please complete every required question. Your responses will be included in the contract PDF.</p>
        </div>
        {error && <div className="alert error">{error}</div>}
        <DynamicForm questions={portal.questions} values={values} onChange={setValues} />
        <button className="primary-button submit-button" type="submit" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit questionnaire'}</button>
      </form>
    </main>
  )
}
