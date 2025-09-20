import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const supabase = createMiddlewareClient({ req, res })

  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Protect dashboard routes
  if (req.nextUrl.pathname.startsWith('/dashboard')) {
    if (!session) {
      return NextResponse.redirect(new URL('/auth/signin', req.url))
    }
    
    // Ensure user has a profile (for users who signed up before profile creation was fixed)
    try {
      const profileResponse = await fetch(`${req.nextUrl.origin}/api/users/ensure-profile`, {
        method: 'POST',
        headers: {
          'Cookie': req.headers.get('cookie') || '',
        },
      })
      
      if (!profileResponse.ok) {
        console.error('Failed to ensure profile exists')
      }
    } catch (error) {
      console.error('Error ensuring profile:', error)
    }
  }

  // Redirect authenticated users away from auth pages
  if (req.nextUrl.pathname.startsWith('/auth') && session) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  return res
}

export const config = {
  matcher: ['/dashboard/:path*', '/auth/:path*']
}
