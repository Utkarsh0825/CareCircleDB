"use client"

import { createContext, useContext, useEffect, useState } from 'react'

type ColorTheme = 'forest-serenity' | 'warm-sunset' | 'ocean-calm' | 'lavender-dreams' | 'rose-garden' | 'golden-hour'

interface ColorThemeContextType {
  colorTheme: ColorTheme
  setColorTheme: (theme: ColorTheme) => void
}

const ColorThemeContext = createContext<ColorThemeContextType | undefined>(undefined)

export function ColorThemeProvider({ children }: { children: React.ReactNode }) {
  const [colorTheme, setColorThemeState] = useState<ColorTheme>('forest-serenity')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    // Load saved theme from localStorage or use default
    const savedTheme = localStorage.getItem('carecircle-color-scheme') as ColorTheme
    const themeToUse = (savedTheme && ['forest-serenity', 'warm-sunset', 'ocean-calm', 'lavender-dreams', 'rose-garden', 'golden-hour'].includes(savedTheme)) 
      ? savedTheme 
      : 'forest-serenity' // Default to green theme
    
    setColorThemeState(themeToUse)
    applyTheme(themeToUse)
    
    // Set default if no theme is saved
    if (!savedTheme) {
      localStorage.setItem('carecircle-color-scheme', 'forest-serenity')
    }
  }, [])

  const applyTheme = (theme: ColorTheme) => {
    if (typeof window === 'undefined') return
    
    // Remove all existing theme classes
    const htmlElement = document.documentElement
    const themeClasses = ['theme-forest-serenity', 'theme-warm-sunset', 'theme-ocean-calm', 'theme-lavender-dreams', 'theme-rose-garden', 'theme-golden-hour']
    themeClasses.forEach(cls => htmlElement.classList.remove(cls))
    
    // Add the new theme class
    htmlElement.classList.add(`theme-${theme}`)
    
  }

  const setColorTheme = (theme: ColorTheme) => {
    setColorThemeState(theme)
    localStorage.setItem('carecircle-color-scheme', theme)
    applyTheme(theme)
  }

  // Listen for theme changes from other components
  useEffect(() => {
    if (!mounted) return

    const handleThemeChange = () => {
      const savedTheme = localStorage.getItem('carecircle-color-scheme') as ColorTheme
      if (savedTheme && savedTheme !== colorTheme) {
        setColorThemeState(savedTheme)
        applyTheme(savedTheme)
      }
    }

    window.addEventListener('carecircle-color-change', handleThemeChange)
    return () => window.removeEventListener('carecircle-color-change', handleThemeChange)
  }, [mounted, colorTheme])

  // Apply theme immediately on mount
  useEffect(() => {
    if (mounted) {
      applyTheme(colorTheme)
    }
  }, [mounted, colorTheme])

  if (!mounted) {
    return <>{children}</>
  }

  return (
    <ColorThemeContext.Provider value={{ colorTheme, setColorTheme }}>
      {children}
    </ColorThemeContext.Provider>
  )
}

export function useColorTheme() {
  const context = useContext(ColorThemeContext)
  if (context === undefined) {
    throw new Error('useColorTheme must be used within a ColorThemeProvider')
  }
  return context
}
