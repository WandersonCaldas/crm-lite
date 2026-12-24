/** Tipos do contrato da API. Datas puras são `yyyy-MM-dd`; instantes são ISO 8601 em UTC. */
export type Ref = { id: string; name: string }
export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number }

export type Role = 'Admin' | 'Seller'
export type Me = {
  id: string
  name: string
  email: string
  phone: string | null
  role: Role
  companyName: string
}
export type User = {
  id: string
  name: string
  email: string
  phone: string | null
  role: Role
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
}
export type Company = {
  name: string
  document: string | null
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
}

export type StageKind = 'Open' | 'Won' | 'Lost'
export type StageColor = 'slate' | 'blue' | 'violet' | 'amber' | 'orange' | 'teal' | 'green' | 'red'
export type StageRef = { id: string; name: string; color: StageColor; kind: StageKind; probability: number }
export type Stage = StageRef & { position: number; opportunityCount: number }

export type CustomerType = 'Company' | 'Person'
export type Customer = {
  id: string
  type: CustomerType
  name: string
  tradeName: string | null
  document: string | null
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
  segment: string | null
  isActive: boolean
  notes: string | null
  owner: Ref | null
  createdAt: string
  updatedAt: string
  contactCount: number
  openOpportunities: number
  openValue: number
  wonValue: number
  lastInteractionAt: string | null
}
export type Contact = {
  id: string
  customerId: string
  name: string
  position: string | null
  email: string | null
  phone: string | null
  isPrimary: boolean
}
export type CustomerDetail = Customer & { contacts: Contact[] }

export type LeadSource =
  | 'Website'
  | 'Referral'
  | 'Instagram'
  | 'WhatsApp'
  | 'Google'
  | 'Event'
  | 'ColdCall'
  | 'Other'
export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Converted' | 'Discarded'
export type Lead = {
  id: string
  name: string
  company: string | null
  email: string | null
  phone: string | null
  source: LeadSource
  status: LeadStatus
  estimatedValue: number | null
  notes: string | null
  owner: Ref | null
  customer: Ref | null
  createdAt: string
  updatedAt: string
}

export type Opportunity = {
  id: string
  title: string
  customer: Ref
  contact: Ref | null
  stage: StageRef
  value: number
  expectedCloseDate: string | null
  source: LeadSource | null
  notes: string | null
  lostReason: string | null
  owner: Ref | null
  position: number
  createdAt: string
  updatedAt: string
  closedAt: string | null
  stageChangedAt: string
}
export type BoardStage = Stage & { count: number; total: number; items: Opportunity[] }
export type Board = { stages: BoardStage[] }

export type AppointmentType = 'Meeting' | 'Call' | 'Visit' | 'Other'
export type Appointment = {
  id: string
  title: string
  description: string | null
  type: AppointmentType
  startsAt: string
  endsAt: string
  location: string | null
  customer: Ref | null
  opportunity: Ref | null
  owner: Ref | null
}

export type Priority = 'Low' | 'Normal' | 'High'
export type Task = {
  id: string
  title: string
  description: string | null
  dueDate: string | null
  remindAt: string | null
  priority: Priority
  isDone: boolean
  completedAt: string | null
  customer: Ref | null
  lead: Ref | null
  opportunity: Ref | null
  owner: Ref | null
  createdAt: string
}
export type TaskView = 'open' | 'today' | 'overdue' | 'upcoming' | 'done'
export type TaskPage = Paged<Task> & { counts: Record<Exclude<TaskView, 'done'>, number> }

export type InteractionType = 'Note' | 'Call' | 'Email' | 'WhatsApp' | 'Meeting' | 'System'
export type Interaction = {
  id: string
  type: InteractionType
  content: string
  occurredAt: string
  customer: Ref | null
  lead: Ref | null
  opportunity: Ref | null
  user: Ref | null
  createdAt: string
}

export type NotificationItem = {
  key: string
  kind: 'TaskOverdue' | 'TaskReminder' | 'TaskToday' | 'Appointment'
  title: string
  when: string | null
  entityId: string
}
export type SearchResult = {
  kind: 'Customer' | 'Lead' | 'Opportunity' | 'Contact'
  id: string
  title: string
  subtitle: string | null
}

export type Dashboard = {
  openValue: number
  openCount: number
  weightedForecast: number
  wonValueMonth: number
  wonCountMonth: number
  wonValuePrevMonth: number
  conversionRate: number | null
  averageTicket: number | null
  newLeadsMonth: number
  newLeadsPrevMonth: number
  funnel: { stageId: string; name: string; color: StageColor; count: number; value: number }[]
  wonByMonth: { month: string; value: number; count: number }[]
  stale: { id: string; title: string; customer: Ref; value: number; daysIdle: number }[]
  closingSoon: Opportunity[]
  todayTasks: Task[]
  todayAppointments: Appointment[]
  recentInteractions: Interaction[]
}

export type SalesReport = {
  from: string
  to: string
  wonValue: number
  wonCount: number
  lostValue: number
  lostCount: number
  createdCount: number
  createdValue: number
  winRate: number | null
  averageTicket: number | null
  averageCycleDays: number | null
  byMonth: { month: string; wonValue: number; wonCount: number; lostCount: number }[]
  byOwner: {
    owner: Ref
    wonValue: number
    wonCount: number
    lostCount: number
    openValue: number
    winRate: number | null
  }[]
  bySource: { source: LeadSource; leads: number; converted: number; wonValue: number }[]
  lostReasons: { reason: string; count: number; value: number }[]
  topCustomers: { customer: Ref; wonValue: number; wonCount: number }[]
}
