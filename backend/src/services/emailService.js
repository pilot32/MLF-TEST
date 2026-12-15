const EmailLog = require('../models/EmailLog')

async function sendTrackedEmail(intake, type, message) {
  const recipients = {
    to: (Array.isArray(message.to) ? message.to : [message.to]).filter(Boolean),
    cc: (Array.isArray(message.cc) ? message.cc : [message.cc]).filter(Boolean),
    bcc: (Array.isArray(message.bcc) ? message.bcc : [message.bcc]).filter(Boolean),
  }

  let status = 'ACCEPTED'
  let providerMessageId
  let deliveryError

  try {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) throw new Error('RESEND_API_KEY is required (use a Brevo API key)')

    const payload = {
      sender: { email: message.from },
      to: recipients.to.map((email) => ({ email })),
      subject: message.subject,
      htmlContent: message.html,
    }
    if (recipients.cc.length) payload.cc = recipients.cc.map((email) => ({ email }))
    if (recipients.bcc.length) payload.bcc = recipients.bcc.map((email) => ({ email }))
    if (message.attachments?.length) {
      payload.attachment = message.attachments.map((attachment) => ({
        name: attachment.filename,
        content: attachment.content.toString('base64'),
      }))
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(result.message || `Brevo rejected the email (HTTP ${response.status})`)
    }
    providerMessageId = result.messageId
  } catch (error) {
    status = 'FAILED'
    deliveryError = error
  }

  await EmailLog.create({
    intake: intake._id,
    type,
    ...recipients,
    status,
    providerMessageId,
    error: deliveryError?.message,
  })
  if (deliveryError) throw deliveryError
}

async function sendPortalInvite(intake) {
  const clientUrl = (process.env.CLIENT_URL || 'https://mlf-test.vercel.app').replace(/\/+$/, '')
  const portalUrl = `${clientUrl}/portal/${intake.token}`
  await sendTrackedEmail(intake, 'INVITE', {
    from: process.env.EMAIL_FROM,
    to: [intake.clientEmail],
    subject: 'Complete your migration questionnaire',
    html: `<p>Hello ${intake.clientName},</p><p>Please complete your migration onboarding questionnaire:</p><p><a href="${portalUrl}" style="display:inline-block;padding:12px 18px;background:#0f766e;color:white;text-decoration:none;border-radius:6px">Open Questionnaire</a></p><p>Or use this link:<br>${portalUrl}</p>`,
  })
}

async function sendContract(intake, pdfBuffer) {
  await sendTrackedEmail(intake, 'CONTRACT', {
    from: process.env.EMAIL_FROM,
    to: [intake.clientEmail, intake.ownerEmail],
    cc: intake.ccEmails,
    bcc: intake.bccEmails,
    subject: `Submitted questionnaire - ${intake.clientName}`,
    html: `<p>Hello ${intake.clientName},</p><p>Your questionnaire has been submitted. The attached My Contract PDF includes your responses.</p><p>Please sign the PDF using Adobe Acrobat and return it to the firm.</p>`,
    attachments: [{
      filename: `contract-${intake.clientName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'client'}.pdf`,
      content: pdfBuffer,
    }],
  })
}

module.exports = { sendPortalInvite, sendContract }
