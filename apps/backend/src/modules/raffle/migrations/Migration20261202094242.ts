import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261202094242 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "raffle_entry" drop constraint if exists "raffle_entry_campaign_id_customer_id_unique";`);
    this.addSql(`alter table if exists "raffle_entry" drop constraint if exists "raffle_entry_entry_code_unique";`);
    this.addSql(`alter table if exists "drop_reminder" drop constraint if exists "drop_reminder_product_id_customer_email_unique";`);
    this.addSql(`create table if not exists "drop_reminder" ("id" text not null, "product_id" text not null, "customer_id" text null, "customer_email" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "drop_reminder_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_drop_reminder_deleted_at" ON "drop_reminder" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_drop_reminder_product_id_customer_email_unique" ON "drop_reminder" ("product_id", "customer_email") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "raffle_campaign" ("id" text not null, "product_id" text not null, "drop_no" text not null, "title" text not null, "total_quota" integer not null default 500, "starts_at" timestamptz not null, "ends_at" timestamptz not null, "status" text check ("status" in ('UPCOMING', 'OPEN', 'DRAWING', 'COMPLETED')) not null default 'OPEN', "drawn_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "raffle_campaign_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_raffle_campaign_deleted_at" ON "raffle_campaign" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "raffle_entry" ("id" text not null, "entry_code" text not null, "campaign_id" text not null, "customer_id" text not null, "customer_email" text not null, "variant_id" text not null, "colorway" text not null, "size" text not null, "shipping_address" jsonb not null, "status" text check ("status" in ('PENDING', 'WON', 'LOST', 'ORDERED')) not null default 'PENDING', "cart_id" text null, "order_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "raffle_entry_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_raffle_entry_entry_code_unique" ON "raffle_entry" ("entry_code") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_raffle_entry_campaign_id" ON "raffle_entry" ("campaign_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_raffle_entry_deleted_at" ON "raffle_entry" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_raffle_entry_campaign_id_customer_id_unique" ON "raffle_entry" ("campaign_id", "customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_raffle_entry_customer_id" ON "raffle_entry" ("customer_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "raffle_entry" add constraint "raffle_entry_campaign_id_foreign" foreign key ("campaign_id") references "raffle_campaign" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "raffle_entry" drop constraint if exists "raffle_entry_campaign_id_foreign";`);

    this.addSql(`drop table if exists "drop_reminder" cascade;`);

    this.addSql(`drop table if exists "raffle_campaign" cascade;`);

    this.addSql(`drop table if exists "raffle_entry" cascade;`);
  }

}
