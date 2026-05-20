import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  await prisma.user.upsert({
    where: { email: 'admin@simulateur-fiscal.fr' },
    update: {},
    create: {
      email: 'admin@simulateur-fiscal.fr',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'Système',
      role: 'ADMIN',
    },
  });

  // Create test user
  const userPassword = await bcrypt.hash('user123', 12);
  await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      password: userPassword,
      firstName: 'Jean',
      lastName: 'Dupont',
      role: 'USER',
    },
  });

  // Presets
  const presets = [
    {
      name: 'Développeur freelance 80k€',
      description: 'Développeur web indépendant, célibataire sans enfant',
      isPublic: true,
      inputs: {
        annualRevenue: 80000,
        activityType: 'SERVICE_BNC',
        maritalStatus: 'SINGLE',
        children: 0,
        otherHouseholdIncome: 0,
        realExpenses: 5000,
        madelivCotisations: 0,
        desiredDividends: 20000,
        portageManagementFee: 10,
        useLibératoire: false,
        taxYear: 2024,
      },
    },
    {
      name: 'Consultant senior 120k€',
      description: 'Consultant en management, marié avec 2 enfants',
      isPublic: true,
      inputs: {
        annualRevenue: 120000,
        activityType: 'SERVICE_BIC',
        maritalStatus: 'MARRIED',
        children: 2,
        otherHouseholdIncome: 40000,
        realExpenses: 8000,
        madelivCotisations: 5000,
        desiredDividends: 30000,
        portageManagementFee: 10,
        useLibératoire: false,
        taxYear: 2024,
      },
    },
    {
      name: 'Artisan 50k€',
      description: 'Artisan du bâtiment, marié avec 1 enfant',
      isPublic: true,
      inputs: {
        annualRevenue: 50000,
        activityType: 'ACHAT_REVENTE',
        maritalStatus: 'MARRIED',
        children: 1,
        otherHouseholdIncome: 25000,
        realExpenses: 15000,
        madelivCotisations: 2000,
        desiredDividends: 0,
        portageManagementFee: 10,
        useLibératoire: false,
        taxYear: 2024,
      },
    },
    {
      name: 'Graphiste débutant 35k€',
      description: 'Graphiste freelance débutant, célibataire sans enfant',
      isPublic: true,
      inputs: {
        annualRevenue: 35000,
        activityType: 'SERVICE_BNC',
        maritalStatus: 'SINGLE',
        children: 0,
        otherHouseholdIncome: 0,
        realExpenses: 3000,
        madelivCotisations: 0,
        desiredDividends: 0,
        portageManagementFee: 10,
        useLibératoire: true,
        taxYear: 2024,
      },
    },
    {
      name: 'Commercial portage 90k€',
      description: 'Commercial en portage salarial, pacsé avec 1 enfant',
      isPublic: true,
      inputs: {
        annualRevenue: 90000,
        activityType: 'SERVICE_BIC',
        maritalStatus: 'PACS',
        children: 1,
        otherHouseholdIncome: 35000,
        realExpenses: 4000,
        madelivCotisations: 0,
        desiredDividends: 0,
        portageManagementFee: 10,
        useLibératoire: false,
        taxYear: 2024,
      },
    },
  ];

  for (const preset of presets) {
    const existing = await prisma.preset.findFirst({ where: { name: preset.name } });
    if (existing) {
      await prisma.preset.update({ where: { id: existing.id }, data: preset });
    } else {
      await prisma.preset.create({ data: preset });
    }
  }

  console.log('Seed completed successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
