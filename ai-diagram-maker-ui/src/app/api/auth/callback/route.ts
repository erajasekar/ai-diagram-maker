import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client/edge'
import { withAccelerate } from '@prisma/extension-accelerate'

const prisma = new PrismaClient().$extends(withAccelerate())

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // if "next" is in param, use it as the redirect URL
  const next = searchParams.get('next') ?? '/chat'

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error && data.user) {
      // Check if user exists in our database, if not create them
      try {
        const existingUser = await prisma.users.findUnique({
          where: { id: data.user.id }
        })

        if (!existingUser) {
          // Create new user in our database
          await prisma.users.create({
            data: {
              id: data.user.id,
              email: data.user.email!,
              fullName: data.user.user_metadata?.full_name || data.user.user_metadata?.name,
              image: data.user.user_metadata?.avatar_url || data.user.user_metadata?.picture,
              emailVerified: data.user.email_confirmed_at ? new Date(data.user.email_confirmed_at) : null,
            }
          })
        } else {
          // Update last sign in time
          await prisma.users.update({
            where: { id: data.user.id },
            data: {
              // Update profile info in case it changed
              fullName: data.user.user_metadata?.full_name || data.user.user_metadata?.name || existingUser.fullName,
              image: data.user.user_metadata?.avatar_url || data.user.user_metadata?.picture || existingUser.image,
            }
          })
        }
      } catch (dbError) {
        console.error('Database error during user creation/update:', dbError)
        // Continue with redirect even if DB operation fails
      }
    }

    if (!error) {
      const forwardedHost = request.headers.get('x-forwarded-host') // original origin before load balancer
      const isLocalEnv = process.env.NODE_ENV === 'development'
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
