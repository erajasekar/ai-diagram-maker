import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { findOrCreateUser, findUserById } from '@/prisma/userFunctions'
import { config } from '@/lib/config'
import { createDefaultWorkspace } from '@/prisma/workspaceFunctions'
import { createLoopsContact } from '@/lib/loops'
import { getTrackingCookie } from '@/lib/tracking'
import { addTrackingData } from '@/prisma/userTrackingFunctions'
import type { EmailOtpType, User } from '@supabase/supabase-js'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const otpType = searchParams.get('type')
  // if "next" is in param, use it as the redirect URL
  const next = searchParams.get('next') ?? '/diagram/new'

  if (code || (tokenHash && otpType)) {
    const supabase = await createClient()
    let authError: string | null = null
    let authenticatedUser: User | null = null

    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)
      authError = error?.message ?? null
      authenticatedUser = data.user ?? null
    } else if (tokenHash && otpType) {
      const { data, error } = await supabase.auth.verifyOtp({
        type: otpType as EmailOtpType,
        token_hash: tokenHash,
      })
      authError = error?.message ?? null
      authenticatedUser = data.user ?? null
    }

    if (!authError && authenticatedUser && config.sunset.enabled) {
      // Sunset mode: only existing accounts may sign in. Backup to the Supabase
      // "Allow new users to sign up" setting. Prisma user id === Supabase auth id.
      let existingUser = null
      try {
        existingUser = await findUserById(authenticatedUser.id)
      } catch (lookupError) {
        console.error('Sunset mode: error looking up user during auth callback:', lookupError)
      }
      if (!existingUser) {
        await supabase.auth.signOut()
        return NextResponse.redirect(`${origin}/login?closed=1`)
      }
    }

    if (!authError && authenticatedUser) {
      // Check if user exists in our database, if not create them
      try {
        const { user, isNewUser } = await findOrCreateUser(authenticatedUser)

        // If this is a new user, create a default workspace
        if (isNewUser) {
          try {
            await createDefaultWorkspace(user.id)
          } catch (workspaceError) {
            console.error('Error creating default workspace for new user:', workspaceError)
            // Continue with redirect even if workspace creation fails
          }

          // Store tracking data for new users
          try {
            const trackingData = getTrackingCookie(request)
            if (trackingData) {
              await addTrackingData(user.id, trackingData)
            }
          } catch (trackingError) {
            console.error('Error storing tracking data for new user:', trackingError)
            // Continue with redirect even if tracking fails
          }

          // Send new user signup event to Loops
          try {
            const firstName = authenticatedUser.user_metadata?.first_name || authenticatedUser.user_metadata?.full_name?.split(' ')[0] || 'User'
            const lastName = authenticatedUser.user_metadata?.last_name || authenticatedUser.user_metadata?.full_name?.split(' ').slice(1).join(' ') || ''

            await createLoopsContact({
              email: user.email,
              firstName,
              lastName,
              userId: user.id,
            })
          } catch (loopsError) {
            console.error('Error sending new user event to Loops:', loopsError)
            // Continue with redirect even if Loops integration fails
          }
        }
      } catch (dbError) {
        console.error('Database error during user creation/update:', dbError)
        // Continue with redirect even if DB operation fails
      }
    }

    if (!authError) {
      const forwardedHost = request.headers.get('x-forwarded-host') // original origin before load balancer
      const isLocalEnv = config.env.isDevelopment
      if (isLocalEnv) {
        // we can be sure that there is no load balancer in between, so no need to watch for X-Forwarded-Host
        return NextResponse.redirect(`${origin}${next}`)
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}`)
      } else {
        return NextResponse.redirect(`${origin}${next}`)
      }
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
