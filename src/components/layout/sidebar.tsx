"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  Home, 
  Calendar, 
  MessageSquare, 
  Users, 
  Settings,
  Heart,
  DollarSign
} from "lucide-react"
import { cn } from "@/lib/utils"

const navigation = [
  { name: "Home", href: "/dashboard", icon: Home },
  { name: "Calendar", href: "/dashboard/calendar", icon: Calendar },
  { name: "Updates", href: "/dashboard/updates", icon: MessageSquare },
  { name: "Gifts", href: "/dashboard/gifts", icon: DollarSign },
  { name: "Superstars", href: "/dashboard/superstars", icon: Users },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
]

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname()

  return (
    <div className={cn("hidden md:flex h-full w-64 flex-col bg-card border-r", className)}>
      <div className="flex h-16 items-center px-6 border-b">
        <Heart className="h-6 w-6 text-primary mr-2" />
        <span className="text-lg font-semibold">Care Circle</span>
      </div>
      
      <nav className="flex-1 space-y-1 p-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              <item.icon className="mr-3 h-5 w-5" />
              {item.name}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
