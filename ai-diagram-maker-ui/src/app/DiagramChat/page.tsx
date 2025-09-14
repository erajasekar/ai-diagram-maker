import { redirect } from 'next/navigation'

export default async function DiagramChat() {
  // Redirect to new diagram route for backward compatibility
  redirect('/diagram/new')
}
