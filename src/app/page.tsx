"use client"

import Link from "next/link"
import { Shield, CheckCircle, Calendar, Users, Bell, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Header } from "@/components/layout/header"

const features = [
  {
    icon: Shield,
    title: "Private & Secure",
    description: "Invite-only groups with secure authentication. Your updates stay within your trusted circle."
  },
  {
    icon: CheckCircle,
    title: "Daily Check-ins",
    description: "Share how you're feeling with mood tracking. Your circle gets notified when you need extra support."
  },
  {
    icon: Calendar,
    title: "Coordinate Help",
    description: "Task calendar where family and friends can sign up to help with meals, rides, and daily needs."
  },
  {
    icon: Users,
    title: "Family Updates",
    description: "Keep everyone informed without repeating yourself. One update reaches your entire support network."
  },
  {
    icon: Bell,
    title: "Automatic Alerts",
    description: "When you're having a tough day, your circle gets notified so they can offer extra support."
  },
  {
    icon: Lock,
    title: "Secure Sharing",
    description: "All communications are private and secure. Your health information stays within your trusted circle."
  }
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">
          Your Support Network, <span className="text-primary">Always There</span>
        </h1>
        <p className="text-lg text-muted-foreground mb-8">
          A private, secure space for cancer patients to share daily updates and coordinate support from loved ones. Stay connected with those who care about you most.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button size="lg" asChild className="rounded-full px-6">
            <Link href="/auth/signup">Get Started</Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="rounded-full px-6">
            <Link href="/auth/signin">Sign In</Link>
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="text-2xl font-semibold text-center mb-8">Built for Care and Connection</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature, index) => (
            <Card key={index} className="text-left bg-secondary/40">
              <CardHeader className="pb-2">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-base">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <CardDescription className="text-sm leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="mx-auto max-w-6xl px-4 text-center text-muted-foreground">
          <p>A product of <span className="text-primary font-semibold">NBLK LLC</span></p>
        </div>
      </footer>
    </div>
  )
}