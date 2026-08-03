// middleware.ts
//
// Duas responsabilidades, sem relação uma com a outra:
//
// 1. Captura de indicação de parceiro (?ref=CODIGO): valida o código contra o
//    banco (via RPC pública que só devolve true/false, nunca os dados do
//    parceiro) e, se existir, grava um cookie httpOnly de 30 dias. O pedido
//    lê esse cookie em app/api/checkout/route.ts na hora de criar o pedido.
//
// 2. Proteção do painel administrativo (/admin e /api/admin): HTTP Basic Auth
//    simples com usuário/senha fixos em variável de ambiente — não é um
//    sistema de login, só uma trava pra ninguém além do admin acessar.

import { NextRequest, NextResponse } from "next/server";

const REF_COOKIE = "paizao_ref";
const REF_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

export async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    return checkAdminAuth(req);
  }

  const ref = searchParams.get("ref");
  if (ref && !req.cookies.get(REF_COOKIE)) {
    const valid = await partnerCodeExists(ref);
    if (valid) {
      const res = NextResponse.next();
      res.cookies.set(REF_COOKIE, ref, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        maxAge: REF_COOKIE_MAX_AGE,
        path: "/",
      });
      return res;
    }
  }

  return NextResponse.next();
}

function checkAdminAuth(req: NextRequest): NextResponse {
  const user = process.env.ADMIN_USER;
  const pass = process.env.ADMIN_PASSWORD;

  if (!user || !pass) {
    return new NextResponse("Painel administrativo não configurado", { status: 500 });
  }

  const expected = "Basic " + btoa(`${user}:${pass}`);
  const provided = req.headers.get("authorization");

  if (provided !== expected) {
    return new NextResponse("Autenticação necessária", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Admin"' },
    });
  }

  return NextResponse.next();
}

async function partnerCodeExists(codigo: string): Promise<boolean> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return false;

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/partner_code_exists`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_codigo: codigo }),
    });
    if (!res.ok) return false;
    return (await res.json()) === true;
  } catch {
    return false;
  }
}
