const prisma = require('../../config/database');
const { AppError } = require('../../utils/errors');
const { generateSecureToken, hashValue } = require('../../utils/otp');
const { sendAnalystActivationEmail } = require('../../services/email.service');

const ACTIVATION_TOKEN_EXPIRY_HOURS = 24;

async function createAnalyst({ name, email, branchName, adminId }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const activationToken = generateSecureToken(32);
  const tokenHash = hashValue(activationToken);
  const expiresAt = new Date(Date.now() + ACTIVATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

  const analyst = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        name,
        email,
        branchName,
        role: 'ANALYST',
        status: 'PENDING',
        createdById: adminId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        branchName: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    await tx.actionToken.create({
      data: {
        userId: created.id,
        purpose: 'ANALYST_ACTIVATION',
        tokenHash,
        expiresAt,
      },
    });

    return created;
  });

  try {
    await sendAnalystActivationEmail({
      email: analyst.email,
      name: analyst.name,
      branchName: analyst.branchName,
      activationToken,
    });
  } catch (err) {
    await prisma.user.delete({ where: { id: analyst.id } }).catch(() => {});
    throw err;
  }

  return analyst;
}

async function listAnalysts({ page, limit }) {
  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const skip = (pageNum - 1) * limitNum;

  const [analysts, total] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'ANALYST' },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
      select: {
        id: true,
        name: true,
        email: true,
        branchName: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where: { role: 'ANALYST' } }),
  ]);

  return {
    analysts,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
}

module.exports = {
  createAnalyst,
  listAnalysts,
};
