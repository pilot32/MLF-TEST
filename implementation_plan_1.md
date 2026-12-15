# Implementation Plan: `migration-onboarding-portal` (Phase 1 MVP)

## 1. Objective & Scope

Build a full-stack web application for an Australian migration law firm to send customizable client questionnaires via unique portal links, capture client responses, auto-generate a dummy contract PDF ("my contract" + submitted Q&A), and email the PDF to the client, firm owner, and CC/BCC lawyers for e-signature.

### Tech Stack

* **Frontend:** React (Vite, TypeScript) + Tailwind CSS + React Router
* **Forms & Validation:** React Hook Form + Zod
* **Backend:** Node.js + Express (TypeScript)
* **Database & ODM:** MongoDB + Mongoose
* **PDF Generation:** `pdfkit` (server-side buffer generation in Express)
* **Email Delivery:** Resend (supports attachments, CC, and BCC)
* **File Storage (Optional for MVP):** Local `uploads/` folder or AWS S3 / Cloudflare R2 for storing generated and returned signed PDFs

## 2. Repository Structure

```text
migration-onboarding-portal/
├── client/                              # React + Vite Frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   ├── Dashboard.tsx        # List all client intakes & statuses
│   │   │   │   ├── NewIntake.tsx        # Create client, customize questions, send email
│   │   │   │   └── IntakeDetail.tsx     # View submission, download PDF, upload signed copy
│   │   │   └── portal/
│   │   │       └── ClientPortal.tsx     # Client-facing dynamic questionnaire form
│   │   ├── components/
│   │   │   ├── admin/QuestionEditor.tsx # Add, edit, remove, reorder questions
│   │   │   └── portal/DynamicForm.tsx   # Renders JSON questions for client
│   │   ├── lib/
│   │   │   └── api.ts                   # Axios / fetch wrapper for Express API
│   │   ├── App.tsx                      # React Router setup
│   │   └── main.tsx
│   ├── .env.example
│   └── package.json
├── server/                              # Node.js + Express Backend
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts                    # Mongoose connection helper
│   │   ├── models/
│   │   │   ├── QuestionTemplate.ts      # Master questionnaire template model
│   │   │   └── ClientIntake.ts          # Per-client intake, questions snapshot & answers
│   │   ├── routes/
│   │   │   ├── templateRoutes.ts        # GET /api/templates
│   │   │   ├── intakeRoutes.ts          # /api/intakes CRUD + /send
│   │   │   └── portalRoutes.ts          # /api/portal/:token GET + POST
│   │   ├── services/
│   │   │   ├── pdfService.ts            # Dummy "my contract" PDF generator (pdfkit)
│   │   │   └── emailService.ts          # Resend email helper (invite + contract delivery)
│   │   ├── seed.ts                      # Seeds default "Initial Consultation" template
│   │   └── index.ts                     # Express app entry point
│   ├── .env.example
│   └── package.json
└── README.md
```

## 3. Database Schema (Mongoose Models)

MongoDB natively stores embedded arrays of objects, making it straightforward to store an independent snapshot of customized `questions` and submitted `answers` directly inside each `ClientIntake` document without altering the master template.

### Question Sub-Schema (`QuestionItem`)

```ts
export interface IQuestionItem {
  id: string;
  section: string;         // e.g., "Identity", "English", "Police", "Health", "Character"
  label: string;           // Question text
  type: "text" | "textarea" | "select" | "radio" | "date" | "boolean";
  options?: string[];      // For select/radio
  required: boolean;
  helperText?: string;     // Notes/rules shown to the client
}
```

### `QuestionTemplate` (`server/src/models/QuestionTemplate.ts`)

```ts
const questionTemplateSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    questions: { type: Array, required: true }, // Array of IQuestionItem
  },
  { timestamps: true }
);
```

### `ClientIntake` (`server/src/models/ClientIntake.ts`)

```ts
const clientIntakeSchema = new Schema(
  {
    token: { type: String, required: true, unique: true, index: true }, // crypto.randomBytes(32).toString('hex')
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    visaType: { type: String }, // e.g., 482, 600, 494, 186
    ownerEmail: { type: String, required: true },
    ccEmails: { type: [String], default: [] },
    bccEmails: { type: [String], default: [] },
    questions: { type: Array, required: true }, // Client-specific snapshot of questions
    answers: { type: Schema.Types.Mixed, default: null }, // Client-submitted responses
    status: {
      type: String,
      enum: ["DRAFT", "SENT", "SUBMITTED", "SIGNED", "COMPLETED"],
      default: "DRAFT",
    },
    contractPdfUrl: { type: String },
    signedPdfUrl: { type: String },
    sentAt: { type: Date },
    submittedAt: { type: Date },
  },
  { timestamps: true }
);
```

## 4. Seed Data (`server/src/seed.ts`)

Create a default `QuestionTemplate` document named `"Initial Consultation"` containing the firm's standard screening questions:

* **Identity & Family:** Country of passport, dual citizenship, other passports, relationship status (`Single`, `De Facto`, `Married`), dependents included, dependents' passport countries and citizenships.
* **English Requirement:** Helper note stating USA, UK, Ireland, NZ, and Canada passport holders are exempt; for others, ask if they have taken an English test and completion date (must be within 3 years).
* **Police Clearances:** Countries (including current residence) with 365+ cumulative days in the last 10 years for applicant, partner, and children aged 16+.
* **Health Requirement:** Medical conditions requiring ongoing treatment/care or incurring costs in Australia for applicant, partner, and children (with declaration notice).
* **Character Requirement:** Criminal charges (even if struck from record), military/compulsory service, and prior visa refusals for applicant, partner, and children aged 16+ (with declaration notice).

## 5. API Specification (Express)

