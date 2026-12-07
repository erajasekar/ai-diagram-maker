'use client'

import { Suspense, useState, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Mail, Loader2, Github, AlertCircle, Info } from 'lucide-react'
import Link from 'next/link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { isSunsetModeEnabled, SUNSET_COPY } from '@/lib/sunset'

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  )
}

function LoginPageContent() {
  const sunsetMode = isSunsetModeEnabled()
  const searchParams = useSearchParams()
  const signupClosed = sunsetMode && searchParams.get('closed') === '1'

  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isGitHubLoading, setIsGitHubLoading] = useState(false)
  const [isEmailLoading, setIsEmailLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [emailMessage, setEmailMessage] = useState('')
  const [emailError, setEmailError] = useState('')
  const supabase = createClient()

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback`,
        },
      })

      if (error) {
        console.error('Error signing in:', error.message)
      }
    } catch (error) {
      console.error('Unexpected error:', error)
    } finally {
      setIsGoogleLoading(false)
    }
  }

  const handleGitHubSignIn = async () => {
    setIsGitHubLoading(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback`,
        },
      })

      if (error) {
        console.error('Error signing in with GitHub:', error.message)
      }
    } catch (error) {
      console.error('Unexpected error signing in with GitHub:', error)
    } finally {
      setIsGitHubLoading(false)
    }
  }

  const handleEmailSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setEmailMessage('')
    setEmailError('')

    if (!email.trim()) {
      setEmailError('Please enter your email address.')
      return
    }

    setIsEmailLoading(true)
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/api/auth/callback`,
        },
      })

      if (error) {
        setEmailError(error.message)
        return
      }

      setEmailMessage('Link sent. Please check your inbox (and spam folder).')
    } catch (error) {
      console.error('Unexpected error sending link:', error)
      setEmailError('Unable to send link. Please try again.')
    } finally {
      setIsEmailLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900">{sunsetMode ? 'Sign in' : 'Get Started'}</h2>
            <p className="mt-2 text-gray-600">
              {sunsetMode ? 'Existing accounts only' : 'Sign in to start creating amazing diagrams'}
            </p>
          </div>

          {signupClosed && (
            <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
              <AlertCircle />
              <AlertTitle className="line-clamp-none">{SUNSET_COPY.signupClosedTitle}</AlertTitle>
              <AlertDescription>{SUNSET_COPY.signupClosedBody}</AlertDescription>
            </Alert>
          )}

          {sunsetMode && (
            <Alert className="mb-6 border-amber-200 bg-amber-50 text-amber-900">
              <Info />
              <AlertTitle className="line-clamp-none">{SUNSET_COPY.loginNoticeTitle}</AlertTitle>
              <AlertDescription className="text-amber-900/90">{SUNSET_COPY.loginNoticeBody}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-3 ">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading || isGitHubLoading}
              className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isGoogleLoading ? (
                <Loader2 className="h-5 w-5 animate-spin mr-3" />
              ) : (
                <Mail className="h-5 w-5 mr-3 text-red-500" />
              )}
              {isGoogleLoading ? 'Signing in...' : 'Login with Gmail'}
            </button>

            <button
              type="button"
              onClick={handleGitHubSignIn}
              disabled={isGoogleLoading || isGitHubLoading}
              className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isGitHubLoading ? (
                <Loader2 className="h-5 w-5 animate-spin mr-3" />
              ) : (
                <Github className="h-5 w-5 mr-3 text-gray-900" />
              )}
              {isGitHubLoading ? 'Signing in...' : 'Login with GitHub'}
            </button>
          </div>

          {/*
            Email (magic link) sign-in — UI disabled for now; state + handleEmailSignIn kept below for easy restore.
          <div className="my-4 flex items-center" aria-hidden="true">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="px-3 text-xs font-medium uppercase tracking-wide text-gray-400">or</span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          <form onSubmit={handleEmailSignIn} className="space-y-3 mb-4">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              disabled={isEmailLoading}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm bg-white text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            />
            <button
              type="submit"
              disabled={isEmailLoading}
              className="w-full flex items-center justify-center px-4 py-3 border border-indigo-500 rounded-lg shadow-sm bg-indigo-600 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isEmailLoading ? (
                <Loader2 className="h-5 w-5 animate-spin mr-3" />
              ) : (
                <Mail className="h-5 w-5 mr-3" />
              )}
              {isEmailLoading ? 'Sending link...' : 'Login with Email'}
            </button>
          </form>

          {emailMessage && (
            <p className="mb-4 text-sm text-green-600">{emailMessage}</p>
          )}
          {emailError && (
            <p className="mb-4 text-sm text-red-600">{emailError}</p>
          )}
          */}

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              By signing in, you agree to our{' '}
              <Link href="/terms" className="text-indigo-600 hover:text-indigo-500">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link href="/privacy" className="text-indigo-600 hover:text-indigo-500">
                Privacy Policy
              </Link>
            </p>
          </div>
        </div>

        {/* Trust Indicators */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500 mb-2">Trusted by developers worldwide</p>
          <div className="flex justify-center space-x-4 opacity-60">
            <div className="text-xs text-gray-400">🔒 Secure</div>
            <div className="text-xs text-gray-400">⚡ Fast</div>
            <div className="text-xs text-gray-400">🎯 Accurate</div>
          </div>
        </div>
      </div>
    </div>
  )
}
