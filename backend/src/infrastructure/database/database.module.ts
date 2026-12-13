import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AUTH_REPOSITORY } from '../../domain/repositories/auth.repository.interface';
import { USERS_REPOSITORY } from '../../domain/repositories/users.repository.interface';
import { RefreshTokenEntity } from './entities/refresh-token.entity';
import { UserEntity } from './entities/user.entity';
import { InitialAuthSchema1700000000000 } from './migrations/1700000000000-InitialAuthSchema';
import { TypeOrmAuthRepository } from './repositories/typeorm-auth.repository';
import { TypeOrmUsersRepository } from './repositories/typeorm-users.repository';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');
        const common = {
          type: 'postgres' as const,
          entities: [UserEntity, RefreshTokenEntity],
          migrations: [InitialAuthSchema1700000000000],
          migrationsRun: configService.get<string>('RUN_MIGRATIONS') === 'true',
          synchronize: false,
          logging: configService.get<string>('NODE_ENV') === 'development',
        };

        if (databaseUrl) {
          return { ...common, url: databaseUrl };
        }

        return {
          ...common,
          host: configService.get<string>('DB_HOST', 'localhost'),
          port: Number(configService.get<string>('DB_PORT', '5432')),
          username: configService.get<string>('DB_USERNAME', 'postgres'),
          password: configService.get<string>('DB_PASSWORD', 'postgres'),
          database: configService.get<string>('DB_NAME', 'auth_db'),
        };
      },
    }),
    TypeOrmModule.forFeature([UserEntity, RefreshTokenEntity]),
  ],
  providers: [
    {
      provide: AUTH_REPOSITORY,
      useClass: TypeOrmAuthRepository,
    },
    {
      provide: USERS_REPOSITORY,
      useClass: TypeOrmUsersRepository,
    },
  ],
  exports: [AUTH_REPOSITORY, USERS_REPOSITORY],
})
export class DatabaseModule {}
