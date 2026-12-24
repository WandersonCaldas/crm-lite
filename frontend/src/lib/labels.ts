import type {
  AppointmentType,
  InteractionType,
  LeadSource,
  LeadStatus,
  Priority,
  Role,
  StageColor,
} from './types'

export const roleLabel: Record<Role, string> = { Admin: 'Administrador', Seller: 'Vendedor' }

export const leadStatusLabel: Record<LeadStatus, string> = {
  New: 'Novo',
  Contacted: 'Em contato',
  Qualified: 'Qualificado',
  Converted: 'Convertido',
  Discarded: 'Descartado',
}
export const leadStatusColor: Record<LeadStatus, StageColor> = {
  New: 'amber',
  Contacted: 'blue',
  Qualified: 'violet',
  Converted: 'green',
  Discarded: 'slate',
}
export const sourceLabel: Record<LeadSource, string> = {
  Website: 'Site',
  Referral: 'Indicação',
  Instagram: 'Instagram',
  WhatsApp: 'WhatsApp',
  Google: 'Google',
  Event: 'Evento',
  ColdCall: 'Prospecção ativa',
  Other: 'Outra',
}
export const appointmentTypeLabel: Record<AppointmentType, string> = {
  Meeting: 'Reunião',
  Call: 'Ligação',
  Visit: 'Visita',
  Other: 'Outro',
}
export const priorityLabel: Record<Priority, string> = { Low: 'Baixa', Normal: 'Normal', High: 'Alta' }
export const interactionTypeLabel: Record<InteractionType, string> = {
  Note: 'Anotação',
  Call: 'Ligação',
  Email: 'E-mail',
  WhatsApp: 'WhatsApp',
  Meeting: 'Reunião',
  System: 'Sistema',
}
export const stageColorLabel: Record<StageColor, string> = {
  slate: 'Cinza',
  blue: 'Azul',
  violet: 'Violeta',
  amber: 'Âmbar',
  orange: 'Laranja',
  teal: 'Turquesa',
  green: 'Verde',
  red: 'Vermelho',
}
export const states = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

/** Converte um mapa de rótulos em opções de `<SelectField>`. */
export function toOptions<K extends string>(map: Record<K, string>) {
  return (Object.keys(map) as K[]).map((value) => ({ value, label: map[value] }))
}
