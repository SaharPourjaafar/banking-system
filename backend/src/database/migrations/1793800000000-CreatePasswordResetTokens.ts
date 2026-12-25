import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePasswordResetTokens1793800000000
  implements MigrationInterface
{
  name = 'CreatePasswordResetTokens1793800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`password_reset_tokens\` (
        \`id\` int NOT NULL AUTO_INCREMENT,
        \`userId\` int NOT NULL,
        \`otpHash\` varchar(255) NULL,
        \`otpExpiresAt\` datetime NULL,
        \`attempts\` int NOT NULL DEFAULT 0,
        \`lastOtpSentAt\` datetime NULL,
        \`resetTokenHash\` varchar(255) NULL,
        \`resetTokenExpiresAt\` datetime NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`UQ_password_reset_tokens_userId\` (\`userId\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      ALTER TABLE \`password_reset_tokens\`
      ADD CONSTRAINT \`FK_password_reset_tokens_user\`
      FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`)
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`password_reset_tokens\`
      DROP FOREIGN KEY \`FK_password_reset_tokens_user\`
    `);

    await queryRunner.query(`
      DROP TABLE \`password_reset_tokens\`
    `);
  }
}