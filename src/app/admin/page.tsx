"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Users, DollarSign, Settings, Shield, CreditCard } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface User {
  id: string
  email: string
  name: string | null
  isAdmin: boolean
  balance: number
  createdAt: string
  subscription: {
    status: string
    trialEndDate: string | null
    currentPeriodEnd: string | null
  } | null
  _count: {
    trades: number
    brokerAccounts: number
  }
}

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { toast } = useToast()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [subscriptionPrice, setSubscriptionPrice] = useState(10.0)
  const [newPrice, setNewPrice] = useState("10.0")
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [isAdmin, setIsAdmin] = useState(false)
  const [paymentConfig, setPaymentConfig] = useState<any>(null)
  const [paymentConfigLoading, setPaymentConfigLoading] = useState(true)
  const [localPaymentConfig, setLocalPaymentConfig] = useState<any>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
      return
    }

    if (session) {
      checkAdminStatus()
      fetchUsers()
      fetchSubscriptionPrice()
      fetchPaymentConfig()
    }
  }, [session, status, router, page])

  const checkAdminStatus = async () => {
    try {
      const response = await fetch("/api/admin/check")
      if (response.ok) {
        const data = await response.json()
        setIsAdmin(data.isAdmin)
        if (!data.isAdmin) {
          router.push("/dashboard")
          toast({
            title: "Access Denied",
            description: "You don't have admin access.",
            variant: "destructive",
          })
        }
      }
    } catch (error) {
      console.error("Error checking admin status:", error)
    }
  }

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/users?page=${page}&limit=50`)
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users)
        setTotal(data.total)
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch users",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching users:", error)
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchSubscriptionPrice = async () => {
    try {
      const response = await fetch("/api/admin/subscription-price")
      if (response.ok) {
        const data = await response.json()
        setSubscriptionPrice(data.price)
        setNewPrice(data.price.toString())
      }
    } catch (error) {
      console.error("Error fetching subscription price:", error)
    }
  }

  const toggleAdminStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          isAdmin: !currentStatus,
        }),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: `User ${!currentStatus ? "promoted to" : "removed from"} admin`,
        })
        fetchUsers()
      } else {
        const data = await response.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update user",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating user:", error)
      toast({
        title: "Error",
        description: "Failed to update user",
        variant: "destructive",
      })
    }
  }

  const fetchPaymentConfig = async () => {
    try {
      setPaymentConfigLoading(true)
      const response = await fetch("/api/admin/payment-config")
      if (response.ok) {
        const data = await response.json()
        setPaymentConfig(data)
        setLocalPaymentConfig(data)
      }
    } catch (error) {
      console.error("Error fetching payment config:", error)
    } finally {
      setPaymentConfigLoading(false)
    }
  }

  const updatePaymentConfig = async () => {
    try {
      const response = await fetch("/api/admin/payment-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(localPaymentConfig),
      })

      if (response.ok) {
        const data = await response.json()
        setPaymentConfig(data)
        setLocalPaymentConfig(data)
        toast({
          title: "Success",
          description: "Payment configuration updated",
        })
      } else {
        const data = await response.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update payment config",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating payment config:", error)
      toast({
        title: "Error",
        description: "Failed to update payment config",
        variant: "destructive",
      })
    }
  }

  const updateSubscriptionPrice = async () => {
    try {
      const price = parseFloat(newPrice)
      if (isNaN(price) || price <= 0) {
        toast({
          title: "Invalid Price",
          description: "Please enter a valid price",
          variant: "destructive",
        })
        return
      }

      const response = await fetch("/api/admin/subscription-price", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price }),
      })

      if (response.ok) {
        const data = await response.json()
        setSubscriptionPrice(price)
        toast({
          title: "Success",
          description: data.message || "Subscription price updated",
        })
      } else {
        const data = await response.json()
        toast({
          title: "Error",
          description: data.error || "Failed to update price",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating price:", error)
      toast({
        title: "Error",
        description: "Failed to update price",
        variant: "destructive",
      })
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!isAdmin) {
    return null
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Shield className="w-8 h-8 text-purple-500" />
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">Manage users, subscriptions, and settings</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="animate-scale-in">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{total}</div>
          </CardContent>
        </Card>

        <Card className="animate-scale-in">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subscription Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${subscriptionPrice.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">per month</p>
          </CardContent>
        </Card>

        <Card className="animate-scale-in">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Admin Users</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {users.filter(u => u.isAdmin).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Settings Tabs */}
      <Tabs defaultValue="subscription" className="space-y-4">
        <TabsList>
          <TabsTrigger value="subscription">Subscription</TabsTrigger>
          <TabsTrigger value="payments">Payment Configuration</TabsTrigger>
        </TabsList>

        <TabsContent value="subscription">
          <Card className="animate-scale-in">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Subscription Settings
              </CardTitle>
              <CardDescription>Manage subscription pricing</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <Label htmlFor="price">Monthly Subscription Price (USD)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="10.00"
                  />
                </div>
                <Button onClick={updateSubscriptionPrice}>
                  Update Price
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Note: This updates the price for new subscriptions. Existing subscriptions will keep their current price.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card className="animate-scale-in">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Payment Configuration
              </CardTitle>
              <CardDescription>Configure PayPal and Stripe payment settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {paymentConfigLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-muted-foreground">Loading payment configuration...</p>
                </div>
              ) : localPaymentConfig ? (
                <>
                  {/* Enabled Providers */}
                  <div className="space-y-2">
                    <Label>Enabled Payment Providers</Label>
                    <div className="flex gap-4">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="stripe-enabled"
                          checked={localPaymentConfig?.enabledProviders?.includes('stripe') || false}
                          onChange={(e) => {
                            const providers = e.target.checked
                              ? [...(localPaymentConfig?.enabledProviders || []).filter((p: string) => p !== 'stripe'), 'stripe']
                              : (localPaymentConfig?.enabledProviders || []).filter((p: string) => p !== 'stripe')
                            setLocalPaymentConfig({ ...localPaymentConfig, enabledProviders: providers })
                          }}
                          className="rounded"
                        />
                        <Label htmlFor="stripe-enabled" className="cursor-pointer">Stripe (Credit Card)</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="paypal-enabled"
                          checked={localPaymentConfig?.enabledProviders?.includes('paypal') || false}
                          onChange={(e) => {
                            const providers = e.target.checked
                              ? [...(localPaymentConfig?.enabledProviders || []).filter((p: string) => p !== 'paypal'), 'paypal']
                              : (localPaymentConfig?.enabledProviders || []).filter((p: string) => p !== 'paypal')
                            setLocalPaymentConfig({ ...localPaymentConfig, enabledProviders: providers })
                          }}
                          className="rounded"
                        />
                        <Label htmlFor="paypal-enabled" className="cursor-pointer">PayPal</Label>
                      </div>
                    </div>
                  </div>

                  {/* Stripe Configuration */}
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="font-semibold text-lg">Stripe Configuration</h3>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="stripe-publishable-key">Stripe Publishable Key</Label>
                        <Input
                          id="stripe-publishable-key"
                          type="text"
                          value={localPaymentConfig?.stripePublishableKey || ''}
                          onChange={(e) => setLocalPaymentConfig({ ...localPaymentConfig, stripePublishableKey: e.target.value })}
                          placeholder="pk_test_..."
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Found in your Stripe Dashboard → Developers → API keys
                        </p>
                      </div>
                      <div>
                        <Label htmlFor="stripe-secret-key">Stripe Secret Key</Label>
                        <Input
                          id="stripe-secret-key"
                          type="password"
                          value={localPaymentConfig?.stripeSecretKey || ''}
                          onChange={(e) => setLocalPaymentConfig({ ...localPaymentConfig, stripeSecretKey: e.target.value })}
                          placeholder="sk_test_..."
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Keep this secret. Found in your Stripe Dashboard → Developers → API keys
                        </p>
                      </div>
                      <div>
                        <Label htmlFor="stripe-webhook-secret">Stripe Webhook Secret</Label>
                        <Input
                          id="stripe-webhook-secret"
                          type="password"
                          value={localPaymentConfig?.stripeWebhookSecret || ''}
                          onChange={(e) => setLocalPaymentConfig({ ...localPaymentConfig, stripeWebhookSecret: e.target.value })}
                          placeholder="whsec_..."
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Found in your Stripe Dashboard → Developers → Webhooks
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* PayPal Configuration */}
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="font-semibold text-lg">PayPal Configuration</h3>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="paypal-client-id">PayPal Client ID</Label>
                        <Input
                          id="paypal-client-id"
                          type="text"
                          value={localPaymentConfig?.paypalClientId || ''}
                          onChange={(e) => setLocalPaymentConfig({ ...localPaymentConfig, paypalClientId: e.target.value })}
                          placeholder="Client ID from PayPal Developer Dashboard"
                        />
                      </div>
                      <div>
                        <Label htmlFor="paypal-client-secret">PayPal Client Secret</Label>
                        <Input
                          id="paypal-client-secret"
                          type="password"
                          value={localPaymentConfig?.paypalClientSecret || ''}
                          onChange={(e) => setLocalPaymentConfig({ ...localPaymentConfig, paypalClientSecret: e.target.value })}
                          placeholder="Client Secret from PayPal Developer Dashboard"
                        />
                      </div>
                      <div>
                        <Label htmlFor="paypal-mode">PayPal Mode</Label>
                        <select
                          id="paypal-mode"
                          value={localPaymentConfig?.paypalMode || 'sandbox'}
                          onChange={(e) => setLocalPaymentConfig({ ...localPaymentConfig, paypalMode: e.target.value })}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <option value="sandbox">Sandbox (Testing)</option>
                          <option value="live">Live (Production)</option>
                        </select>
                        <p className="text-xs text-muted-foreground mt-1">
                          Use sandbox for testing, live for production
                        </p>
                      </div>
                      <div>
                        <Label htmlFor="paypal-webhook-id">PayPal Webhook ID</Label>
                        <Input
                          id="paypal-webhook-id"
                          type="text"
                          value={localPaymentConfig?.paypalWebhookId || ''}
                          onChange={(e) => setLocalPaymentConfig({ ...localPaymentConfig, paypalWebhookId: e.target.value })}
                          placeholder="Webhook ID from PayPal Developer Dashboard"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-4 flex justify-end">
                    <Button onClick={updatePaymentConfig}>
                      Save Payment Configuration
                    </Button>
                  </div>
                  <div className="border-t pt-4">
                    <p className="text-sm text-muted-foreground">
                      <strong>Note:</strong> For production use, update these values in your environment variables:
                      <br />
                      <code className="text-xs bg-muted p-1 rounded">
                        STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET
                      </code>
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground">Failed to load payment configuration</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Users Management */}
      <Card className="animate-scale-in">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            User Management
          </CardTitle>
          <CardDescription>View and manage all users</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Email</th>
                  <th className="text-left p-2">Name</th>
                  <th className="text-left p-2">Status</th>
                  <th className="text-left p-2">Subscription</th>
                  <th className="text-left p-2">Trades</th>
                  <th className="text-left p-2">Accounts</th>
                  <th className="text-left p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b hover:bg-muted/50">
                    <td className="p-2">{user.email}</td>
                    <td className="p-2">{user.name || "-"}</td>
                    <td className="p-2">
                      {user.isAdmin ? (
                        <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs">
                          Admin
                        </span>
                      ) : (
                        <span className="px-2 py-1 bg-gray-500/20 text-gray-400 rounded text-xs">
                          User
                        </span>
                      )}
                    </td>
                    <td className="p-2">
                      {user.subscription ? (
                        <div className="text-sm">
                          <div className="capitalize">{user.subscription.status.toLowerCase()}</div>
                          {user.subscription.trialEndDate && (
                            <div className="text-xs text-muted-foreground">
                              Trial: {new Date(user.subscription.trialEndDate).toLocaleDateString()}
                            </div>
                          )}
                          {user.subscription.currentPeriodEnd && (
                            <div className="text-xs text-muted-foreground">
                              Ends: {new Date(user.subscription.currentPeriodEnd).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">No subscription</span>
                      )}
                    </td>
                    <td className="p-2">{user._count.trades}</td>
                    <td className="p-2">{user._count.brokerAccounts}</td>
                    <td className="p-2">
                      <Button
                        variant={user.isAdmin ? "destructive" : "default"}
                        size="sm"
                        onClick={() => toggleAdminStatus(user.id, user.isAdmin)}
                        disabled={user.id === session?.user?.id}
                      >
                        {user.isAdmin ? "Remove Admin" : "Make Admin"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {total > 50 && (
            <div className="flex justify-between items-center mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {((page - 1) * 50) + 1}-{Math.min(page * 50, total)} of {total}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => p + 1)}
                  disabled={page * 50 >= total}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

