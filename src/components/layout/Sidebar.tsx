"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import {
  BarChart3,
  BookOpen,
  Home,
  TrendingUp,
  Link as LinkIcon,
  Calendar,
  LogOut,
  User,
  Wallet,
  Target,
  Shield,
  Play,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"

const navItems = [
      { href: "/dashboard", label: "Dashboard", icon: Home },
      { href: "/trades", label: "Trades", icon: TrendingUp },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/calendar", label: "Calendar", icon: Calendar },
      { href: "/journal", label: "Journal", icon: BookOpen },
      { href: "/backtesting", label: "Backtesting", icon: Play },
      { href: "/accounts", label: "Accounts", icon: Wallet },
      { href: "/profit-goals", label: "Profit Goals", icon: Target },
      { href: "/brokers", label: "Brokers", icon: LinkIcon },
    ]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    if (session) {
      checkAdminStatus()
    }
  }, [session])

  const checkAdminStatus = async () => {
    try {
      const response = await fetch("/api/admin/check")
      if (response.ok) {
        const data = await response.json()
        setIsAdmin(data.isAdmin)
      }
    } catch (error) {
      console.error("Error checking admin status:", error)
    }
  }

  if (pathname === "/login") {
    return null
  }

  if (!session) {
    return null
  }

  return (
    <div className="fixed left-0 top-0 h-screen w-64 bg-[#1a0d33] text-white flex flex-col z-50 border-r border-purple-900/50 shadow-2xl transition-all duration-300 animate-slide-down">
      {/* Logo */}
      <div className="p-6 border-b border-purple-900/50">
        <Link href="/" className="flex items-center space-x-2 group transition-transform duration-300 hover:scale-105">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg flex items-center justify-center shadow-lg group-hover:shadow-purple-500/50 transition-shadow duration-300">
            <TrendingUp className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-purple-300 to-purple-100 bg-clip-text text-transparent">Trade Journal</span>
        </Link>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {navItems.map((item, index) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center space-x-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-300 animate-slide-up",
                "hover:translate-x-1 hover:shadow-lg",
                isActive
                  ? "bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-lg shadow-purple-500/50 scale-105"
                  : "text-purple-200 hover:bg-purple-900/50 hover:text-white"
              )}
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <Icon className={cn("h-5 w-5 transition-transform duration-300", isActive && "scale-110")} />
              <span>{item.label}</span>
            </Link>
          )
        })}
        {isAdmin && (
          <Link
            href="/admin"
            className={cn(
              "flex items-center space-x-3 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-300 animate-slide-up",
              "hover:translate-x-1 hover:shadow-lg",
              pathname === "/admin"
                ? "bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-lg shadow-purple-500/50 scale-105"
                : "text-purple-200 hover:bg-purple-900/50 hover:text-white"
            )}
          >
            <Shield className="h-5 w-5 transition-transform duration-300" />
            <span>Admin</span>
          </Link>
        )}
      </nav>

      {/* User Menu */}
      <div className="p-4 border-t border-purple-900/50">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-start text-purple-200 hover:bg-purple-900/50 hover:text-white transition-all duration-300 hover:scale-105"
            >
              <User className="h-5 w-5 mr-3 transition-transform duration-300 group-hover:scale-110" />
              <span className="truncate">
                {session.user?.name || session.user?.email}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => signOut()}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

