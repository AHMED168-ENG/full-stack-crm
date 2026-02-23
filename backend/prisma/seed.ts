import {
  PrismaClient,
  Role,
  LeadStatus,
  MessageDirection,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const saltRounds = 10;

  // Create Tenant A
  const tenantA = await prisma.tenant.upsert({
    where: { id: 'tenant-alpha-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: 'tenant-alpha-0000-0000-0000-000000000001',
      name: 'Alpha Medical Clinic',
    },
  });

  // Create Tenant B
  const tenantB = await prisma.tenant.upsert({
    where: { id: 'tenant-beta-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: 'tenant-beta-0000-0000-0000-000000000002',
      name: 'Beta Health Center',
    },
  });

  // Tenant A users
  const adminAHash = await bcrypt.hash('Admin123!', saltRounds);
  const agent1AHash = await bcrypt.hash('Agent123!', saltRounds);
  const agent2AHash = await bcrypt.hash('Agent123!', saltRounds);

  const adminA = await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: tenantA.id, email: 'admin@alpha.com' },
    },
    update: {},
    create: {
      id: 'user-admin-alpha-000000000001',
      tenantId: tenantA.id,
      email: 'admin@alpha.com',
      passwordHash: adminAHash,
      role: Role.ADMIN,
    },
  });

  const agent1A = await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: tenantA.id, email: 'agent1@alpha.com' },
    },
    update: {},
    create: {
      id: 'user-agent1-alpha-00000000001',
      tenantId: tenantA.id,
      email: 'agent1@alpha.com',
      passwordHash: agent1AHash,
      role: Role.AGENT,
    },
  });

  const agent2A = await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: tenantA.id, email: 'agent2@alpha.com' },
    },
    update: {},
    create: {
      id: 'user-agent2-alpha-00000000001',
      tenantId: tenantA.id,
      email: 'agent2@alpha.com',
      passwordHash: agent2AHash,
      role: Role.AGENT,
    },
  });

  // Tenant B users
  const adminBHash = await bcrypt.hash('Admin123!', saltRounds);
  const agent1BHash = await bcrypt.hash('Agent123!', saltRounds);
  const agent2BHash = await bcrypt.hash('Agent123!', saltRounds);

  await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: tenantB.id, email: 'admin@beta.com' },
    },
    update: {},
    create: {
      id: 'user-admin-beta-0000000000001',
      tenantId: tenantB.id,
      email: 'admin@beta.com',
      passwordHash: adminBHash,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: tenantB.id, email: 'agent1@beta.com' },
    },
    update: {},
    create: {
      id: 'user-agent1-beta-0000000000001',
      tenantId: tenantB.id,
      email: 'agent1@beta.com',
      passwordHash: agent1BHash,
      role: Role.AGENT,
    },
  });

  await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: tenantB.id, email: 'agent2@beta.com' },
    },
    update: {},
    create: {
      id: 'user-agent2-beta-0000000000001',
      tenantId: tenantB.id,
      email: 'agent2@beta.com',
      passwordHash: agent2BHash,
      role: Role.AGENT,
    },
  });

  // Seed some leads for Tenant A
  const lead1 = await prisma.lead.upsert({
    where: { tenantId_phone: { tenantId: tenantA.id, phone: '+966500000001' } },
    update: {},
    create: {
      tenantId: tenantA.id,
      phone: '+966500000001',
      name: 'محمد أحمد',
      status: LeadStatus.IN_PROGRESS,
      assignedToUserId: agent1A.id,
    },
  });

  const lead2 = await prisma.lead.upsert({
    where: { tenantId_phone: { tenantId: tenantA.id, phone: '+966500000002' } },
    update: {},
    create: {
      tenantId: tenantA.id,
      phone: '+966500000002',
      name: 'فاطمة علي',
      status: LeadStatus.NEW,
      assignedToUserId: agent2A.id,
    },
  });

  // Seed some messages for lead1
  const existingMsg = await prisma.message.findFirst({
    where: { leadId: lead1.id, direction: MessageDirection.INBOUND },
  });
  if (!existingMsg) {
    await prisma.message.create({
      data: {
        tenantId: tenantA.id,
        leadId: lead1.id,
        direction: MessageDirection.INBOUND,
        text: 'مرحبا، أحتاج مساعدة',
      },
    });
    await prisma.message.create({
      data: {
        tenantId: tenantA.id,
        leadId: lead1.id,
        direction: MessageDirection.OUTBOUND,
        text: 'أهلاً وسهلاً، كيف يمكنني مساعدتك؟',
      },
    });
    await prisma.message.create({
      data: {
        tenantId: tenantA.id,
        leadId: lead1.id,
        direction: MessageDirection.INBOUND,
        text: 'أريد حجز موعد',
      },
    });
  }

  const existingMsg2 = await prisma.message.findFirst({
    where: { leadId: lead2.id },
  });
  if (!existingMsg2) {
    await prisma.message.create({
      data: {
        tenantId: tenantA.id,
        leadId: lead2.id,
        direction: MessageDirection.INBOUND,
        text: 'السلام عليكم',
      },
    });
  }

  console.log('✅ Seed completed!');
  console.log('\n📋 Tenant A - Alpha Medical Clinic');
  console.log(`   Tenant ID: ${tenantA.id}`);
  console.log('   Admin:  admin@alpha.com  / Admin123!');
  console.log('   Agent1: agent1@alpha.com / Agent123!');
  console.log('   Agent2: agent2@alpha.com / Agent123!');
  console.log('\n📋 Tenant B - Beta Health Center');
  console.log(`   Tenant ID: ${tenantB.id}`);
  console.log('   Admin:  admin@beta.com  / Admin123!');
  console.log('   Agent1: agent1@beta.com / Agent123!');
  console.log('   Agent2: agent2@beta.com / Agent123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
