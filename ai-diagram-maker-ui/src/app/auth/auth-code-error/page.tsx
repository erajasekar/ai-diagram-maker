import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import { isSunsetModeEnabled, SUNSET_COPY } from '@/lib/sunset'

export default function AuthCodeError() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
            <AlertCircle className="h-6 w-6 text-red-600" />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            Authentication Error
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Sorry, we couldn&apos;t log you in. There was an issue with the authentication process.
          </p>
          {isSunsetModeEnabled() && (
            <p className="mt-4 text-sm text-gray-700">
              <strong>{SUNSET_COPY.signupClosedTitle}</strong> {SUNSET_COPY.signupClosedBody}
            </p>
          )}
        </div>
        
        <div className="mt-8 space-y-4">
          <Link
            href="/login"
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
          >
            Try Again
          </Link>
          
          <div className="text-center">
            <p className="text-xs text-gray-500">
              If this problem persists, please contact support.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
