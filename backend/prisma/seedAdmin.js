require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const { hashPassword, isStrongPassword } = require('../src/utils/password');

const prisma = new PrismaClient();

async function seedAdmin() {
  const rawEmail = process.env.ADMIN_EMAIL;
  const rawPassword = process.env.ADMIN_PASSWORD;

  if (!rawEmail || !rawPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.');
  }

  const emailResult = z.string().trim().toLowerCase().email().safeParse(rawEmail);
  if (!emailResult.success) {
    throw new Error('ADMIN_EMAIL is not a valid email address.');
  }

  if (!isStrongPassword(rawPassword)) {
    throw new Error(
      'ADMIN_PASSWORD must be 8-128 characters and include uppercase, lowercase, number, and special character.'
    );
  }

  const email = emailResult.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin account already exists for ${email}. Skipping creation.`);
    return;
  }

  const passwordHash = await hashPassword(rawPassword);

  const admin = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });

  console.log('Initial admin account created:', admin);
}

seedAdmin()
  .catch((err) => {
    console.error('Admin seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
