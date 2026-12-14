import { UserRecord } from '../types/auth.types';

export const USERS_REPOSITORY = Symbol('USERS_REPOSITORY');

export interface IUsersRepository {
  findById(id: string): Promise<UserRecord | null>;
  findAll(): Promise<UserRecord[]>;
  updateIsActive(id: string, isActive: boolean): Promise<UserRecord | null>;
  softDeleteById(id: string): Promise<boolean>;
}
