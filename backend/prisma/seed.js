const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: 'admin@vault.local' },
  });

  if (existingAdmin) {
    console.log('Admin user already exists. Skipping seed.');
    return;
  }

  const hashedPassword = await bcrypt.hash('admin123', 12);

  const admin = await prisma.user.create({
    data: {
      name: 'Admin',
      email: 'admin@vault.local',
      password: hashedPassword,
      role: 'admin',
      is_active: true,
    },
  });

  console.log(`Admin user created: ${admin.email}`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e.message);
    // Don't crash — backend should still start
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
