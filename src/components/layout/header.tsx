"use client"

import Link from "next/link"
import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"

interface HeaderProps {
  user?: {
    display_name: string
    role: string
  } | null
  onSignOut?: () => void
}

export function Header({ user, onSignOut }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto max-w-6xl flex h-14 items-center justify-between px-4">
        <Link href="/" className="flex items-center space-x-2">
          <Heart className="h-5 w-5 text-primary" />
          <span className="text-lg font-semibold">CareCircle</span>
        </Link>

        <div className="flex items-center space-x-2">
          {user ? (
            <>
              <ThemeToggle />
              {onSignOut && (
                <Button variant="outline" onClick={onSignOut} className="rounded-full">
                  Sign Out
                </Button>
              )}
            </>
          ) : (
            <>
              <ThemeToggle />
              <Button variant="outline" asChild className="rounded-full">
                <Link href="/auth/signin">Sign In</Link>
              </Button>
              <Button asChild className="rounded-full">
                <Link href="/join">Join Circle</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
