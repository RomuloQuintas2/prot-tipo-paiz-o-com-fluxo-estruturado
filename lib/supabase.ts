// lib/supabase.ts
//
// Dois clients diferentes, para dois contextos diferentes:
//
// 1. `supabase`       -> usa a anon key. Seguro para rodar no browser (client components).
//                        Respeita Row Level Security (RLS).
// 2. `supabaseAdmin`  -> usa a service_role key. NUNCA importar isso em um client component
//                        ou em qualquer código que rode no browser — só em Server Actions,
//                        Route Handlers (app/api/**) ou outro código server-only.
//                        Ignora RLS: tem acesso total ao banco.

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltam variáveis de ambiente do Supabase (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY). ' +
      'Confira se foram configuradas na Vercel e se o projeto foi re-deployado.'
  )
}

// Client seguro para uso no browser (formulários, upload de fotos, etc.)
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Client privilegiado, só para uso em código server-side (webhook, route handlers).
// Lançamos erro só na hora do uso (não no import) para não quebrar o build caso
// esse arquivo seja acidentalmente importado em algum lugar client-side que não
// chegue a chamar supabaseAdmin.
export function getSupabaseAdmin() {
  if (!supabaseServiceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY não está definida. Esse client só pode ser usado ' +
        'em código server-side (Route Handlers, Server Actions).'
    )
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      // Client admin não precisa persistir sessão nem renovar token automaticamente
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
