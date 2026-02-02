"use client"

import { useSession } from "next-auth/react"
import { Sidebar } from "./Sidebar"
import { Header } from "./Header"

export function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()

  // Show sidebar and header only for authenticated users
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (status === "authenticated" && session) {
    return (
      <>
        <Sidebar />
        <Header />
        <main className="ml-64 mt-16 p-6 bg-background min-h-screen transition-all duration-300 animate-fade-in">
          {children}
        </main>
      </>
    )
  }

  // For unauthenticated users (landing page, login, etc.), show without sidebar/header
  return <main className="min-h-screen">{children}</main>
}

