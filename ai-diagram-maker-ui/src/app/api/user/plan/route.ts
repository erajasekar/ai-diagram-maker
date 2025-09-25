import { NextResponse } from 'next/server'
import { getUserPlanDetails } from '@/prisma/subscriptionFunctions'
import { getUser } from '@/lib/server/session-utils'

export async function GET() {
  try {
    const { id: userId, email } = await getUser()
    const { planName, cancelUrl } = await getUserPlanDetails(userId)

    return NextResponse.json({ 
      planName,
      cancelUrl,
      email 
    })
  } catch (error) {
    console.error('Error fetching user plan and email:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
