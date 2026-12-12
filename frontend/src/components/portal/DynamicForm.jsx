export default function DynamicForm({ questions, values, onChange }) {
  const setValue = (id, value) => onChange({ ...values, [id]: value })

  return (
    <div className="dynamic-form">
      {questions.map((question) => (
        <div className="portal-question" key={question.id}>
          <label htmlFor={question.id}>
            {question.label}
            {question.required && <span aria-label="required"> *</span>}
          </label>
          {question.helperText && <p className="helper-text">{question.helperText}</p>}

          {question.type === 'textarea' && (
            <textarea id={question.id} required={question.required} value={values[question.id] || ''} onChange={(event) => setValue(question.id, event.target.value)} />
          )}
          {question.type === 'select' && (
            <select id={question.id} required={question.required} value={values[question.id] || ''} onChange={(event) => setValue(question.id, event.target.value)}>
              <option value="">Select an option</option>
              {question.options?.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          )}
          {question.type === 'radio' && (
            <div className="radio-list">
              {question.options?.map((option) => (
                <label key={option} className="radio-label">
                  <input type="radio" name={question.id} value={option} checked={values[question.id] === option} onChange={(event) => setValue(question.id, event.target.value)} />
                  {option}
                </label>
              ))}
            </div>
          )}
          {question.type === 'date' && (
            <input id={question.id} type="date" required={question.required} value={values[question.id] || ''} onChange={(event) => setValue(question.id, event.target.value)} />
          )}
          {question.type === 'boolean' && (
            <div className="radio-list">
              {[['Yes', true], ['No', false]].map(([label, value]) => (
                <label key={label} className="radio-label">
                  <input type="radio" name={question.id} checked={values[question.id] === value} onChange={() => setValue(question.id, value)} />
                  {label}
                </label>
              ))}
            </div>
          )}
          {question.type === 'text' && (
            <input id={question.id} type="text" required={question.required} value={values[question.id] || ''} onChange={(event) => setValue(question.id, event.target.value)} />
          )}
        </div>
      ))}
    </div>
  )
}
