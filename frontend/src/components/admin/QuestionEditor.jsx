export default function QuestionEditor({ questions, onChange }) {
  const updateQuestion = (index, patch) => {
    onChange(questions.map((question, questionIndex) =>
      questionIndex === index ? { ...question, ...patch } : question,
    ))
  }

  const removeQuestion = (index) => {
    onChange(questions.filter((_question, questionIndex) => questionIndex !== index))
  }

  const moveQuestion = (index, direction) => {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= questions.length) return
    const reordered = [...questions]
    ;[reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]]
    onChange(reordered)
  }

  const addQuestion = () => {
    onChange([
      ...questions,
      {
        id: `question-${crypto.randomUUID?.() || Date.now()}`,
        section: 'Custom',
        label: '',
        type: 'text',
        required: false,
      },
    ])
  }

  return (
    <section className="editor">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Questionnaire</p>
          <h2>Questions</h2>
        </div>
        <button type="button" className="secondary-button" onClick={addQuestion}>+ Add question</button>
      </div>

      {questions.map((question, index) => (
        <div className="question-card" key={question.id}>
          <div className="question-card-header">
            <strong>{index + 1}. {question.section}</strong>
            <div className="inline-actions">
              <button type="button" onClick={() => moveQuestion(index, -1)} disabled={index === 0} aria-label="Move up">↑</button>
              <button type="button" onClick={() => moveQuestion(index, 1)} disabled={index === questions.length - 1} aria-label="Move down">↓</button>
              <button type="button" className="danger-link" onClick={() => removeQuestion(index)}>Remove</button>
            </div>
          </div>
          <div className="form-grid">
            <label>
              Section
              <input value={question.section} onChange={(event) => updateQuestion(index, { section: event.target.value })} />
            </label>
            <label>
              Question type
              <select value={question.type} onChange={(event) => updateQuestion(index, { type: event.target.value })}>
                <option value="text">Short text</option>
                <option value="textarea">Long text</option>
                <option value="select">Select</option>
                <option value="radio">Radio</option>
                <option value="date">Date</option>
                <option value="boolean">Yes / No</option>
              </select>
            </label>
          </div>
          <label>
            Question text
            <input value={question.label} onChange={(event) => updateQuestion(index, { label: event.target.value })} />
          </label>
          <label>
            Helper text
            <input value={question.helperText || ''} onChange={(event) => updateQuestion(index, { helperText: event.target.value })} />
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={question.required} onChange={(event) => updateQuestion(index, { required: event.target.checked })} />
            Required
          </label>
        </div>
      ))}
    </section>
  )
}