| Method & Route | Purpose | Key Logic |
| :--- | :--- | :--- |
| `GET /api/templates` | Fetch default questions | Returns the `"Initial Consultation"` template to pre-populate the admin editor. |
| `POST /api/intakes` | Create client intake | Validates input with Zod, generates a 32-byte hex `token`, saves customized `questions` array as `DRAFT`. |
| `GET /api/intakes` | List all intakes | Returns all `ClientIntake` documents sorted by `createdAt: -1`. |
| `GET /api/intakes/:id` | Get single intake | Returns full intake details, questions, and submitted answers. |
| `PATCH /api/intakes/:id` | Edit intake | Allows editing questions, emails, or status (`DRAFT` only for question edits; status updates anytime). |
| `POST /api/intakes/:id/send` | Send portal email | Emails `clientEmail` with `${CLIENT_URL}/portal/${token}`. Updates `status` to `SENT` and sets `sentAt`. |
| `GET /api/portal/:token` | Load client form | Returns `clientName` and `questions`. If `status !== 'SENT'`, return a read-only/already-submitted flag. |
| `POST /api/portal/:token` | Submit answers | Saves `answers`, sets `status = 'SUBMITTED'` and `submittedAt`, generates the dummy PDF buffer, emails the PDF to `clientEmail`, `ownerEmail`, `ccEmails`, and `bccEmails`, and returns success. |

## 6. PDF & Email Pipeline

### Dummy Contract PDF (`server/src/services/pdfService.ts`)

Use `pdfkit` to generate an in-memory `Buffer` containing:

1. **Header:** Title `"My Contract"` + Client Name, Email, Visa Type (e.g., 482, 600, 494, 186), and Submission Date.
2. **Body:** Placeholder legal text (`"my contract"`).
3. **Appendix — Client Questionnaire Responses:** Iterates through `questions` and renders each question label paired with the client's submitted answer.
4. **Signature Block:** Two placeholder signature/date lines: **Applicant Signature** and **Firm Representative Signature**.

### Email Flows (`server/src/services/emailService.ts`)

1. **Portal Invite Email:**
   * **To:** `clientEmail`
   * **Body:** Brief greeting with a prominent button/link to `${CLIENT_URL}/portal/${token}`.
2. **Contract Delivery Email (Triggered on Submit):**
   * **To:** `[clientEmail, ownerEmail]`
   * **CC:** `ccEmails`
   * **BCC:** `bccEmails`
   * **Attachment:** `contract-${clientName}.pdf` (from the `pdfkit` buffer)
   * **Body:** Confirms questionnaire submission and instructs the client to sign the attached PDF via Adobe Acrobat and return it.

## 7. Step-by-Step Execution Order for the Agent

Execute and verify each milestone sequentially before moving to the next:

1. **Milestone 1 — Backend & MongoDB Setup (`server/`)**
   * Initialize Node.js + Express + TypeScript (`express`, `cors`, `dotenv`, `mongoose`, `zod`, `pdfkit`, `resend`).
   * Configure `db.ts`, create `QuestionTemplate` and `ClientIntake` Mongoose models, and run `seed.ts`.
   * *Verify:* Express server connects to MongoDB and `"Initial Consultation"` template is seeded.
2. **Milestone 2 — Frontend Setup & Admin UI (`client/`)**
   * Initialize React + Vite + TypeScript + Tailwind CSS + React Router + React Hook Form + Zod.
   * Build `/admin` (status table with badges for `DRAFT`, `SENT`, `SUBMITTED`, `SIGNED`, `COMPLETED`).
   * Build `/admin/new` with client info fields (Name, Email, Visa Type, Owner Email, CC/BCC comma-separated inputs) and `QuestionEditor` (add, edit, delete, reorder questions).
   * Wire up `POST /api/intakes` and `POST /api/intakes/:id/send`.
   * *Verify:* Creating an intake saves a custom question snapshot in MongoDB and triggers an invite email.
3. **Milestone 3 — Client Portal (`client/`)**
   * Build `/portal/:token` using `DynamicForm` to render each question type cleanly.
   * Handle invalid tokens (404) and already-submitted tokens (display "Thank you, already submitted" state).
   * *Verify:* Client can open the link, fill out all fields, and submit without errors.
4. **Milestone 4 — PDF Generation & Email Distribution (`server/`)**
   * Implement `pdfService.ts` (`pdfkit`) and `emailService.ts` (`resend`).
   * Connect them inside `POST /api/portal/:token`.
   * *Verify:* Submitting the client form locks the link, updates status to `SUBMITTED`, and delivers an email with the attached `"my contract"` + Q&A PDF to all recipients (To, CC, BCC).
5. **Milestone 5 — Admin Detail & Status Tracking**
   * Build `/admin/:id` to view submitted Q&A, download/regenerate the PDF, and manually update status to `SIGNED` or `COMPLETED` (with an optional file input to archive the returned signed PDF).

## 8. Environment Variables

### `server/.env.example`
```env
PORT=5000
MONGODB_URI="mongodb://localhost:27017/migration_portal"
RESEND_API_KEY="re_xxxxxxxxx"
EMAIL_FROM="onboarding@yourdomain.com"
CLIENT_URL="http://localhost:5173"
```

### `client/.env.example`
```env
VITE_API_URL="http://localhost:5000/api"
```

## 9. Agent Guardrails

* Configure CORS on the Express server to allow requests from `CLIENT_URL`.
* Never expose `token` lists or admin routes without basic auth/middleware protection before deploying to production.
* Validate all Express request payloads with Zod.
* Ensure editing a client's questions in `/admin/new` never mutates the `QuestionTemplate` collection.
* Keep Phase 2 features (conditional 16+ branching logic, Adobe Sign API integration, passport file uploads) out of Phase 1 so the core loop ships cleanly first.