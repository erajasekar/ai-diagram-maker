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

  console.log('RAJA: Auth callback initiated', {
    hasCode: !!code,
    requestUrl: request.url,
    origin,
    next,
    hasCookieHeader: !!request.headers.get('cookie')
  })

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('RAJA: CRITICAL - Supabase auth exchange failed', {
        errorName: error.name,
        errorMessage: error.message,
        errorStatus: error.status,
        code: code?.substring(0, 10) + '...' // Log partial code for debugging
      })
    }

    if (!error && data.user) {
      // Check if user exists in our database, if not create them
      try {
        const { user, isNewUser } = await findOrCreateUser(data.user)
        
        console.log('RAJA: Auth callback user processing', {
          userId: user.id,
          email: user.email,
          isNewUser,
          requestUrl: request.url
        })

        // If this is a new user, create a default workspace
        if (isNewUser) {
          try {
            await createDefaultWorkspace(user.id)
            console.log('RAJA: Default workspace created for new user', { userId: user.id })
          } catch (workspaceError) {
            console.error('RAJA: CRITICAL - Error creating default workspace for new user', {
              userId: user.id,
              email: user.email,
              errorName: workspaceError instanceof Error ? workspaceError.name : 'Unknown',
              errorMessage: workspaceError instanceof Error ? workspaceError.message : String(workspaceError),
              errorStack: workspaceError instanceof Error ? workspaceError.stack : undefined
            })
            // Continue with redirect even if workspace creation fails
          }

          // Store tracking data for new users
          try {
            console.log('RAJA: Attempting to retrieve tracking cookie for new user', { 
              userId: user.id,
              email: user.email
            })
            
            const trackingData = getTrackingCookie(request)
            
            if (trackingData) {
              console.log('RAJA: Tracking cookie found, calling addTrackingData', {
                userId: user.id,
                email: user.email
              })
              await addTrackingData(user.id, trackingData)
            } else {
              console.error('RAJA: WARNING - No tracking data available for new user', {
                userId: user.id,
                email: user.email,
                requestUrl: request.url,
                hasCookies: !!request.headers.get('cookie'),
                cookieHeader: request.headers.get('cookie')?.substring(0, 200) // Log first 200 chars
              })
            }
          } catch (trackingError) {
            console.error('RAJA: CRITICAL - Error storing tracking data for new user', {
              userId: user.id,
              email: user.email,
              errorName: trackingError instanceof Error ? trackingError.name : 'Unknown',
              errorMessage: trackingError instanceof Error ? trackingError.message : String(trackingError),
              errorStack: trackingError instanceof Error ? trackingError.stack : undefined
            })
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
            console.log('RAJA: Loops contact created for new user', { userId: user.id, email: user.email })
          } catch (loopsError) {
            console.error('RAJA: CRITICAL - Error sending new user event to Loops', {
              userId: user.id,
              email: user.email,
              errorName: loopsError instanceof Error ? loopsError.name : 'Unknown',
              errorMessage: loopsError instanceof Error ? loopsError.message : String(loopsError),
              errorStack: loopsError instanceof Error ? loopsError.stack : undefined
            })
            // Continue with redirect even if Loops integration fails
          }
        } else {
          console.log('RAJA: Existing user login, skipping new user setup', {
            userId: user.id,
            email: user.email
          })
        }
      } catch (dbError) {
        console.error('RAJA: CRITICAL - Database error during user creation/update', {
          supabaseUserId: data.user?.id,
          supabaseEmail: data.user?.email,
          errorName: dbError instanceof Error ? dbError.name : 'Unknown',
          errorMessage: dbError instanceof Error ? dbError.message : String(dbError),
          errorStack: dbError instanceof Error ? dbError.stack : undefined
        })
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
