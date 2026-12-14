import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserStatusAndSoftDelete1700000002000
  implements MigrationInterface
{
  name = 'AddUserStatusAndSoftDelete1700000002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "is_active" boolean NOT NULL DEFAULT true,
      ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP WITH TIME ZONE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      DROP COLUMN IF EXISTS "deleted_at",
      DROP COLUMN IF EXISTS "is_active"
    `);
  }
}
