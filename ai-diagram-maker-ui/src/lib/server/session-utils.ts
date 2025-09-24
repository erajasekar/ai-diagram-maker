import { createClient } from "../supabase/server";

export async function getUserId(): Promise<string> {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      console.log('Unauthorized: No user found');
      throw new Error('Unauthorized');
    }
  
    return user.id;
  }

export async function getUser(): Promise<{ id: string; email?: string }> {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      console.log('Unauthorized: No user found');
      throw new Error('Unauthorized');
    }
  
    return { id: user.id, email: user.email };
  }