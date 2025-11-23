import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export async function deleteExpiredSession(sId) {
    try {
        await prisma.sessions.delete({where: {id: sId}});
        return true;
    } catch (err) {
        return false;
    }
}
