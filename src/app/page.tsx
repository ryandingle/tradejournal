"use client"

import { useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PublicHeader } from "@/components/layout/PublicHeader"
import { PublicFooter } from "@/components/layout/PublicFooter"
import { Check, TrendingUp, BarChart3, FileText, Calendar, Target, Zap } from "lucide-react"

export default function LandingPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "authenticated" && session) {
      // Redirect all authenticated users to dashboard (admins can access admin via sidebar)
      router.push("/dashboard")
    }
  }, [status, session, router])

  if (status === "loading" || (status === "authenticated" && session)) {
    return null
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <PublicHeader />
      {/* Hero Section */}
      <div className="flex-1 container mx-auto px-4 py-20">
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
            Professional Trading Journal
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-3xl mx-auto">
            Track your trades, analyze performance, and improve your trading strategy with our comprehensive journal platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/register">
              <Button size="lg" className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-6 text-lg">
                Start Free Trial
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="border-purple-400 text-purple-400 hover:bg-purple-400/10 px-8 py-6 text-lg">
                Sign In
              </Button>
            </Link>
            <Link href="/pricing">
              <Button size="lg" variant="outline" className="border-purple-400 text-purple-400 hover:bg-purple-400/10 px-8 py-6 text-lg">
                View Pricing
              </Button>
            </Link>
          </div>
          <p className="text-sm text-gray-400 mt-4">✓ 3 Weeks Free Trial • No Credit Card Required</p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <Link href="/features">
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/50 transition-all animate-scale-in cursor-pointer">
              <CardHeader>
                <TrendingUp className="w-12 h-12 text-purple-400 mb-4" />
                <CardTitle className="text-white">Trade Analytics</CardTitle>
                <CardDescription className="text-gray-400">
                  Comprehensive analytics and performance metrics to track your trading progress
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/features">
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/50 transition-all animate-scale-in cursor-pointer" style={{ animationDelay: "0.1s" }}>
              <CardHeader>
                <BarChart3 className="w-12 h-12 text-purple-400 mb-4" />
                <CardTitle className="text-white">Performance Dashboard</CardTitle>
                <CardDescription className="text-gray-400">
                  Visualize your trading performance with interactive charts and graphs
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/features">
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/50 transition-all animate-scale-in cursor-pointer" style={{ animationDelay: "0.2s" }}>
              <CardHeader>
                <FileText className="w-12 h-12 text-purple-400 mb-4" />
                <CardTitle className="text-white">Trade Journal</CardTitle>
                <CardDescription className="text-gray-400">
                  Keep detailed notes and insights for each trade to learn and improve
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/features">
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/50 transition-all animate-scale-in cursor-pointer" style={{ animationDelay: "0.3s" }}>
              <CardHeader>
                <Calendar className="w-12 h-12 text-purple-400 mb-4" />
                <CardTitle className="text-white">P&L Calendar</CardTitle>
                <CardDescription className="text-gray-400">
                  Track daily profit and loss with an intuitive calendar view
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/features">
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/50 transition-all animate-scale-in cursor-pointer" style={{ animationDelay: "0.4s" }}>
              <CardHeader>
                <Target className="w-12 h-12 text-purple-400 mb-4" />
                <CardTitle className="text-white">Profit Goals</CardTitle>
                <CardDescription className="text-gray-400">
                  Set and track profit goals with 2-week periods and achievement tracking
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/features">
            <Card className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/50 transition-all animate-scale-in cursor-pointer" style={{ animationDelay: "0.5s" }}>
              <CardHeader>
                <Zap className="w-12 h-12 text-purple-400 mb-4" />
                <CardTitle className="text-white">Unlimited Broker Accounts</CardTitle>
                <CardDescription className="text-gray-400">
                  Connect unlimited broker accounts and automatically sync your trades. No limits!
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>

        {/* Pricing Section */}
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Simple, Transparent Pricing</h2>
            <p className="text-gray-400 text-lg">Start with a free trial, then just $10/month</p>
          </div>

          <Card className="bg-gradient-to-br from-purple-900/50 to-slate-800/50 border-purple-500/30">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl text-white mb-2">Monthly Plan</CardTitle>
              <div className="flex items-baseline justify-center gap-2">
                <span className="text-5xl font-bold text-white">$10</span>
                <span className="text-gray-400">/month</span>
              </div>
              <CardDescription className="text-gray-300 mt-4">
                All features included. Cancel anytime.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>Unlimited trades and journal entries</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>Advanced analytics and reporting</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>Multiple broker account support</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>CSV import and export</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>Profit goal tracking</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>Priority support</span>
                </li>
              </ul>
              <Link href="/register" className="block">
                <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white py-6 text-lg">
                  Start Free Trial
                </Button>
              </Link>
              <p className="text-center text-sm text-gray-400 mt-4">
                ✓ 3 Weeks Free Trial • No Credit Card Required
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center mt-20">
          <h3 className="text-3xl font-bold text-white mb-4">Ready to improve your trading?</h3>
          <p className="text-gray-400 mb-8">Join thousands of traders using our platform</p>
          <Link href="/register">
            <Button size="lg" className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-6 text-lg">
              Get Started Free
            </Button>
          </Link>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}
