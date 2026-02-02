"use client"

import { PublicHeader } from "@/components/layout/PublicHeader"
import { PublicFooter } from "@/components/layout/PublicFooter"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Check } from "lucide-react"
import Link from "next/link"

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <PublicHeader />
      <div className="flex-1 container mx-auto px-4 py-20">
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
            Simple, Transparent Pricing
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Start with a free trial, then just $10/month. No hidden fees, cancel anytime.
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <Card className="bg-gradient-to-br from-purple-900/50 to-slate-800/50 border-purple-500/30 animate-scale-in">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl text-white mb-2">Monthly Plan</CardTitle>
              <div className="flex items-baseline justify-center gap-2">
                <span className="text-5xl font-bold text-white">$10</span>
                <span className="text-gray-400">/month</span>
              </div>
              <CardDescription className="text-gray-300 mt-4">
                All features included. Cancel anytime.
              </CardDescription>
              <div className="mt-4 px-4 py-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-lg">
                <p className="text-sm font-semibold text-purple-300 text-center">
                  ✨ Unlimited Broker Accounts Included ✨
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
                  <span>Unlimited trades and journal entries</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
                  <span>Advanced analytics and reporting</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
                  <span className="font-semibold text-purple-300">Unlimited broker accounts</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
                  <span>CSV import and export</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
                  <span>Profit goal tracking</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
                  <span>P&L calendar view</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
                  <span>Trade duration analysis</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
                  <span>Consistency score tracking</span>
                </li>
                <li className="flex items-center gap-3 text-gray-300">
                  <Check className="w-5 h-5 text-purple-400 flex-shrink-0" />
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

          <div className="mt-12 text-center">
            <h3 className="text-2xl font-bold text-white mb-4">Frequently Asked Questions</h3>
            <p className="text-gray-400 mb-6">
              Have questions? Check out our <Link href="/faq" className="text-purple-400 hover:underline">FAQ page</Link> or <a href="mailto:support@tradejournal.com" className="text-purple-400 hover:underline">contact us</a>.
            </p>
          </div>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

