require('dotenv').config()

const { connectDatabase } = require('./config/db')
const QuestionTemplate = require('./models/QuestionTemplate')

const initialQuestions = [
  { id: 'passport-country', section: 'Identity & Family', label: 'What country issued your current passport?', type: 'text', required: true },
  { id: 'dual-citizenship', section: 'Identity & Family', label: 'Do you hold dual citizenship?', type: 'boolean', required: true },
  { id: 'other-passports', section: 'Identity & Family', label: 'List any other passports you hold, including issuing countries.', type: 'textarea', required: false },
  { id: 'relationship-status', section: 'Identity & Family', label: 'What is your relationship status?', type: 'select', options: ['Single', 'De Facto', 'Married'], required: true },
  { id: 'dependents', section: 'Identity & Family', label: 'Will any dependents be included in the application?', type: 'boolean', required: true },
  { id: 'dependent-passports', section: 'Identity & Family', label: 'For included dependents, provide their passport countries and citizenships.', type: 'textarea', required: false },
  { id: 'english-exemption', section: 'English Requirement', label: 'Do you hold a passport from USA, UK, Ireland, NZ, or Canada?', type: 'boolean', required: true, helperText: 'Passport holders from these countries may be exempt from an English test.' },
  { id: 'english-test', section: 'English Requirement', label: 'Have you taken an approved English test?', type: 'boolean', required: true },
  { id: 'english-test-date', section: 'English Requirement', label: 'What was the completion date of your English test?', type: 'date', required: false, helperText: 'The test must ordinarily be completed within 3 years.' },
  { id: 'applicant-police', section: 'Police Clearances', label: 'List countries where the applicant lived for 365 or more cumulative days in the last 10 years, including current residence.', type: 'textarea', required: true },
  { id: 'partner-police', section: 'Police Clearances', label: 'List countries where the partner lived for 365 or more cumulative days in the last 10 years, including current residence.', type: 'textarea', required: false },
  { id: 'child-police', section: 'Police Clearances', label: 'List countries where included children aged 16 or over lived for 365 or more cumulative days in the last 10 years, including current residence.', type: 'textarea', required: false },
  { id: 'applicant-health', section: 'Health Requirement', label: 'Applicant: list any medical conditions requiring ongoing treatment or care, or likely to incur costs in Australia.', type: 'textarea', required: true, helperText: 'Please provide accurate information so the firm can assess health requirements.' },
  { id: 'partner-health', section: 'Health Requirement', label: 'Partner: list any medical conditions requiring ongoing treatment or care, or likely to incur costs in Australia.', type: 'textarea', required: false },
  { id: 'children-health', section: 'Health Requirement', label: 'Children: list any medical conditions requiring ongoing treatment or care, or likely to incur costs in Australia.', type: 'textarea', required: false },
  { id: 'applicant-character', section: 'Character Requirement', label: 'Applicant: provide details of any criminal charges, military or compulsory service, visa refusals, or convictions—including matters struck from record.', type: 'textarea', required: true, helperText: 'You are required to make a complete declaration.' },
  { id: 'partner-character', section: 'Character Requirement', label: 'Partner: provide details of any criminal charges, military or compulsory service, visa refusals, or convictions—including matters struck from record.', type: 'textarea', required: false, helperText: 'You are required to make a complete declaration.' },
  { id: 'children-character', section: 'Character Requirement', label: 'Children aged 16 or over: provide details of criminal charges, military or compulsory service, visa refusals, or convictions—including matters struck from record.', type: 'textarea', required: false, helperText: 'You are required to make a complete declaration.' },
]

async function seed() {
  await QuestionTemplate.findOneAndUpdate(
    { name: 'Initial Consultation' },
    { name: 'Initial Consultation', questions: initialQuestions },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )
  console.log('Seeded Initial Consultation template')
}

if (require.main === module) {
  connectDatabase()
    .then(seed)
    .then(async () => {
      await require('mongoose').disconnect()
    })
    .catch((error) => {
      console.error(error)
      process.exitCode = 1
    })
}

module.exports = { initialQuestions, seed }
