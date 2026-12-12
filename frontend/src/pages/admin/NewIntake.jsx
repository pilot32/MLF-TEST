import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, Link } from 'react-router-dom'
import api from '../../lib/api'
import QuestionEditor from '../../components/admin/QuestionEditor'

export default function NewIntake() {
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: { visaType: '', ccEmails: '', bccEmails: '' },
  })
  const [questions, setQuestions] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/templates')
      .then(({ data }) => setQuestions(data[0]?.questions?.map((question) => ({ ...question })) || []))
      .catch(() => setError('Unable to load the default questionnaire'))
  }, [])

  const onSubmit = async (values) => {
    setError('')
    try {
      const { data: intake } = await api.post('/intakes', { ...values, questions })
      await api.post(`/intakes/${intake._id}/send`)
      navigate(`/admin/${intake._id}`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create and send the intake')
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">M</span><span>Migration Onboarding</span></div>
        <Link className="back-link" to="/admin">← All intakes</Link>
      </header>
      <form className="page-content" onSubmit={handleSubmit(onSubmit)}>
        <div className="page-heading">
          <div><p className="eyebrow">New onboarding</p><h1>Create client intake</h1></div>
          <button className="primary-button" type="submit" disabled={isSubmitting}>Create & send</button>
        </div>
        {error && <div className="alert error">{error}</div>}
        <section className="form-card">
          <p className="eyebrow">Client details</p>
          <div className="form-grid">
            <label>Client name<input required {...register('clientName')} /></label>
            <label>Client email<input required type="email" {...register('clientEmail')} /></label>
            <label>Visa type<input placeholder="e.g. 482" {...register('visaType')} /></label>
            <label>Owner email<input required type="email" {...register('ownerEmail')} /></label>
          </div>
          <div className="form-grid">
            <label>CC emails<input placeholder="lawyer1@example.com, lawyer2@example.com" {...register('ccEmails')} /></label>
            <label>BCC emails<input placeholder="bcc@example.com" {...register('bccEmails')} /></label>
          </div>
        </section>
        <QuestionEditor questions={questions} onChange={setQuestions} />
      </form>
    </main>
  )
}
