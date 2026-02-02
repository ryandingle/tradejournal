import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Protect admin routes
  if (pathname.startsWith('/admin')) {
    const token = await getToken({ 
      req: request,
      secret: process.env.NEXTAUTH_SECRET 
    })

    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    // Check if user is admin
    try {
      const response = await fetch(`${request.nextUrl.origin}/api/admin/check`, {
        headers: {
          cookie: request.headers.get('cookie') || '',
        },
      })

      if (response.ok) {
        const data = await response.json()
        if (!data.isAdmin) {
          return NextResponse.redirect(new URL('/dashboard', request.url))
        }
      } else {
        return NextResponse.redirect(new URL('/dashboard', request.url))
      }
    } catch (error) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
