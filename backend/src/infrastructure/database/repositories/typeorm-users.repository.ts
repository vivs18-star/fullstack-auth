import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IUsersRepository } from '../../../domain/repositories/users.repository.interface';
import { UserRecord } from '../../../domain/types/auth.types';
import { UserEntity } from '../entities/user.entity';

@Injectable()
export class TypeOrmUsersRepository implements IUsersRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  async findById(id: string): Promise<UserRecord | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findAll(): Promise<UserRecord[]> {
    return this.usersRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async updateIsActive(
    id: string,
    isActive: boolean,
  ): Promise<UserRecord | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }
    await this.usersRepository.update({ id }, { isActive });
    return this.findById(id);
  }

  async softDeleteById(id: string): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing) {
      return false;
    }
    await this.usersRepository.update({ id }, { isActive: false });
    await this.usersRepository.softDelete({ id });
    return true;
  }
}
