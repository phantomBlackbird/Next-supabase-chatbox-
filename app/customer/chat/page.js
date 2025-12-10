'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getCustomerSession, clearCustomerSession } from '@/lib/auth'
import { FaPaperPlane, FaImage, FaPaperclip, FaSignOutAlt } from 'react-icons/fa'

export default function CustomerChat() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const router = useRouter()

  const session = getCustomerSession()

  useEffect(() => {
    // Check if user is logged in
    if (!session.isLoggedIn || !session.customerId) {
      router.push('/customer/login')
      return
    }

    // Update customer online status
    updateOnlineStatus(true)
    
    // Fetch messages
    fetchMessages()
    
    // Subscribe to new messages
    const subscription = supabase
      .channel(`customer:${session.customerId}`)
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `customer_id=eq.${session.customerId}`
        }, 
        (payload) => {
          setMessages(prev => [...prev, payload.new])
          markAsRead(payload.new.id)
        }
      )
      .subscribe()

    // Set up periodic online status update
    const interval = setInterval(() => {
      updateOnlineStatus(true)
    }, 30000)

    return () => {
      subscription.unsubscribe()
      updateOnlineStatus(false)
      clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const updateOnlineStatus = async (isOnline) => {
    await supabase
      .from('customers')
      .update({ 
        is_online: isOnline,
        last_seen: new Date().toISOString()
      })
      .eq('id', session.customerId)
  }

  const fetchMessages = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('customer_id', session.customerId)
      .order('created_at', { ascending: true })

    if (!error && data) {
      setMessages(data)
      // Mark all messages as read
      data.forEach(msg => {
        if (!msg.is_read && msg.sender_type === 'admin') {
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
      customer_id: session.customerId,
      sender_type: 'customer',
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
      const fileName = `${session.customerId}/${Date.now()}.${fileExt}`
      
      const { data, error: uploadError } = await supabase.storage
        .from('chat-files')
        .upload(fileName, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('chat-files')
        .getPublicUrl(fileName)

      const fileMessage = {
        customer_id: session.customerId,
        sender_type: 'customer',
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
    clearCustomerSession()
    updateOnlineStatus(false)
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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Support Chat
            </h1>
            <p className="text-sm text-gray-600">
              Welcome, {session.customerName}
            </p>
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
                    className={`flex ${msg.sender_type === 'customer' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-2 ${msg.sender_type === 'customer' 
                        ? 'bg-blue-600 text-white rounded-br-none' 
                        : 'bg-gray-100 text-gray-900 rounded-bl-none'
                      }`}
                    >
                      {msg.file_url ? (
                        <div>
                          <p className="text-sm font-medium mb-1">
                            {msg.sender_type === 'customer' ? 'You' : 'Support'} sent a file:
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
                      <p className={`text-xs mt-1 ${msg.sender_type === 'customer' ? 'text-blue-200' : 'text-gray-500'}`}>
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
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={uploading}
              />

              <button
                type="submit"
                disabled={!message.trim() || uploading}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center space-x-2"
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
