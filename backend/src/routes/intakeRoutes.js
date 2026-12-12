const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const express = require('express')
const multer = require('multer')
const { z } = require('zod')
const ClientIntake = require('../models/ClientIntake')
const EmailLog = require('../models/EmailLog')
const { sendPortalInvite } = require('../services/emailService')
const { generateContractPdf } = require('../services/pdfService')

const router = express.Router()
const commaSeparatedEmails = z.string().optional().transform((value) =>
  value ? value.split(',').map((email) => email.trim()).filter(Boolean) : [],
)
const questionSchema = z.object({
  id: z.string(),
  section: z.string(),
  label: z.string().min(1),
  type: z.enum(['text', 'textarea', 'select', 'radio', 'date', 'boolean']),
  options: z.array(z.string()).optional(),
  required: z.boolean(),
  helperText: z.string().optional(),
})
const intakeSchema = z.object({
  clientName: z.string().min(1),
  clientEmail: z.string().email(),
  visaType: z.string().optional(),
  ownerEmail: z.string().email(),
  ccEmails: z.union([z.array(z.string().email()), commaSeparatedEmails]).optional(),
  bccEmails: z.union([z.array(z.string().email()), commaSeparatedEmails]).optional(),
  questions: z.array(questionSchema).min(1),
})

router.post('/', async (request, response, next) => {
  try {
    const parsed = intakeSchema.parse(request.body)
    const ccEmails = Array.isArray(parsed.ccEmails) ? parsed.ccEmails : parsed.ccEmails || []
    const bccEmails = Array.isArray(parsed.bccEmails) ? parsed.bccEmails : parsed.bccEmails || []
    const intake = await ClientIntake.create({
      ...parsed,
      ccEmails,
      bccEmails,
      token: crypto.randomBytes(32).toString('hex'),
    })
    response.status(201).json(intake)
  } catch (error) {
    if (error instanceof z.ZodError) return response.status(400).json({ message: 'Invalid intake data', issues: error.issues })
    next(error)
  }
})

router.get('/', async (_request, response, next) => {
  try {
    response.json(await ClientIntake.find().sort({ createdAt: -1 }))
  } catch (error) {
    next(error)
  }
})

router.get('/:id', async (request, response, next) => {
  try {
    const intake = await ClientIntake.findById(request.params.id)
    if (!intake) return response.status(404).json({ message: 'Intake not found' })
    response.json(intake)
  } catch (error) {
    next(error)
  }
})

router.get('/:id/email-logs', async (request, response, next) => {
  try {
    const intakeExists = await ClientIntake.exists({ _id: request.params.id })
    if (!intakeExists) return response.status(404).json({ message: 'Intake not found' })

    const logs = await EmailLog.find({ intake: request.params.id }).sort({ createdAt: -1 })
    response.json(logs)
  } catch (error) {
    next(error)
  }
})

router.get('/:id/pdf', async (request, response, next) => {
  try {
    const intake = await ClientIntake.findById(request.params.id)
    if (!intake) return response.status(404).json({ message: 'Intake not found' })
    if (!intake.answers) return response.status(409).json({ message: 'A contract PDF is available after questionnaire submission' })

    const pdfBuffer = await generateContractPdf(intake)
    const filename = `contract-${intake.clientName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'client'}.pdf`
    response.setHeader('Content-Type', 'application/pdf')
    response.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    response.send(pdfBuffer)
  } catch (error) {
    next(error)
  }
})

router.patch('/:id', async (request, response, next) => {
  try {
    const intake = await ClientIntake.findById(request.params.id)
    if (!intake) return response.status(404).json({ message: 'Intake not found' })

    const updateSchema = z.object({
      clientName: z.string().min(1).optional(),
      clientEmail: z.string().email().optional(),
      visaType: z.string().optional(),
      ownerEmail: z.string().email().optional(),
      ccEmails: z.union([z.array(z.string().email()), commaSeparatedEmails]).optional(),
      bccEmails: z.union([z.array(z.string().email()), commaSeparatedEmails]).optional(),
      questions: z.array(questionSchema).optional(),
      status: z.enum(['DRAFT', 'SENT', 'SUBMITTED', 'SIGNED', 'COMPLETED']).optional(),
    })
    const parsed = updateSchema.parse(request.body)
    if (parsed.questions && intake.status !== 'DRAFT') {
      return response.status(400).json({ message: 'Questions can only be edited while the intake is a draft' })
    }
    if (parsed.ccEmails) parsed.ccEmails = Array.isArray(parsed.ccEmails) ? parsed.ccEmails : parsed.ccEmails
    if (parsed.bccEmails) parsed.bccEmails = Array.isArray(parsed.bccEmails) ? parsed.bccEmails : parsed.bccEmails
    Object.assign(intake, parsed)
    await intake.save()
    response.json(intake)
  } catch (error) {
    if (error instanceof z.ZodError) return response.status(400).json({ message: 'Invalid update data', issues: error.issues })
    next(error)
  }
})

router.post('/:id/send', async (request, response, next) => {
  try {
    const intake = await ClientIntake.findById(request.params.id)
    if (!intake) return response.status(404).json({ message: 'Intake not found' })
    await sendPortalInvite(intake)
    intake.status = 'SENT'
    intake.sentAt = new Date()
    await intake.save()
    response.json(intake)
  } catch (error) {
    next(error)
  }
})

const uploadsDirectory = path.join(__dirname, '..', '..', 'uploads')
fs.mkdirSync(uploadsDirectory, { recursive: true })
const upload = multer({ dest: uploadsDirectory })

router.post('/:id/signed-pdf', upload.single('signedPdf'), async (request, response, next) => {
  try {
    const intake = await ClientIntake.findById(request.params.id)
    if (!intake) return response.status(404).json({ message: 'Intake not found' })
    if (!request.file) return response.status(400).json({ message: 'signedPdf is required' })
    intake.signedPdfUrl = `/uploads/${request.file.filename}`
    intake.status = 'SIGNED'
    await intake.save()
    response.json(intake)
  } catch (error) {
    next(error)
  }
})

module.exports = router
