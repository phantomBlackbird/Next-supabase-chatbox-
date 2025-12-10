'use client'

import { useRouter } from 'next/navigation'
import { FaUser, FaUserShield } from 'react-icons/fa'

export default function Home() {
  const router = useRouter()

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl shadow-xl">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Customer Care Chat
          </h1>
          <p className="text-gray-600 mb-8">
            Connect with support or provide assistance
          </p>
        </div>

        <div className="space-y-6">
          <div 
            onClick={() => router.push('/customer/login')}
            className="group p-6 border-2 border-blue-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 cursor-pointer transition-all duration-300 transform hover:-translate-y-1"
          >
            <div className="flex items-center space-x-4">
              <div className="bg-blue-100 p-3 rounded-lg group-hover:bg-blue-200 transition-colors">
                <FaUser className="text-3xl text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 mb-1">
                  Customer
                </h3>
                <p className="text-gray-600">
                  Need help? Chat with our support team
                </p>
              </div>
            </div>
          </div>

          <div 
            onClick={() => router.push('/admin/login')}
            className="group p-6 border-2 border-purple-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 cursor-pointer transition-all duration-300 transform hover:-translate-y-1"
          >
            <div className="flex items-center space-x-4">
              <div className="bg-purple-100 p-3 rounded-lg group-hover:bg-purple-200 transition-colors">
                <FaUserShield className="text-3xl text-purple-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900 mb-1">
                  Admin
                </h3>
                <p className="text-gray-600">
                  Support team access
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-500 text-center">
            Secure and encrypted communication
          </p>
        </div>
      </div>
    </div>
  )
}
