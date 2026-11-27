import { NextRequest, NextResponse } from 'next/server'

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || ''

/**
 * POST /api/inquiry — forwards a trip inquiry to Strapi (`POST /api/inquiries`,
 * public). Strapi validates it, estimates the price, saves it and emails the team.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const res = await fetch(`${STRAPI_URL}/api/inquiries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Pass the visitor's IP on for Strapi's per-visitor rate limit.
        'X-Forwarded-For': req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '',
      },
      body: JSON.stringify(body),
    })

    const data = await res.json().catch(() => null)
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.message || 'Could not send your inquiry. Please try again.' },
        { status: res.status }
      )
    }
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Could not send your inquiry. Please try again.' }, { status: 500 })
  }
}
