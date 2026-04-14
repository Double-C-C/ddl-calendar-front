import type Database from "better-sqlite3";

export interface PlatformUser {
  id?: number;
  platform: string;
  platform_user_id: string;
  name: string | null;
  avatar_url: string | null;
  role: string | null;
  raw_json: string | null;
  updated_at: string;
}

export interface PlatformUserRow {
  id: number;
  platform: string;
  platform_user_id: string;
  name: string | null;
  avatar_url: string | null;
  role: string | null;
  raw_json: string | null;
  updated_at: string;
}

export class PlatformUserRepository {
  constructor(private db: Database.Database) {}

  upsert(user: Omit<PlatformUser, "id">): number {
    const stmt = this.db.prepare(`
      INSERT INTO platform_users (platform, platform_user_id, name, avatar_url, role, raw_json, updated_at)
      VALUES (@platform, @platform_user_id, @name, @avatar_url, @role, @raw_json, @updated_at)
      ON CONFLICT(platform, platform_user_id) DO UPDATE SET
        name = excluded.name,
        avatar_url = excluded.avatar_url,
        role = excluded.role,
        raw_json = excluded.raw_json,
        updated_at = excluded.updated_at
    `);

    const result = stmt.run(user);
    return result.lastInsertRowid as number;
  }

  findByPlatformAndUserId(platform: string, platformUserId: string): PlatformUserRow | undefined {
    const stmt = this.db.prepare(`
      SELECT * FROM platform_users
      WHERE platform = ? AND platform_user_id = ?
    `);
    return stmt.get(platform, platformUserId) as PlatformUserRow | undefined;
  }

  findAll(platform?: string): PlatformUserRow[] {
    if (platform) {
      const stmt = this.db.prepare("SELECT * FROM platform_users WHERE platform = ?");
      return stmt.all(platform) as PlatformUserRow[];
    }
    const stmt = this.db.prepare("SELECT * FROM platform_users");
    return stmt.all() as PlatformUserRow[];
  }

  delete(id: number): void {
    this.db.prepare("DELETE FROM platform_users WHERE id = ?").run(id);
  }
}