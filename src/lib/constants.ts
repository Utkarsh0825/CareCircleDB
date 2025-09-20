export const MOOD_STATUS = {
  great: { label: 'Great', color: 'bg-green-500', emoji: '😊' },
  good: { label: 'Good', color: 'bg-blue-500', emoji: '😌' },
  okay: { label: 'Okay', color: 'bg-yellow-500', emoji: '😐' },
  tough: { label: 'Tough', color: 'bg-orange-500', emoji: '😔' },
  bad: { label: 'Bad', color: 'bg-red-500', emoji: '😢' },
} as const

export const TASK_FREQUENCY = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  once: 'Once',
} as const

export const TASK_STATUS = {
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
} as const

export const USER_ROLES = {
  patient: 'Patient',
  caregiver: 'Caregiver',
} as const

export const MAX_CIRCLE_MEMBERS = 50
export const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
export const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/jpg']

export const THEME_COLORS = {
  'forest-serenity': {
    name: 'Forest Serenity',
    primary: '#22c55e',
    secondary: '#16a34a',
    accent: '#15803d',
  },
  'warm-sunset': {
    name: 'Warm Sunset',
    primary: '#f97316',
    secondary: '#ea580c',
    accent: '#c2410c',
  },
  'ocean-calm': {
    name: 'Ocean Calm',
    primary: '#06b6d4',
    secondary: '#0891b2',
    accent: '#0e7490',
  },
  'lavender-dreams': {
    name: 'Lavender Dreams',
    primary: '#a855f7',
    secondary: '#9333ea',
    accent: '#7c3aed',
  },
  'rose-garden': {
    name: 'Rose Garden',
    primary: '#ec4899',
    secondary: '#db2777',
    accent: '#be185d',
  },
  'golden-hour': {
    name: 'Golden Hour',
    primary: '#eab308',
    secondary: '#ca8a04',
    accent: '#a16207',
  },
} as const
