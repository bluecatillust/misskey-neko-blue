/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export class AddPortfolio1798500000000 {
    name = 'AddPortfolio1798500000000'

    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "user_profile" ADD "portfolioEnabled" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user_profile" ADD "portfolioIncludeHome" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user_profile" ADD "portfolioAutoHashtag" boolean NOT NULL DEFAULT true`);

        await queryRunner.query(`CREATE TABLE "portfolio_item" ("id" character varying(32) NOT NULL, "userId" character varying(32) NOT NULL, "fileId" character varying(32) NOT NULL, "noteId" character varying(32), "isHidden" boolean NOT NULL DEFAULT false, "isPinned" boolean NOT NULL DEFAULT false, "pinnedAt" TIMESTAMP WITH TIME ZONE, "tags" character varying(64) array NOT NULL DEFAULT '{}', "sortDate" TIMESTAMP WITH TIME ZONE NOT NULL, "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_portfolio_item_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`COMMENT ON COLUMN "portfolio_item"."userId" IS 'The ID of the portfolio owner.'`);
        await queryRunner.query(`COMMENT ON COLUMN "portfolio_item"."fileId" IS 'The ID of the DriveFile.'`);
        await queryRunner.query(`COMMENT ON COLUMN "portfolio_item"."noteId" IS 'The representative Note ID when linked to a public/home note.'`);
        await queryRunner.query(`COMMENT ON COLUMN "portfolio_item"."isHidden" IS 'Whether the item is hidden from the public portfolio.'`);
        await queryRunner.query(`COMMENT ON COLUMN "portfolio_item"."isPinned" IS 'Whether the item is pinned as a featured work.'`);
        await queryRunner.query(`COMMENT ON COLUMN "portfolio_item"."pinnedAt" IS 'When the item was pinned.'`);
        await queryRunner.query(`COMMENT ON COLUMN "portfolio_item"."sortDate" IS 'Sort timestamp (representative note date, or drive file date when unlinked).'`);
        await queryRunner.query(`COMMENT ON COLUMN "portfolio_item"."updatedAt" IS 'Last updated date of the portfolio item.'`);

        await queryRunner.query(`CREATE INDEX "IDX_portfolio_item_userId" ON "portfolio_item" ("userId") `);
        await queryRunner.query(`CREATE INDEX "IDX_portfolio_item_fileId" ON "portfolio_item" ("fileId") `);
        await queryRunner.query(`CREATE INDEX "IDX_portfolio_item_noteId" ON "portfolio_item" ("noteId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_portfolio_item_userId_fileId" ON "portfolio_item" ("userId", "fileId") `);
        await queryRunner.query(`CREATE INDEX "IDX_portfolio_item_userId_isHidden_sortDate" ON "portfolio_item" ("userId", "isHidden", "sortDate") `);
        await queryRunner.query(`CREATE INDEX "IDX_portfolio_item_userId_isPinned_pinnedAt" ON "portfolio_item" ("userId", "isPinned", "pinnedAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_PORTFOLIO_ITEM_TAGS" ON "portfolio_item" USING GIN ("tags") `);

        await queryRunner.query(`ALTER TABLE "portfolio_item" ADD CONSTRAINT "FK_portfolio_item_userId" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "portfolio_item" ADD CONSTRAINT "FK_portfolio_item_fileId" FOREIGN KEY ("fileId") REFERENCES "drive_file"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "portfolio_item" ADD CONSTRAINT "FK_portfolio_item_noteId" FOREIGN KEY ("noteId") REFERENCES "note"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "portfolio_item" DROP CONSTRAINT "FK_portfolio_item_noteId"`);
        await queryRunner.query(`ALTER TABLE "portfolio_item" DROP CONSTRAINT "FK_portfolio_item_fileId"`);
        await queryRunner.query(`ALTER TABLE "portfolio_item" DROP CONSTRAINT "FK_portfolio_item_userId"`);

        await queryRunner.query(`DROP INDEX "public"."IDX_PORTFOLIO_ITEM_TAGS"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_portfolio_item_userId_isPinned_pinnedAt"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_portfolio_item_userId_isHidden_sortDate"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_portfolio_item_userId_fileId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_portfolio_item_noteId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_portfolio_item_fileId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_portfolio_item_userId"`);

        await queryRunner.query(`DROP TABLE "portfolio_item"`);

        await queryRunner.query(`ALTER TABLE "user_profile" DROP COLUMN "portfolioAutoHashtag"`);
        await queryRunner.query(`ALTER TABLE "user_profile" DROP COLUMN "portfolioIncludeHome"`);
        await queryRunner.query(`ALTER TABLE "user_profile" DROP COLUMN "portfolioEnabled"`);
    }
}
