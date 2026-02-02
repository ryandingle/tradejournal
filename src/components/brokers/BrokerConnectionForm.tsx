"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

type BrokerType = 'tradovate' | 'dxtrade' | 'metatrader5' | 'ninjatrader' | 'ctrader'

interface BrokerConnectionFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  brokerAccount?: any
}

const brokerConfigs: Record<BrokerType, { fields: string[]; label: string }> = {
  tradovate: {
    label: 'Tradovate',
    fields: ['username', 'password', 'appId', 'appSecret', 'accountId'],
  },
  dxtrade: {
    label: 'DXTrade',
    fields: ['username', 'password', 'server', 'accountId'],
  },
  metatrader5: {
    label: 'MetaTrader 5',
    fields: ['login', 'password', 'server', 'apiUrl'],
  },
  ninjatrader: {
    label: 'NinjaTrader',
    fields: ['apiKey', 'apiSecret', 'accountId', 'apiUrl'],
  },
  ctrader: {
    label: 'cTrader',
    fields: ['clientId', 'clientSecret', 'accountId', 'apiUrl'],
  },
}

export function BrokerConnectionForm({
  open,
  onOpenChange,
  onSuccess,
  brokerAccount,
}: BrokerConnectionFormProps) {
  const [loading, setLoading] = useState(false)
  const [testing, setTesting] = useState(false)
  const [broker, setBroker] = useState<BrokerType>('tradovate')
  const [formData, setFormData] = useState({
    name: '',
    accountId: '',
    accountNumber: '',
    syncEnabled: true,
    credentials: {} as Record<string, string>,
  })

  useEffect(() => {
    if (brokerAccount) {
      setBroker(brokerAccount.broker as BrokerType)
      setFormData({
        name: brokerAccount.name,
        accountId: brokerAccount.accountId,
        accountNumber: brokerAccount.accountNumber || '',
        syncEnabled: brokerAccount.syncEnabled,
        credentials: {}, // Don't populate credentials for security
      })
    } else {
      setBroker('tradovate')
      setFormData({
        name: '',
        accountId: '',
        accountNumber: '',
        syncEnabled: true,
        credentials: {},
      })
    }
  }, [brokerAccount, open])

  const handleFieldChange = (field: string, value: string) => {
    if (field === 'name' || field === 'accountId' || field === 'accountNumber') {
      setFormData({ ...formData, [field]: value })
    } else {
      setFormData({
        ...formData,
        credentials: { ...formData.credentials, [field]: value },
      })
    }
  }

  const handleTestConnection = async () => {
    setTesting(true)
    try {
      const url = brokerAccount
        ? `/api/brokers/${brokerAccount.id}/test`
        : `/api/brokers/test`
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          broker,
          credentials: formData.credentials,
        }),
      })

      const data = await response.json()

      if (data.success) {
        alert('Connection successful!')
      } else {
        alert(`Connection failed: ${data.error}`)
      }
    } catch (error: any) {
      alert(`Error testing connection: ${error.message}`)
    } finally {
      setTesting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const url = brokerAccount
        ? `/api/brokers/${brokerAccount.id}`
        : '/api/brokers'
      const method = brokerAccount ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          broker,
          accountId: formData.accountId,
          accountNumber: formData.accountNumber || null,
          credentials: formData.credentials,
          syncEnabled: formData.syncEnabled,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to save broker account')
      }

      onSuccess()
      onOpenChange(false)
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "An error occurred",
      })
    } finally {
      setLoading(false)
    }
  }

  const config = brokerConfigs[broker]
  const credentialFields = config.fields.filter(f => 
    !['accountId', 'apiUrl'].includes(f)
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {brokerAccount ? 'Edit Broker Connection' : 'Connect Broker'}
          </DialogTitle>
          <DialogDescription>
            Connect your trading account to automatically sync trades
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="broker">Broker *</Label>
            <Select
              value={broker}
              onValueChange={(value) => setBroker(value as BrokerType)}
              disabled={!!brokerAccount}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tradovate">Tradovate</SelectItem>
                <SelectItem value="dxtrade">DXTrade</SelectItem>
                <SelectItem value="metatrader5">MetaTrader 5</SelectItem>
                <SelectItem value="ninjatrader">NinjaTrader</SelectItem>
                <SelectItem value="ctrader">cTrader</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="name">Account Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              placeholder="e.g., My Tradovate Account"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="accountId">Account ID *</Label>
              <Input
                id="accountId"
                value={formData.accountId}
                onChange={(e) => handleFieldChange('accountId', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="accountNumber">Account Number</Label>
              <Input
                id="accountNumber"
                value={formData.accountNumber}
                onChange={(e) => handleFieldChange('accountNumber', e.target.value)}
              />
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-medium mb-4">Credentials</h3>
            <div className="space-y-4">
              {credentialFields.map((field) => (
                <div key={field}>
                  <Label htmlFor={field}>
                    {field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')} *
                  </Label>
                  <Input
                    id={field}
                    type={field.includes('password') || field.includes('secret') ? 'password' : 'text'}
                    value={formData.credentials[field] || ''}
                    onChange={(e) => handleFieldChange(field, e.target.value)}
                    required
                  />
                </div>
              ))}
              {broker === 'metatrader5' && (
                <div>
                  <Label htmlFor="apiUrl">API URL (Optional)</Label>
                  <Input
                    id="apiUrl"
                    value={formData.credentials.apiUrl || ''}
                    onChange={(e) => handleFieldChange('apiUrl', e.target.value)}
                    placeholder="https://api.metatrader5.com"
                  />
                </div>
              )}
              {(broker === 'ninjatrader' || broker === 'ctrader') && (
                <div>
                  <Label htmlFor="apiUrl">API URL (Optional)</Label>
                  <Input
                    id="apiUrl"
                    value={formData.credentials.apiUrl || ''}
                    onChange={(e) => handleFieldChange('apiUrl', e.target.value)}
                    placeholder={broker === 'ninjatrader' ? 'https://api.ninjatrader.com' : 'https://openapi.ctrader.com'}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="syncEnabled"
              checked={formData.syncEnabled}
              onChange={(e) =>
                setFormData({ ...formData, syncEnabled: e.target.checked })
              }
              className="rounded border-gray-300"
            />
            <Label htmlFor="syncEnabled">Enable automatic sync</Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleTestConnection}
              disabled={testing || loading}
            >
              {testing ? 'Testing...' : 'Test Connection'}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || testing}>
              {loading ? 'Saving...' : brokerAccount ? 'Update' : 'Connect'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

