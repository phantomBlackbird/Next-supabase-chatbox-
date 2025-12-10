import { createClient } from '@supabase/supabase-js'

// HARDCODED CREDENTIALS (For learning purposes)
const supabaseUrl = 'https://zxkxiatyxdzcgwprmamf.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp4a3hpYXR5eGR6Y2d3cHJtYW1mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyNzcxMTIsImV4cCI6MjA4MDg1MzExMn0.5KmmDIq19VMEfjYg6xavDBjawmsa_uSvtiiiLTjJ-VQ'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
