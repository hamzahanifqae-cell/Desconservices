import { pgTable, text, serial, integer, boolean, timestamp, real, primaryKey, index, uniqueIndex, jsonb } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

/* ---------- people ---------- */
export const admins = pgTable('admins', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
});

export const clients = pgTable('clients', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  industry: text('industry').notNull(),
  contactName: text('contact_name').notNull(),
  contactRole: text('contact_role').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  city: text('city').notNull().default(''), // '' when the admin added the client and it was not filled in yet
  passwordHash: text('password_hash'), // the first one is set by the admin
  mustChangePassword: boolean('must_change_password').notNull().default(false), // the password came by email: nothing opens until the client has chosen their own
  blockedAt: timestamp('blocked_at', { withTimezone: true }), // set while the admin has blocked the account
  openedAt: timestamp('opened_at', { withTimezone: true }), // last time the client opened the app
  photo: text('photo'), // file name in the uploads folder
});

/** Links from older welcome emails, which showed the password once after a code. No new ones are made. */
export const credentialClaims = pgTable('credential_claims', {
  id: serial('id').primaryKey(),
  clientId: text('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  passwordEnc: text('password_enc').notNull(), // AES ciphertext until revealed, then cleared
  email: text('email').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revealedAt: timestamp('revealed_at', { withTimezone: true }),
  otpHash: text('otp_hash'),
  otpExpiresAt: timestamp('otp_expires_at', { withTimezone: true }),
  otpAttempts: integer('otp_attempts').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Signup requests from the client sign-in page — admin reviews and creates credentials. */
export const clientApplications = pgTable('client_applications', {
  id: serial('id').primaryKey(),
  companyName: text('company_name').notNull(),
  industry: text('industry').notNull(),
  contactName: text('contact_name').notNull(),
  contactRole: text('contact_role').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  plantName: text('plant_name').notNull(),
  plantCity: text('plant_city').notNull(),
  plantAddress: text('plant_address').notNull(),
  notes: text('notes').notNull().default(''),
  status: text('status').notNull().default('pending'), // pending | approved | rejected
  adminNote: text('admin_note').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
});

export const plants = pgTable('plants', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  city: text('city').notNull(),
  address: text('address').notNull(),
});

export const employees = pgTable('employees', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull().default(''),
  trade: text('trade').notNull(),
  skills: text('skills').array().notNull(), // category ids
  city: text('city').notNull(),
  status: text('status').notNull().default('available'), // available | on_job | leave | removed (deleted by the office; only the name stays, on the jobs they did)
  rating: real('rating').notNull().default(4.5),
  jobs: integer('jobs').notNull().default(0),
  experience: integer('experience').notNull().default(1),
  phone: text('phone').notNull(),
  photo: text('photo'), // stored file name in UPLOAD_DIR; null shows initials
});

export const certificates = pgTable('certificates', {
  id: serial('id').primaryKey(),
  employeeId: text('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

/* ---------- catalog ---------- */
export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  sort: integer('sort').notNull().default(0),
  description: text('description').notNull().default(''),
  active: boolean('active').notNull().default(true), // off hides every service in it; each service keeps its own switch
  image: text('image'), // stored file name; null = built-in picture, '' = none (icon and colour)
  updatedAt: timestamp('updated_at', { withTimezone: true }),
  updatedBy: text('updated_by'),
});

export const services = pgTable('services', {
  id: text('id').primaryKey(),
  categoryId: text('category_id').notNull().references(() => categories.id),
  name: text('name').notNull(),
  description: text('description').notNull(),
  active: boolean('active').notNull().default(true),
  sort: integer('sort').notNull().default(0),
  includes: text('includes').array().notNull().default([]), // what the work covers, one line each
  prepare: text('prepare').notNull().default(''), // what the client should have ready
  duration: text('duration').notNull().default(''),
  team: integer('team').notNull().default(1), // usual number of people
  price: integer('price'), // in rupees, final unless a quotation is accepted; null = "Price on request"
  discount: real('discount'), // percent off that price; null = no discount
  image: text('image'), // as in categories
  updatedAt: timestamp('updated_at', { withTimezone: true }),
  updatedBy: text('updated_by'),
}, t => [index('services_category_idx').on(t.categoryId)]);

/** The offer banner on the client's front page: one row (id 1), or none while the office has not made one. */
export const banner = pgTable('banner', {
  id: integer('id').primaryKey().default(1),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  percent: real('percent'), // one discount for every service; null = none
  each: boolean('each').notNull().default(false), // then `discounts` counts: service id -> percent
  discounts: jsonb('discounts').$type<Record<string, number>>().notNull().default({}),
  choices: jsonb('choices').$type<Record<string, 'own' | 'banner'>>().notNull().default({}), // service id -> which discount the office chose where the service has its own one too
  active: boolean('active').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  updatedBy: text('updated_by').notNull(),
});

/* ---------- work ---------- */
export const requests = pgTable('requests', {
  id: serial('id').primaryKey(), // shown as DS-<id> (see code() in lib/format)
  clientId: text('client_id').notNull().references(() => clients.id),
  plantId: text('plant_id').notNull().references(() => plants.id),
  serviceId: text('service_id').references(() => services.id),
  custom: boolean('custom').notNull().default(false),
  categoryId: text('category_id').references(() => categories.id),
  title: text('title'),
  description: text('description').notNull(),
  urgency: text('urgency').notNull(), // Normal | Urgent | Emergency
  preferredDate: timestamp('preferred_date', { withTimezone: true }).notNull(),
  people: integer('people').notNull().default(1),
  status: text('status').notNull().default('new'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  rating: integer('rating'),
  ratingComment: text('rating_comment'),
  safetyAt: timestamp('safety_at', { withTimezone: true }),
  safetyBy: text('safety_by'),
  editState: text('edit_state'), // null | asked (waiting for the office) | allowed (the client may save one edit)
  editReason: text('edit_reason'),
  contractMonths: integer('contract_months'), // only for a yearly contract (AMC): how long it should run, from the preferred date
  price: integer('price'), // the service's price when the client sent this; null = there was none, so a quotation is needed
  priceDiscount: real('price_discount'), // percent off at that moment; without a price it is meant for the quotation
  // emergency requests only
  termsAcceptedAt: timestamp('terms_accepted_at', { withTimezone: true }),
  termsAcceptedBy: text('terms_accepted_by'),
  termsText: text('terms_text'), // exactly what was accepted
  emergencyAt: timestamp('emergency_at', { withTimezone: true }), // when it became an emergency: the admin portal rings from then on
  emergencySeenAt: timestamp('emergency_seen_at', { withTimezone: true }), // when an admin acknowledged the alarm
  emergencySeenBy: text('emergency_seen_by'),
}, t => [index('requests_client_idx').on(t.clientId), index('requests_status_idx').on(t.status)]);

/** Prices the office sends for a request. A request has at most one that is waiting or accepted (unique index in the database). */
export const quotations = pgTable('quotations', {
  id: serial('id').primaryKey(), // shown as QT-<id>
  requestId: integer('request_id').notNull().references(() => requests.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(), // whole rupees, before the discount
  discount: integer('discount').notNull().default(0), // whole rupees
  discountPercent: real('discount_percent'), // only when the discount was given as a percentage
  note: text('note').notNull().default(''),
  status: text('status').notNull().default('sent'), // sent | accepted | declined | replaced (by a newer one)
  sentBy: text('sent_by').notNull(),
  sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  answeredBy: text('answered_by'),
  answeredAt: timestamp('answered_at', { withTimezone: true }),
  answerNote: text('answer_note'),
}, t => [index('quotations_request_idx').on(t.requestId), uniqueIndex('quotations_current_idx').on(t.requestId).where(sql`status IN ('sent', 'accepted')`)]);

/** Money received for a request, written down by the office. */
export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id').notNull().references(() => requests.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(), // whole rupees
  method: text('method').notNull(),
  paidOn: text('paid_on').notNull(), // YYYY-MM-DD
  note: text('note').notNull().default(''),
  addedBy: text('added_by').notNull(),
  addedAt: timestamp('added_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('payments_request_idx').on(t.requestId)]);

/** A request a client is filling in. Once sent it stays, without its fields, as the record of the client's steps. */
export const drafts = pgTable('drafts', {
  id: text('id').primaryKey(), // made by the browser, so a late save can never start a second one
  clientId: text('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(), // which form: see draftKind()
  title: text('title').notNull(),
  fields: jsonb('fields').$type<Record<string, string>>().notNull().default({}),
  lastStep: text('last_step').notNull().default(''),
  openedAt: timestamp('opened_at', { withTimezone: true }), // when the client had opened the app
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(), // last activity
  completedAt: timestamp('completed_at', { withTimezone: true }), // every required field is filled in
  resumedAt: timestamp('resumed_at', { withTimezone: true }),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  requestId: integer('request_id').references(() => requests.id, { onDelete: 'cascade' }),
  reminders: integer('reminders').notNull().default(0),
  alertId: integer('alert_id'), // the office's notification about it
}, t => [uniqueIndex('drafts_open_idx').on(t.clientId, t.kind).where(sql`submitted_at IS NULL`)]);

export const assignments = pgTable('assignments', {
  requestId: integer('request_id').notNull().references(() => requests.id, { onDelete: 'cascade' }),
  employeeId: text('employee_id').notNull().references(() => employees.id),
  accepted: boolean('accepted').notNull().default(false),
  assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().defaultNow(),
  leaveState: text('leave_state'), // null | asked (waiting for the office) | refused. An approved one takes the engineer off the job
  leaveReason: text('leave_reason'),
  leaveAskedAt: timestamp('leave_asked_at', { withTimezone: true }),
}, t => [primaryKey({ columns: [t.requestId, t.employeeId] })]);

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id').notNull().references(() => requests.id, { onDelete: 'cascade' }),
  status: text('status').notNull(),
  by: text('by').notNull(),
  note: text('note').notNull().default(''),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id').notNull().references(() => requests.id, { onDelete: 'cascade' }),
  fromName: text('from_name').notNull(),
  role: text('role').notNull(),
  text: text('text').notNull(),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('messages_request_idx').on(t.requestId)]);

/** Who has read which message, and when. Senders have no row for their own messages. */
export const messageReads = pgTable('message_reads', {
  messageId: integer('message_id').notNull().references(() => messages.id, { onDelete: 'cascade' }),
  reader: text('reader').notNull(), // admin | client:<id> | emp:<id>
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
}, t => [primaryKey({ columns: [t.messageId, t.reader] })]);

/** People the admin has blocked in a job's chat. They cannot write, and see only the messages sent before the block. */
export const chatBlocks = pgTable('chat_blocks', {
  requestId: integer('request_id').notNull().references(() => requests.id, { onDelete: 'cascade' }),
  person: text('person').notNull(), // client:<id> | emp:<id>
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
}, t => [primaryKey({ columns: [t.requestId, t.person] })]);

export const reports = pgTable('reports', {
  requestId: integer('request_id').primaryKey().references(() => requests.id, { onDelete: 'cascade' }),
  employeeId: text('employee_id').notNull().references(() => employees.id),
  work: text('work').notNull(),
  hours: real('hours').notNull(),
  parts: text('parts').notNull().default(''),
  signedBy: text('signed_by').notNull(),
  signature: text('signature'), // PNG data URL
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
});

export const attachments = pgTable('attachments', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id').notNull().references(() => requests.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(), // request | report
  filename: text('filename').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  storedName: text('stored_name'), // null for sample data without a real file
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
});

export const contracts = pgTable('contracts', {
  id: text('id').primaryKey(),
  clientId: text('client_id').notNull().references(() => clients.id),
  plantId: text('plant_id').notNull().references(() => plants.id),
  title: text('title').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  visitsDone: integer('visits_done').notNull(),
  visitsTotal: integer('visits_total').notNull(),
  nextVisit: timestamp('next_visit', { withTimezone: true }).notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  to: text('to').notNull(), // admin | client:<id> | emp:<id>
  text: text('text').notNull(),
  link: text('link').notNull(),
  read: boolean('read').notNull().default(false),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('notifications_to_idx').on(t.to)]);

/* ---------- sign-in ---------- */
/** Failed sign-ins and access requests of the last day, used to slow down guessing and spam. */
export const attempts = pgTable('attempts', {
  id: serial('id').primaryKey(),
  key: text('key').notNull(),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('attempts_key_idx').on(t.key, t.at)]);

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(), // sha256 of the cookie token
  role: text('role').notNull(), // admin | client | employee
  userId: text('user_id').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** "Forgot password?" codes: the newest one per account, deleted once used. */
export const passwordResets = pgTable('password_resets', {
  role: text('role').notNull(), // admin | client | employee
  userId: text('user_id').notNull(),
  codeHash: text('code_hash').notNull(),
  tries: integer('tries').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, t => [primaryKey({ columns: [t.role, t.userId] })]);
