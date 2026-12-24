namespace CrmLite.Api.Domain;

public enum UserRole { Admin, Seller }

public enum StageKind { Open, Won, Lost }

public enum CustomerType { Company, Person }

public enum LeadSource { Website, Referral, Instagram, WhatsApp, Google, Event, ColdCall, Other }

public enum LeadStatus { New, Contacted, Qualified, Converted, Discarded }

public enum AppointmentType { Meeting, Call, Visit, Other }

public enum TaskPriority { Low, Normal, High }

public enum InteractionType { Note, Call, Email, WhatsApp, Meeting, System }
