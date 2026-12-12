const PDFDocument = require('pdfkit')

function generateContractPdf(intake) {
  return new Promise((resolve, reject) => {
    const document = new PDFDocument({ margin: 50 })
    const chunks = []
    document.on('data', (chunk) => chunks.push(chunk))
    document.on('end', () => resolve(Buffer.concat(chunks)))
    document.on('error', reject)

    document.fontSize(22).text('My Contract', { align: 'center' })
    document.moveDown()
    document.fontSize(12)
    document.text(`Client Name: ${intake.clientName}`)
    document.text(`Email: ${intake.clientEmail}`)
    document.text(`Visa Type: ${intake.visaType || 'Not specified'}`)
    document.text(`Submission Date: ${new Date(intake.submittedAt || Date.now()).toLocaleDateString('en-AU')}`)
    document.moveDown()
    document.fontSize(13).text('my contract')
    document.moveDown()
    document.fontSize(11).text('This placeholder legal document records the client questionnaire responses below.')
    document.moveDown()

    document.fontSize(16).text('Client Questionnaire Responses')
    document.moveDown(0.5)
    intake.questions.forEach((question) => {
      const answer = intake.answers?.[question.id]
      const displayAnswer = Array.isArray(answer)
        ? answer.join(', ')
        : answer === true
          ? 'Yes'
          : answer === false
            ? 'No'
            : answer === null || answer === undefined || answer === ''
              ? 'Not provided'
              : String(answer)

      document.fontSize(11).fillColor('#111827').text(question.label, { continued: false })
      document.fillColor('#374151').text(displayAnswer)
      document.moveDown(0.5)
    })

    document.moveDown()
    document.fontSize(12).text('Applicant Signature: ______________________________')
    document.text('Date: __________________')
    document.moveDown()
    document.text('Firm Representative Signature: _____________________')
    document.text('Date: __________________')
    document.end()
  })
}

module.exports = { generateContractPdf }
