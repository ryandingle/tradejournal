import { prisma } from './db'

export async function isAdmin(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true },
  })
  return user?.isAdmin || false
}

export async function makeUserAdmin(email: string): Promise<void> {
  await prisma.user.update({
    where: { email },
    data: { isAdmin: true },
  })
}

