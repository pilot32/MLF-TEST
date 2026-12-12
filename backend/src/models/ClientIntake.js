const mongoose = require('mongoose')

const clientIntakeSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true, index: true },
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    visaType: { type: String },
    ownerEmail: { type: String, required: true },
    ccEmails: { type: [String], default: [] },
    bccEmails: { type: [String], default: [] },
    questions: { type: [mongoose.Schema.Types.Mixed], required: true },
    answers: { type: mongoose.Schema.Types.Mixed, default: null },
    status: {
      type: String,
      enum: ['DRAFT', 'SENT', 'SUBMITTED', 'SIGNED', 'COMPLETED'],
      default: 'DRAFT',
    },
    contractPdfUrl: { type: String },
    signedPdfUrl: { type: String },
    sentAt: { type: Date },
    submittedAt: { type: Date },
  },
  { timestamps: true },
)

module.exports = mongoose.model('ClientIntake', clientIntakeSchema)
