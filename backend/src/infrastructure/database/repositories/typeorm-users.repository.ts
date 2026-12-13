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
}
