"use client"

import { PublicHeader } from "@/components/layout/PublicHeader"
import { PublicFooter } from "@/components/layout/PublicFooter"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, Upload, Download, Settings, BarChart3, Target, Calendar, Link as LinkIcon } from "lucide-react"
import Link from "next/link"

export default function DocumentationPage() {
  const sections = [
    {
      icon: BookOpen,
      title: "Getting Started",
      description: "Learn how to set up your account and start tracking trades",
      topics: [
        "Creating your account",
        "Setting up your first trade",
        "Understanding the dashboard",
        "Navigating the interface",
      ],
    },
    {
      icon: Upload,
      title: "Importing Trades",
      description: "Import trades from CSV files or connect with brokers",
      topics: [
        "CSV import format",
        "Tradovate CSV format",
        "Broker integrations",
        "Handling duplicates",
      ],
    },
    {
      icon: BarChart3,
      title: "Analytics & Reports",
      description: "Understand your trading performance with detailed analytics",
      topics: [
        "Performance metrics",
        "Win rate analysis",
        "Risk/reward ratios",
        "Consistency score",
      ],
    },
    {
      icon: Target,
      title: "Profit Goals",
      description: "Set and track profit goals to stay motivated",
      topics: [
        "Creating profit goals",
        "2-week goal periods",
        "Tracking progress",
        "Achievement notifications",
      ],
    },
    {
      icon: Calendar,
      title: "P&L Calendar",
      description: "View your daily profit and loss in calendar format",
      topics: [
        "Calendar view",
        "Daily P&L tracking",
        "Filtering by account",
        "Date range selection",
      ],
    },
    {
      icon: LinkIcon,
      title: "Broker Integration",
      description: "Connect with your broker accounts",
      topics: [
        "Supported brokers",
        "Connecting accounts",
        "Auto-sync trades",
        "Manual sync",
      ],
    },
    {
      icon: Settings,
      title: "Account Management",
      description: "Manage your accounts and settings",
      topics: [
        "Multiple accounts",
        "Account balances",
        "Subscription management",
        "Profile settings",
      ],
    },
    {
      icon: Download,
      title: "Export & Backup",
      description: "Export your data for backup or analysis",
      topics: [
        "CSV export",
        "Data backup",
        "Export formats",
        "Data privacy",
      ],
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <PublicHeader />
      <div className="flex-1 container mx-auto px-4 py-20">
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
            Documentation
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Learn how to use Trade Journal to track and improve your trading performance
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {sections.map((section, index) => {
            const Icon = section.icon
            return (
              <Card
                key={section.title}
                className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/50 transition-all animate-scale-in cursor-pointer"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardHeader>
                  <Icon className="w-10 h-10 text-purple-400 mb-3" />
                  <CardTitle className="text-white text-lg">{section.title}</CardTitle>
                  <CardDescription className="text-gray-400 text-sm">
                    {section.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-gray-300">
                    {section.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-2">
                        <span className="text-purple-400 mt-1">•</span>
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="mt-20 text-center">
          <Card className="bg-slate-800/50 border-purple-500/20 max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="text-white">Need More Help?</CardTitle>
              <CardDescription className="text-gray-400">
                Can't find what you're looking for? Check our FAQ or contact support.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-4 justify-center">
              <Link href="/faq">
                <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-all">
                  View FAQ
                </button>
              </Link>
              <a href="mailto:support@tradejournal.com">
                <button className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-3 rounded-lg transition-all">
                  Contact Support
                </button>
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

