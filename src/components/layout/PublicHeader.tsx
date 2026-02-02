"use client"

import Link from "next/link"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { TrendingUp } from "lucide-react"

export function PublicHeader() {
  const { data: session } = useSession()

  // Don't show on authenticated pages
  if (session) {
    return null
  }

  return (
    <header className="w-full border-b border-purple-900/50 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2 group transition-transform duration-300 hover:scale-105">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg flex items-center justify-center shadow-lg group-hover:shadow-purple-500/50 transition-shadow duration-300">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-300 to-purple-100 bg-clip-text text-transparent">
              Trade Journal
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/features" className="text-purple-200 hover:text-white transition-colors">
              Features
            </Link>
            <Link href="/pricing" className="text-purple-200 hover:text-white transition-colors">
              Pricing
            </Link>
            <Link href="/documentation" className="text-purple-200 hover:text-white transition-colors">
              Docs
            </Link>
            <Link href="/faq" className="text-purple-200 hover:text-white transition-colors">
              FAQ
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost" className="text-purple-200 hover:text-white hover:bg-purple-900/50">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button className="bg-purple-600 hover:bg-purple-700 text-white">
                Start Free Trial
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}

