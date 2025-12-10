'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getAdminSession, clearAdminSession } from '@/lib/auth'
import { FaUsers, FaComment, FaSignOutAlt, FaCircle } from 'react-icons/fa'

export default function AdminDashboard() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const router = useRouter()

  useEffect(() => {
    // Check admin session
    if (!getAdminSession()) {
      router.push('/admin/login')
      return
    }

    fetchCustomers()
    
    // Subscribe to customer status changes
    const subscription = supabase
      .channel('customers')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'customers' 
        }, 
        () => {
          fetchCustomers()
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const fetchCustomers = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('is_online', { ascending: false })
      .order('last_seen', { ascending: false })

    if (!error && data) {
      setCustomers(data)
      
      // Get unread message counts
      const customersWithCounts = await Promise.all(
        data.map(async (customer) => {
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('customer_id', customer.id)
            .eq('sender_type', 'customer')
            .eq('is_read', false)

          return {
            ...customer,
            unreadCount: count || 0
          }
        })
      )

      setCustomers(customersWithCounts)
    }
    setLoading(false)
  }

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer)
    router.push(`/admin/chat/${customer.id}`)
  }

  const handleLogout = () => {
    clearAdminSession()
    router.push('/')
  }

  const formatTime = (timestamp) => {
    if (!timestamp) return 'Never'
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date
    
    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="bg-purple-100 p-2 rounded-lg">
              <FaUsers className="text-xl text-purple-600" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                Customer Support Dashboard
              </h1>
              <p className="text-sm text-gray-600">
                Active customers: {customers.filter(c => c.is_online).length}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center space-x-2 text-red-600 hover:text-red-700 font-medium"
          >
            <FaSignOutAlt />
            <span>Logout</span>
          </button>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Statistics */}
          <div className="lg:col-span-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-xl shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Customers</p>
                    <p className="text-2xl font-bold text-gray-900">{customers.length}</p>
                  </div>
                  <FaUsers className="text-2xl text-blue-600" />
                </div>
              </div>
              <div className="bg-white rounded-xl shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Online Now</p>
                    <p className="text-2xl font-bold text-green-600">
                      {customers.filter(c => c.is_online).length}
                    </p>
                  </div>
                  <FaCircle className="text-2xl text-green-500" />
                </div>
              </div>
              <div className="bg-white rounded-xl shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Unread Messages</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {customers.reduce((sum, c) => sum + c.unreadCount, 0)}
                    </p>
                  </div>
                  <FaComment className="text-2xl text-orange-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Customers List */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">
                  Customers
                </h2>
              </div>
              <div className="divide-y divide-gray-200 max-h-[calc(100vh-300px)] overflow-y-auto">
                {customers.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    <FaUsers className="text-4xl mx-auto mb-3 text-gray-300" />
                    <p>No customers yet</p>
                  </div>
                ) : (
                  customers.map((customer) => (
                    <div
                      key={customer.id}
                      onClick={() => handleSelectCustomer(customer)}
                      className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="relative">
                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                              <span className="text-lg font-semibold text-blue-600">
                                {customer.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            {customer.is_online && (
                              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                            )}
                          </div>
                          <div>
                            <h3 className="font-medium text-gray-900">
                              {customer.name}
                              {customer.unreadCount > 0 && (
                                <span className="ml-2 inline-flex items-center justify-center w-6 h-6 bg-red-500 text-white text-xs rounded-full">
                                  {customer.unreadCount}
                                </span>
                              )}
                            </h3>
                            <p className="text-sm text-gray-600">
                              IP: {customer.ip_address || 'Unknown'}
                            </p>
                            <p className="text-xs text-gray-500">
                              Last seen: {formatTime(customer.last_seen)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">
                            {customer.is_online ? (
                              <span className="inline-flex items-center text-green-600">
                                <FaCircle className="text-xs mr-1" />
                                Online
                              </span>
                            ) : (
                              <span className="text-gray-500">Offline</span>
                            )}
                          </p>
                          <button className="mt-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors">
                            Chat Now
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
