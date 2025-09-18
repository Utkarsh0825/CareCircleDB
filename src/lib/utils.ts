import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatTime(time: string) {
  return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export function generateInviteCode(): string {
  const prefix = 'CARE'
  const randomNumber = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}${randomNumber}`
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

// Utility function to format date as YYYY-MM-DD in local timezone
export function formatDateForDB(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Utility function to compare dates properly (ignoring timezone issues)
export function isSameDate(date1: Date, date2: Date): boolean {
  return formatDateForDB(date1) === formatDateForDB(date2)
}

// Utility function to check if a task date matches a calendar date
export function taskDateMatchesCalendarDate(taskDate: string, calendarDate: Date): boolean {
  const taskDateObj = new Date(taskDate + 'T00:00:00') // Ensure local timezone
  return isSameDate(taskDateObj, calendarDate)
}
