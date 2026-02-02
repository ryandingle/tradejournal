import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const email = 'ryandingle09@gmail.com'
  
  try {
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      console.log(`User with email ${email} not found. Creating user...`)
      // You might want to create the user first or handle this differently
      console.error('User does not exist. Please create the user first.')
      return
    }

    const updatedUser = await prisma.user.update({
      where: { email },
      data: { isAdmin: true },
    })

    console.log(`✅ Successfully made ${email} an admin user!`)
    console.log(`User ID: ${updatedUser.id}`)
  } catch (error) {
    console.error('Error making user admin:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()

