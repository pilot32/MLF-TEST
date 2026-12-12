const mongoose = require('mongoose')

const questionTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    questions: { type: [mongoose.Schema.Types.Mixed], required: true },
  },
  { timestamps: true },
)

module.exports = mongoose.model('QuestionTemplate', questionTemplateSchema)
