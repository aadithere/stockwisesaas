import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create default admin user
  const adminEmail = 'admin@smartstock.com';
  const defaultPassword = 'Admin@123456';  // Strong default password

  // Check if admin already exists
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail }
  });

  if (existingAdmin) {
    console.log('✅ Admin user already exists');
    return;
  }

  // Hash the default password
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  // Create admin user with OWNER role
  const adminUser = await prisma.user.create({
    data: {
      email: adminEmail,
      passwordHash: passwordHash,
      role: 'OWNER',
      status: 'ACTIVE',
      permissions: JSON.stringify({
        items: true,
        stock: true,
        vendors: true,
        users: true,
        reports: true,
        backups: true,
        warehouses: true,
        settings: true
      })
    }
  });

  console.log('✅ Created admin user:');
  console.log(`   Email: ${adminEmail}`);
  console.log(`   Password: ${defaultPassword}`);
  console.log('');
  console.log('⚠️  IMPORTANT: Change this password on first login!');
  console.log('   After changing password, the default credentials will no longer work.');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
