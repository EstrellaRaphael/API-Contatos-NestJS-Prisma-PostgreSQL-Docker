import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService) {}

  private includePhones = { phones: true };

  async create(dto: CreateContactDto, userId: number) {
    const hasPhone = dto.phones && dto.phones.length > 0;
    if (!dto.email && !hasPhone) {
      throw new BadRequestException('Informe ao menos um email ou telefone');
    }

    return this.prisma.contact.create({
      data: {
        name: dto.name,
        email: dto.email,
        address: dto.address,
        notes: dto.notes,
        userId,
        phones: dto.phones ? { create: dto.phones } : undefined,
      },
      include: this.includePhones,
    });
  }

  async findAll(userId: number, role: Role) {
    // Admin vê todos os contatos; usuário comum vê apenas os seus
    const where = role === Role.ADMIN ? {} : { userId };
    return this.prisma.contact.findMany({ where, include: this.includePhones });
  }

  async findOne(id: number, userId: number, role: Role) {
    const contact = await this.prisma.contact.findUnique({
      where: { id },
      include: this.includePhones,
    });

    if (!contact) throw new NotFoundException(`Contato #${id} não encontrado`);
    if (role !== Role.ADMIN && contact.userId !== userId) {
      throw new ForbiddenException('Acesso negado');
    }

    return contact;
  }

  async update(id: number, dto: UpdateContactDto, userId: number, role: Role) {
    const contact = await this.findOne(id, userId, role);

    const hasPhone = dto.phones && dto.phones.length > 0;
    const emailAfterUpdate = dto.email ?? contact.email;
    if (!emailAfterUpdate && !hasPhone) {
      throw new BadRequestException('Informe ao menos um email ou telefone');
    }

    return this.prisma.contact.update({
      where: { id },
      data: {
        name: dto.name,
        email: dto.email,
        address: dto.address,
        notes: dto.notes,
        phones: dto.phones
          ? { deleteMany: {}, create: dto.phones }
          : undefined,
      },
      include: this.includePhones,
    });
  }

  async remove(id: number, userId: number, role: Role) {
    await this.findOne(id, userId, role);
    await this.prisma.contact.delete({ where: { id } });
    return { message: 'Contato removido com sucesso' };
  }
}
