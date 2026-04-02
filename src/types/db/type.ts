import type Database from "better-sqlite3";

// 数据库迁移
export interface Migration {
  version: number;
  name: string;
  up: (db: Database.Database) => void;
}
