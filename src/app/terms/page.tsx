"use client"

import { PublicHeader } from "@/components/layout/PublicHeader"
import { PublicFooter } from "@/components/layout/PublicFooter"

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <PublicHeader />
      <div className="flex-1 container mx-auto px-4 py-20 max-w-4xl">
        <div className="animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-8 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
            Terms of Service
          </h1>
          <p className="text-gray-400 mb-8">Last updated: {new Date().toLocaleDateString()}</p>

          <div className="prose prose-invert max-w-none space-y-8 text-gray-300">
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">1. Acceptance of Terms</h2>
              <p className="text-gray-300 leading-relaxed">
                By accessing and using Trade Journal ("the Service"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">2. Use License</h2>
              <p className="text-gray-300 leading-relaxed">
                Permission is granted to temporarily use Trade Journal for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:
              </p>
              <ul className="list-disc pl-6 mt-4 space-y-2 text-gray-300">
                <li>Modify or copy the materials</li>
                <li>Use the materials for any commercial purpose or for any public display</li>
                <li>Attempt to reverse engineer any software contained in Trade Journal</li>
                <li>Remove any copyright or other proprietary notations from the materials</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">3. Subscription and Payment</h2>
              <p className="text-gray-300 leading-relaxed">
                Trade Journal operates on a subscription basis. By subscribing, you agree to:
              </p>
              <ul className="list-disc pl-6 mt-4 space-y-2 text-gray-300">
                <li>Pay the monthly subscription fee of $10 USD</li>
                <li>Provide accurate payment information</li>
                <li>Authorize us to charge your payment method for recurring subscriptions</li>
                <li>Understand that subscriptions automatically renew unless cancelled</li>
                <li>Cancel your subscription at any time through your account settings</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">4. Free Trial</h2>
              <p className="text-gray-300 leading-relaxed">
                We offer a 3-week free trial to new users. The trial period begins when you create your account. No credit card is required to start your trial. At the end of the trial period, you will be required to subscribe to continue using the Service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">5. User Accounts</h2>
              <p className="text-gray-300 leading-relaxed">
                You are responsible for maintaining the confidentiality of your account and password. You agree to:
              </p>
              <ul className="list-disc pl-6 mt-4 space-y-2 text-gray-300">
                <li>Maintain the security of your account credentials</li>
                <li>Accept responsibility for all activities under your account</li>
                <li>Notify us immediately of any unauthorized use</li>
                <li>Provide accurate and complete information when creating your account</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">6. Data and Privacy</h2>
              <p className="text-gray-300 leading-relaxed">
                Your trading data is stored securely and privately. We do not share your trading information with third parties. Please review our Privacy Policy for more information on how we handle your data.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">7. Refund Policy</h2>
              <p className="text-gray-300 leading-relaxed">
                Subscription fees are non-refundable. However, you may cancel your subscription at any time, and you will continue to have access until the end of your current billing period.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">8. Limitation of Liability</h2>
              <p className="text-gray-300 leading-relaxed">
                Trade Journal is provided "as is" without warranties of any kind. We are not liable for any trading losses or decisions made based on the information provided by the Service. The Service is a tool for tracking and analysis, not financial advice.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">9. Changes to Terms</h2>
              <p className="text-gray-300 leading-relaxed">
                We reserve the right to modify these terms at any time. We will notify users of any significant changes. Continued use of the Service after changes constitutes acceptance of the new terms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">10. Contact Information</h2>
              <p className="text-gray-300 leading-relaxed">
                If you have any questions about these Terms of Service, please contact us through the support channels provided in the application.
              </p>
            </section>
          </div>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

