import Database from "better-sqlite3";
import { app } from "electron";
import path from "path";
import { initSchema } from "./schema";

let db: Database.Database | null = null;

export function getDb() {
  if (db) {
    return db;
  }
  // 获取数据库文件路径
  const dbPath = path.join(app.getPath("userData"), "app.db");
  db = new Database(dbPath);

  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  initSchema(db);
  return db;
}
