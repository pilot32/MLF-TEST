const express = require('express')
const { z } = require('zod')
const ClientIntake = require('../models/ClientIntake')
const { generateContractPdf } = require('../services/pdfService')
const { sendContract } = require('../services/emailService')

const router = express.Router()

router.get('/:token', async (request, response, next) => {
  try {
    const intake = await ClientIntake.findOne({ token: request.params.token })
    if (!intake) return response.status(404).json({ message: 'Portal link not found' })
    response.json({
      clientName: intake.clientName,
      visaType: intake.visaType,
      questions: intake.questions,
      status: intake.status,
      readOnly: intake.status !== 'SENT',
      alreadySubmitted: ['SUBMITTED', 'SIGNED', 'COMPLETED'].includes(intake.status),
    })
  } catch (error) {
    next(error)
  }
})

router.post('/:token', async (request, response, next) => {
  try {
    const intake = await ClientIntake.findOne({ token: request.params.token })
    if (!intake) return response.status(404).json({ message: 'Portal link not found' })
    if (intake.status !== 'SENT') {
      return response.status(409).json({ message: 'This questionnaire has already been submitted or is not available' })
    }

    const answerSchema = z.record(z.union([z.string(), z.boolean(), z.array(z.string())]))
    const parsedAnswers = answerSchema.parse(request.body.answers || request.body)

    for (const question of intake.questions) {
      if (question.required && (parsedAnswers[question.id] === undefined || parsedAnswers[question.id] === '' || parsedAnswers[question.id] === null)) {
        return response.status(400).json({ message: `Please answer: ${question.label}` })
      }
    }

    intake.answers = parsedAnswers
    intake.status = 'SUBMITTED'
    intake.submittedAt = new Date()
    await intake.save()

    const pdfBuffer = await generateContractPdf(intake)
    await sendContract(intake, pdfBuffer)
    response.json({ message: 'Questionnaire submitted successfully', status: intake.status })
  } catch (error) {
    if (error instanceof z.ZodError) return response.status(400).json({ message: 'Invalid answers', issues: error.issues })
    next(error)
  }
})

module.exports = router
