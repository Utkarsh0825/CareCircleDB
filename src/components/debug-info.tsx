"use client"

import { useColorTheme } from '@/components/color-theme-provider'
import { useEffect, useState } from 'react'

export function DebugInfo() {
  const { colorTheme } = useColorTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <div className="fixed bottom-4 right-4 bg-black/80 text-white p-2 rounded text-xs z-50">
      <div>Color Theme: {colorTheme}</div>
      <div>CSS Primary: {typeof window !== 'undefined' ? getComputedStyle(document.documentElement).getPropertyValue('--primary') : 'N/A'}</div>
      <div>Current Date: {new Date().toLocaleDateString()}</div>
    </div>
  )
}
