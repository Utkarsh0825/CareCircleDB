"use client"

import Link from "next/link"
import { Heart, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { MobileNav } from "@/components/layout/mobile-nav"

interface HeaderProps {
  user?: {
    display_name: string
    role: string
  } | null
  patient?: {
    display_name: string
    role: string
  } | null
  onSignOut?: () => void
}

export function Header({ user, patient, onSignOut }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full bg-primary/10 border-b border-primary/20 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl flex h-16 items-center justify-between px-6">
        {/* Left side - Logo and Circle Name */}
        <div className="flex items-center space-x-3">
          <Heart className="h-6 w-6 text-primary" />
          <div className="flex items-center space-x-2">
            <Link href={user ? "/dashboard" : "/"} className="text-xl font-bold text-foreground hover:text-primary transition-colors">
              CareCircle
            </Link>
            {user && (
              <>
                <span className="text-lg text-muted-foreground hidden sm:inline">•</span>
                <span className="text-lg text-muted-foreground hidden sm:inline">
                  {patient ? `${patient.display_name}'s Care Circle` : `${user.display_name}'s Care Circle`}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right side - User info and actions */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {user ? (
            <>
              {/* User info - hidden on mobile */}
              <div className="hidden md:flex items-center space-x-2 text-sm">
                <span className="text-muted-foreground">Signed in as:</span>
                <span className="font-medium">{user.display_name}</span>
                <span className="px-2 py-1 bg-muted rounded-md text-xs font-medium">
                  {user.role === 'patient' ? 'Patient' : 'Caregiver'}
                </span>
              </div>

              {/* Mobile user info */}
              <div className="md:hidden flex items-center space-x-1 text-sm">
                <span className="font-medium truncate max-w-20">{user.display_name}</span>
                <span className="px-1.5 py-0.5 bg-muted rounded text-xs font-medium">
                  {user.role === 'patient' ? 'Patient' : 'Caregiver'}
                </span>
              </div>

              {/* Action buttons */}
              <div className="flex items-center space-x-1 sm:space-x-2">
                <MobileNav />
                <ThemeToggle />
                {onSignOut && (
                  <Button variant="outline" size="sm" onClick={onSignOut} className="hidden sm:flex">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                )}
                {onSignOut && (
                  <Button variant="outline" size="sm" onClick={onSignOut} className="sm:hidden">
                    <LogOut className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <ThemeToggle />
              <Button variant="outline" size="sm" asChild className="hidden sm:flex">
                <Link href="/auth/signin">Sign In</Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="sm:hidden">
                <Link href="/auth/signin">Sign In</Link>
              </Button>
              <Button size="sm" asChild className="hidden sm:flex">
                <Link href="/join">Join Circle</Link>
              </Button>
              <Button size="sm" asChild className="sm:hidden">
                <Link href="/join">Join</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
