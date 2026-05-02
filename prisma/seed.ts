import { PrismaClient, Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Limpando banco...');
  await prisma.phone.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.user.deleteMany();

  console.log('Criando usuários...');

  const senhaHash = await bcrypt.hash('123456', 10);

  const admin = await prisma.user.create({
    data: {
      name: 'Administrador',
      email: 'admin@email.com',
      password: senhaHash,
      role: Role.ADMIN,
    },
  });

  const maria = await prisma.user.create({
    data: {
      name: 'Maria Souza',
      email: 'maria@email.com',
      password: senhaHash,
      role: Role.USER,
    },
  });

  const joao = await prisma.user.create({
    data: {
      name: 'João Lima',
      email: 'joao@email.com',
      password: senhaHash,
      role: Role.USER,
    },
  });

  console.log('Criando contatos...');

  await prisma.contact.create({
    data: {
      name: 'Carlos Pereira',
      email: 'carlos@email.com',
      address: 'Rua das Flores, 100 - São Paulo, SP',
      notes: 'Fornecedor de materiais',
      userId: admin.id,
      phones: {
        create: [
          { number: '11999990001', label: 'celular' },
          { number: '1133330001', label: 'trabalho' },
        ],
      },
    },
  });

  await prisma.contact.create({
    data: {
      name: 'Ana Paula',
      email: 'ana@email.com',
      address: 'Av. Paulista, 1000 - São Paulo, SP',
      userId: admin.id,
      phones: {
        create: [{ number: '11988880002', label: 'celular' }],
      },
    },
  });

  await prisma.contact.create({
    data: {
      name: 'Roberto Silva',
      email: 'roberto@email.com',
      notes: 'Cliente desde 2020',
      userId: admin.id,
      phones: {
        create: [
          { number: '11977770003', label: 'celular' },
          { number: '11966660003', label: 'residencial' },
        ],
      },
    },
  });

  await prisma.contact.create({
    data: {
      name: 'Fernanda Costa',
      email: 'fernanda@email.com',
      address: 'Rua Augusta, 500 - São Paulo, SP',
      userId: maria.id,
      phones: {
        create: [{ number: '11955550004', label: 'celular' }],
      },
    },
  });

  await prisma.contact.create({
    data: {
      name: 'Lucas Mendes',
      email: 'lucas@email.com',
      userId: maria.id,
      phones: {
        create: [
          { number: '11944440005', label: 'celular' },
          { number: '1144440005', label: 'trabalho' },
        ],
      },
    },
  });

  await prisma.contact.create({
    data: {
      name: 'Beatriz Santos',
      email: 'beatriz@email.com',
      address: 'Rua Oscar Freire, 200 - São Paulo, SP',
      notes: 'Parceira de negócios',
      userId: joao.id,
      phones: {
        create: [{ number: '11933330006', label: 'celular' }],
      },
    },
  });

  console.log('✅ Banco populado com sucesso!');
  console.log('');
  console.log('Usuários criados (senha: 123456):');
  console.log('  admin@email.com  → ADMIN (3 contatos)');
  console.log('  maria@email.com  → USER  (2 contatos)');
  console.log('  joao@email.com   → USER  (1 contato)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
