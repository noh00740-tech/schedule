import { createClient } from '@supabase/supabase-js';

// 복사 오류가 없도록 백엔드 마스터 키 구조를 정밀하게 주입합니다.
const supabaseUrl = "https://iqgywinfoqookqpvcsyw.supabase.co";

// [원본 복원] 보내주셨던 마스터 service_role 키 원본을 그대로 매칭합니다.
const supabaseServiceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlxZ3l3aW5mb3Fvb2txcHZjc3l3Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTE2NTczMCwiZXhwIjoyMDk2NzQxNzMwfQ.8BJAur0ChmTTtvJChxJct41y0GaRRDbfx--KZp6es9Y";

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});