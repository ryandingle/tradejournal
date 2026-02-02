import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, name } = body

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user with trial subscription
    const trialEndDate = new Date()
    trialEndDate.setDate(trialEndDate.getDate() + 21) // 3 weeks free trial

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name || null,
        balance: 0,
        subscription: {
          create: {
            status: 'TRIAL',
            plan: 'monthly',
            price: 10.0,
            currency: 'USD',
            trialStartDate: new Date(),
            trialEndDate: trialEndDate,
          },
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
        balance: true,
      },
    })

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    )
  }
}

