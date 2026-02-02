"use client"

import { PublicHeader } from "@/components/layout/PublicHeader"
import { PublicFooter } from "@/components/layout/PublicFooter"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, BarChart3, FileText, Calendar, Target, Zap, Database, Download, Shield, Bell, PieChart, TrendingDown } from "lucide-react"

export default function FeaturesPage() {
  const features = [
    {
      icon: TrendingUp,
      title: "Trade Analytics",
      description: "Comprehensive analytics and performance metrics to track your trading progress with detailed insights.",
    },
    {
      icon: BarChart3,
      title: "Performance Dashboard",
      description: "Visualize your trading performance with interactive charts, graphs, and real-time statistics.",
    },
    {
      icon: FileText,
      title: "Trade Journal",
      description: "Keep detailed notes and insights for each trade to learn from your experiences and improve.",
    },
    {
      icon: Calendar,
      title: "P&L Calendar",
      description: "Track daily profit and loss with an intuitive calendar view showing your trading activity.",
    },
    {
      icon: Target,
      title: "Profit Goals",
      description: "Set and track profit goals with 2-week periods and achievement tracking to stay motivated.",
    },
    {
      icon: Zap,
      title: "Unlimited Broker Accounts",
      description: "Connect unlimited broker accounts (Tradovate, DXTrade, MetaTrader 5, NinjaTrader, cTrader) and automatically sync your trades. No limits!",
    },
    {
      icon: Database,
      title: "CSV Import/Export",
      description: "Import trades from CSV files or export your data for backup and analysis in external tools.",
    },
    {
      icon: PieChart,
      title: "Advanced Analytics",
      description: "Deep dive into your trading patterns with win rate, risk/reward ratios, and consistency scores.",
    },
    {
      icon: TrendingDown,
      title: "Risk Management",
      description: "Track risk amounts, stop losses, and take profits to improve your risk management strategy.",
    },
    {
      icon: Bell,
      title: "Goal Notifications",
      description: "Get notified when you achieve your profit goals and stay on track with your trading objectives.",
    },
    {
      icon: Shield,
      title: "Secure & Private",
      description: "Your trading data is encrypted and secure. We never share your information with third parties.",
    },
    {
      icon: Download,
      title: "Data Export",
      description: "Export your trading data in various formats for analysis, tax purposes, or record keeping.",
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <PublicHeader />
      <div className="flex-1 container mx-auto px-4 py-20">
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
            Powerful Features
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Everything you need to track, analyze, and improve your trading performance
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <Card
                key={feature.title}
                className="bg-slate-800/50 border-purple-500/20 hover:border-purple-500/50 transition-all animate-scale-in"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardHeader>
                  <Icon className="w-12 h-12 text-purple-400 mb-4" />
                  <CardTitle className="text-white">{feature.title}</CardTitle>
                  <CardDescription className="text-gray-400">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            )
          })}
        </div>

        <div className="mt-20 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to get started?</h2>
          <p className="text-gray-400 mb-8">Start your free trial today. No credit card required.</p>
          <a href="/register">
            <button className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-4 rounded-lg text-lg font-semibold transition-all">
              Start Free Trial
            </button>
          </a>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

