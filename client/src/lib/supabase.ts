import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase credentials in environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Type definitions for VPN Keys table
export interface VPNKey {
  id: string;
  access_key: string;
  role: 'Member' | 'Owner';
  duration_days: number;
  is_active: boolean;
  created_at: string;
  expiry_date?: string;
  email?: string;
  name?: string;
}
