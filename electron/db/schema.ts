import type Database from "better-sqlite3";
import type { Migration } from "../../src/types/db/type";

// 创建数据库迁移表
function ensureMigrationsTable(db: Database.Database) {
  db.exec(`
    Create table if not exists schema_migrations (
      version Integer primary key,
      name Text not null,
      applied_at text not null
    );
    `);
}

function getAppliedVersions(db: Database.Database): Set<number> {
  const rows = db
    .prepare("select version from schema_migrations order by version asc")
    .all() as Array<{ version: number }>;

  return new Set(rows.map((row) => row.version));
}

// 初始化第一版本
const migrations: Migration[] = [
  {
    version: 1,
    name: "init platform users and mhs hire relationships",
    up(db) {
      db.exec(`
        create table if not exists platform_users (
        id integer primary key autoincrement,
        platform text not null,
        platform_user_id text not null,
        name text,
        avatar_url text,
        role text,
        raw_json text,
        updated_at text not null
        );

        create unique index if not exists idx_platform_users_platform_user_id
        on platform_users(platform, platform_user_id);

        create table if not exists mhs_hire_relationships (
          id integer primary key autoincrement,
          platform_user_id text not null,
          relationship_id integer not null,
          project id integer not null,
          state text,
          deadline text,
          total_price real,
          raw_json text not null,
          synced_at text not null
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_mhs_hire_relationships_relationship_id
        ON mhs_hire_relationships(relationship_id);

        CREATE INDEX IF NOT EXISTS idx_mhs_hire_relationships_platform_user_id
        ON mhs_hire_relationships(platform_user_id);
        `);
    },
  },
];

// 初始化/ 迁移数据库表
export function initSchema(db: Database.Database) {
  ensureMigrationsTable(db);

  const appliedVersions = getAppliedVersions(db);

  for (const migration of migrations) {
    // 检查迁移表里面是否已经有目标版本
    if (appliedVersions.has(migration.version)) {
      continue;
    }

    const runMigration = db.transaction(() => {
      migration.up(db);
      db.prepare(
        `
      insert into schema_migrations (version, name, applied_at)
      values (?, ?, ?)
      `
      ).run(migration.version, migration.name, new Date().toISOString());
    });

    runMigration();
  }
}
