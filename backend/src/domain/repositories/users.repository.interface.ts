import { UserRecord } from '../types/auth.types';

export const USERS_REPOSITORY = Symbol('USERS_REPOSITORY');

export interface IUsersRepository {
  findById(id: string): Promise<UserRecord | null>;
  findAll(): Promise<UserRecord[]>;
}
