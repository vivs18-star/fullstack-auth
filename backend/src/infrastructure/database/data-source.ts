import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { EmailVerificationTokenEntity } from './entities/email-verification-token.entity';
import { PasswordResetTokenEntity } from './entities/password-reset-token.entity';
import { RefreshTokenEntity } from './entities/refresh-token.entity';
import { UserEntity } from './entities/user.entity';
import { InitialAuthSchema1700000000000 } from './migrations/1700000000000-InitialAuthSchema';
import { AddVerificationAndPasswordReset1700000001000 } from './migrations/1700000001000-AddVerificationAndPasswordReset';
import { AddUserStatusAndSoftDelete1700000002000 } from './migrations/1700000002000-AddUserStatusAndSoftDelete';

export function buildDataSourceOptions(): DataSourceOptions {
  const databaseUrl = process.env.DATABASE_URL;

  const baseOptions: Partial<DataSourceOptions> = {
    type: 'postgres',
    entities: [
      UserEntity,
      RefreshTokenEntity,
      EmailVerificationTokenEntity,
      PasswordResetTokenEntity,
    ],
    migrations: [
      InitialAuthSchema1700000000000,
      AddVerificationAndPasswordReset1700000001000,
      AddUserStatusAndSoftDelete1700000002000,
    ],
    synchronize: false,
    logging: process.env.NODE_ENV === 'development',
  };

  if (databaseUrl) {
    return {
      ...baseOptions,
      type: 'postgres',
      url: databaseUrl,
    };
  }

  return {
    ...baseOptions,
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'auth_db',
  };
}

export const AppDataSource = new DataSource(buildDataSourceOptions());
