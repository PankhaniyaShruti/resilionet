import { createClient }
from '@supabase/supabase-js'

const supabaseUrl =
  'https://apzcazefqsnlwzhoergc.supabase.co'

const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFwemNhemVmcXNubHd6aG9lcmdjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3ODgxNzcsImV4cCI6MjA5NTM2NDE3N30.VLw54nEFydrmW61A6Z2YeW-qKe-kjFuBF2OlA0qZVWU'

export const supabase =
  createClient(
    supabaseUrl,
    supabaseAnonKey
  )