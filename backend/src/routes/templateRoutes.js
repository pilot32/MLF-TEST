const express = require('express')
const QuestionTemplate = require('../models/QuestionTemplate')

const router = express.Router()

router.get('/', async (_request, response, next) => {
  try {
    const template = await QuestionTemplate.findOne({ name: 'Initial Consultation' })
    response.json(template ? [template] : [])
  } catch (error) {
    next(error)
  }
})

module.exports = router
