'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getAdminSession, clearAdminSession } from '@/lib/auth'
import { FaPaperPlane, FaPaperclip, FaArrowLeft, FaSignOutAlt } from 'react-icons/fa'

export default function AdminChat() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [customer, setCustomer] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const router = useRouter()
  const params = useParams()

  useEffect(() => {
    // Check admin session
    if (!getAdminSession()) {
      router.push('/admin/login')
      return
    }

    if (params.customerId) {
      fetchCustomer()
      fetchMessages()
      
      // Subscribe to new messages
      const subscription = supabase
        .channel(`admin:${params.customerId}`)
        .on('postgres_changes', 
          { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'messages',
            filter: `customer_id=eq.${params.customerId}`
          }, 
          (payload) => {
            setMessages(prev => [...prev, payload.new])
            markAsRead(payload.new.id)
          }
        )
        .subscribe()

      return () => {
        subscription.unsubscribe()
      }
    }
  }, [params.customerId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchCustomer = async () => {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', params.customerId)
      .single()

    if (!error && data) {
      setCustomer(data)
    }
  }

  const fetchMessages = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('customer_id', params.customerId)
      .order('created_at', { ascending: true })

    if (!error && data) {
      setMessages(data)
      // Mark all customer messages as read
      data.forEach(msg => {
        if (!msg.is_read && msg.sender_type === 'customer') {
          markAsRead(msg.id)
        }
      })
    }
    setLoading(false)
  }

  const markAsRead = async (messageId) => {
    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('id', messageId)
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!message.trim()) return

    const newMessage = {
      customer_id: params.customerId,
      sender_type: 'admin',
      content: message.trim(),
      created_at: new Date().toISOString()
    }

    // Optimistically update UI
    setMessages(prev => [...prev, { ...newMessage, id: Date.now().toString() }])
    setMessage('')

    // Save to database
    const { error } = await supabase
      .from('messages')
      .insert([newMessage])

    if (error) {
      console.error('Error sending message:', error)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB')
      return
    }

    setUploading(true)

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${params.customerId}/${Date.now()}.${fileExt}`
      
      const { data, error: uploadError } = await supabase.storage
        .from('chat-files')
        .upload(fileName, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('chat-files')
        .getPublicUrl(fileName)

      const fileMessage = {
        customer_id: params.customerId,
        sender_type: 'admin',
        content: '',
        file_url: publicUrl,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        created_at: new Date().toISOString()
      }

      await supabase
        .from('messages')
        .insert([fileMessage])

      setMessages(prev => [...prev, { ...fileMessage, id: Date.now().toString() }])
    } catch (error) {
      console.error('Upload error:', error)
      alert('Failed to upload file')
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleLogout = () => {
    clearAdminSession()
    router.push('/')
  }

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Customer not found</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.push('/admin/dashboard')}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
            >
              <FaArrowLeft />
              <span>Back</span>
            </button>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="font-semibold text-blue-600">
                  {customer.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  {customer.name}
                </h1>
                <p className="text-sm text-gray-600">
                  IP: {customer.ip_address || 'Unknown'} • 
                  {customer.is_online ? (
                    <span className="text-green-600 ml-1">Online</span>
                  ) : (
                    <span className="text-gray-500 ml-1">Offline</span>
                  )}
                </p>
              </div>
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

      <div className="max-w-4xl mx-auto p-4">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {/* Chat Messages */}
          <div className="h-[calc(100vh-250px)] overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-500">
                <div className="text-center">
                  <p className="text-lg mb-2">No messages yet</p>
                  <p className="text-sm">Start the conversation!</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender_type === 'admin' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-2 ${msg.sender_type === 'admin' 
                        ? 'bg-purple-600 text-white rounded-br-none' 
                        : 'bg-gray-100 text-gray-900 rounded-bl-none'
                      }`}
                    >
                      {msg.file_url ? (
                        <div>
                          <p className="text-sm font-medium mb-1">
                            {msg.sender_type === 'admin' ? 'You' : customer.name} sent a file:
                          </p>
                          <a
                            href={msg.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center space-x-2 text-blue-600 hover:text-blue-700 underline"
                          >
                            <FaPaperclip />
                            <span>{msg.file_name}</span>
                          </a>
                        </div>
                      ) : (
                        <p>{msg.content}</p>
                      )}
                      <p className={`text-xs mt-1 ${msg.sender_type === 'admin' ? 'text-purple-200' : 'text-gray-500'}`}>
                        {formatTime(msg.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Message Input */}
          <div className="border-t border-gray-200 p-4">
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept="image/*,.pdf,.doc,.docx"
              />
              
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="px-4 py-3 bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-50 transition-colors"
              >
                {uploading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-600"></div>
                ) : (
                  <FaPaperclip className="text-gray-600" />
                )}
              </button>

              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                disabled={uploading}
              />

              <button
                type="submit"
                disabled={!message.trim() || uploading}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center space-x-2"
              >
                <span>Send</span>
                <FaPaperPlane />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
