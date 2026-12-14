import * as bcrypt from 'bcryptjs';
import { AppDataSource } from './data-source';
import { UserEntity } from './entities/user.entity';
import { UserRole } from '../../domain/types/auth.types';

async function seed() {
  await AppDataSource.initialize();
  await AppDataSource.runMigrations();

  const userRepo = AppDataSource.getRepository(UserEntity);

  const demoAccounts = [
    {
      name: 'Admin User',
      email: 'admin@example.com',
      password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!',
      role: UserRole.ADMIN,
    },
    {
      name: 'Standard User',
      email: 'user@example.com',
      password: process.env.SEED_USER_PASSWORD ?? 'User123!',
      role: UserRole.USER,
    },
  ];

  for (const account of demoAccounts) {
    const existing = await userRepo.findOne({ where: { email: account.email } });
    if (!existing) {
      const passwordHash = await bcrypt.hash(account.password, 12);
      const user = userRepo.create({
        name: account.name,
        email: account.email,
        passwordHash,
        role: account.role,
        emailVerifiedAt: new Date(),
      });
      await userRepo.save(user);
      console.log(`Seeded ${account.role} account: ${account.email}`);
    } else {
      if (!existing.emailVerifiedAt) {
        existing.emailVerifiedAt = new Date();
        await userRepo.save(existing);
        console.log(`Verified existing seeded account: ${account.email}`);
      } else {
        console.log(`Account already exists: ${account.email}`);
      }
    }
  }

  await AppDataSource.destroy();
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
  process.exit(1);
});
