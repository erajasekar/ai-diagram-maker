import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { findOrCreateUser } from '@/prisma/userFunctions'
import { config } from '@/lib/config'
import { createDefaultWorkspace } from '@/prisma/workspaceFunctions'
import { createLoopsContact } from '@/lib/loops'
import { getTrackingCookie } from '@/lib/tracking'
import { addTrackingData } from '@/prisma/userTrackingFunctions'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // if "next" is in param, use it as the redirect URL
  const next = searchParams.get('next') ?? '/diagram/new'

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      // Check if user exists in our database, if not create them
      try {
        const { user, isNewUser } = await findOrCreateUser(data.user)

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
            const firstName = data.user.user_metadata?.first_name || data.user.user_metadata?.full_name?.split(' ')[0] || 'User'
            const lastName = data.user.user_metadata?.last_name || data.user.user_metadata?.full_name?.split(' ').slice(1).join(' ') || ''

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

    if (!error) {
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
