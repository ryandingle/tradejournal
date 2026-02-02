import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ConditionalLayout } from "@/components/layout/ConditionalLayout"
import { SessionProvider } from "@/components/auth/SessionProvider"
import { Toaster } from "@/components/ui/toaster"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Trade Journal - Professional Trading Journal App",
  description: "Track, analyze, and improve your trading performance",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <SessionProvider>
          <ConditionalLayout>{children}</ConditionalLayout>
          <Toaster />
        </SessionProvider>
      </body>
    </html>
  )
}

