"use client"

import { PublicHeader } from "@/components/layout/PublicHeader"
import { PublicFooter } from "@/components/layout/PublicFooter"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export default function FAQPage() {
  const faqs = [
    {
      question: "How does the free trial work?",
      answer: "New users get a 3-week free trial with full access to all features. No credit card is required to start your trial. At the end of the trial period, you'll need to subscribe to continue using the service.",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept credit cards through Stripe and PayPal. All payments are processed securely through our payment partners.",
    },
    {
      question: "Can I cancel my subscription anytime?",
      answer: "Yes, you can cancel your subscription at any time through your account settings. You'll continue to have access until the end of your current billing period.",
    },
    {
      question: "What happens to my data if I cancel?",
      answer: "Your data remains stored in your account. If you resubscribe within 90 days, all your data will still be available. After 90 days of inactivity, we may delete your account data.",
    },
    {
      question: "Which brokers do you support?",
      answer: "We support Tradovate, DXTrade, MetaTrader 5, NinjaTrader, and cTrader. You can also manually enter trades or import from CSV files.",
    },
    {
      question: "How do I import trades from CSV?",
      answer: "Click the 'Import Trades' button in the header, select your CSV file, and the system will automatically parse and import your trades. We support Tradovate fills format and can handle multiple accounts.",
    },
    {
      question: "What is the consistency score?",
      answer: "The consistency score measures how consistently you achieve your trading goals. It's calculated based on profit goal achievement, P&L variance, win rate stability, and trade frequency.",
    },
    {
      question: "Can I use multiple accounts?",
      answer: "Yes! You can add unlimited broker accounts and track them separately. Each account has its own balance, trades, and analytics. No limits on the number of accounts you can connect.",
    },
    {
      question: "Is my trading data secure?",
      answer: "Yes, all your data is encrypted and stored securely. We never share your trading information with third parties. Your data is private and confidential.",
    },
    {
      question: "Do you offer refunds?",
      answer: "Subscription fees are non-refundable. However, you can cancel at any time and will have access until the end of your billing period.",
    },
    {
      question: "How do profit goals work?",
      answer: "You can set profit goals for 2-week periods. The system tracks your progress and notifies you when you achieve your goals. Goals can be set per account or for all accounts.",
    },
    {
      question: "What if I have technical issues?",
      answer: "Contact our support team through the application or email. We typically respond within 24 hours and offer priority support for all subscribers.",
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <PublicHeader />
      <div className="flex-1 container mx-auto px-4 py-20 max-w-4xl">
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
            Frequently Asked Questions
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Find answers to common questions about Trade Journal
          </p>
        </div>

        <Card className="bg-slate-800/50 border-purple-500/20 animate-scale-in">
          <CardContent className="p-6">
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="border-purple-500/20">
                  <AccordionTrigger className="text-white hover:text-purple-400 text-left">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-300 leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>

        <div className="mt-12 text-center">
          <Card className="bg-slate-800/50 border-purple-500/20">
            <CardHeader>
              <CardTitle className="text-white">Still have questions?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-400 mb-4">
                Can't find the answer you're looking for? Please contact our support team.
              </p>
              <a href="mailto:support@tradejournal.com">
                <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-all">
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

