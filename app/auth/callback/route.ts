import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { ensureUserSeedRecords, extractUserMetadataProfile } from '@/lib/supabase/auth';

function resolveCallbackOrigin(request: NextRequest): string {
  const { origin } = request.nextUrl;
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const hostHeader = request.headers.get('host')?.split(',')[0]?.trim();
  const resolvedHost = forwardedHost || hostHeader;
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();

  if (process.env.NODE_ENV === 'development') {
    return origin;
  }

  if (resolvedHost && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(resolvedHost)) {
    const isLocalHost =
      resolvedHost.startsWith('localhost') || resolvedHost.startsWith('127.0.0.1');
    const proto = forwardedProto === 'http' || isLocalHost ? 'http' : 'https';
    return `${proto}://${resolvedHost}`;
  }

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  }

  return origin;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const oauthError = searchParams.get('error');
  const oauthErrorDesc = searchParams.get('error_description');
  const nextRaw = searchParams.get('next') ?? '/dashboard';
  const next = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/dashboard';
  const baseOrigin = resolveCallbackOrigin(request);

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${baseOrigin}/login?error=supabase_not_configured`);
  }

  if (oauthError) {
    const reason = encodeURIComponent(oauthErrorDesc || oauthError);
    return NextResponse.redirect(`${baseOrigin}/login?error=${reason}`);
  }

  if (!code) {
    return NextResponse.redirect(`${baseOrigin}/login?error=missing_auth_code`);
  }

  const response = NextResponse.redirect(`${baseOrigin}${next}`);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    const reason = encodeURIComponent(error?.message || 'auth_callback_failed');
    return NextResponse.redirect(`${baseOrigin}/login?error=${reason}`);
  }

  const { fullName, avatarUrl } = extractUserMetadataProfile(data.user);
  await ensureUserSeedRecords(
    data.user.id,
    data.user.email ?? '',
    fullName,
    avatarUrl,
    supabase
  );

  return response;
}
