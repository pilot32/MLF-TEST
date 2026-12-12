const mongoose = require('mongoose')

const emailLogSchema = new mongoose.Schema(
  {
    intake: { type: mongoose.Schema.Types.ObjectId, ref: 'ClientIntake', required: true, index: true },
    type: { type: String, enum: ['INVITE', 'CONTRACT'], required: true },
    to: { type: [String], default: [] },
    cc: { type: [String], default: [] },
    bcc: { type: [String], default: [] },
    status: { type: String, enum: ['ACCEPTED', 'FAILED'], required: true },
    providerMessageId: { type: String },
    error: { type: String },
  },
  { timestamps: true },
)

module.exports = mongoose.model('EmailLog', emailLogSchema)
