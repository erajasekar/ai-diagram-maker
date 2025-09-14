import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { findOrCreateUser } from '@/prisma/userFunctions'
import { config } from '@/lib/config'
import { createDefaultWorkspace } from '@/prisma/workspaceFunctions'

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
