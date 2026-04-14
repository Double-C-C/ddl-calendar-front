import type Database from "better-sqlite3";

export interface MhsHireRelationship {
  id?: number;
  platform_user_id: string;
  relationship_id: number;
  project_id: number;
  state: string | null;
  deadline: string | null;
  total_price: number | null;
  raw_json: string;
  synced_at: string;
}

export interface MhsHireRelationshipRow {
  id: number;
  platform_user_id: string;
  relationship_id: number;
  project_id: number;
  state: string | null;
  deadline: string | null;
  total_price: number | null;
  raw_json: string;
  synced_at: string;
}

export class MhsHireRelationshipRepository {
  constructor(private db: Database.Database) {}

  upsert(rel: Omit<MhsHireRelationship, "id">): number {
    const stmt = this.db.prepare(`
      INSERT INTO mhs_hire_relationships (
        platform_user_id, relationship_id, project_id, state, deadline, total_price, raw_json, synced_at
      )
      VALUES (
        @platform_user_id, @relationship_id, @project_id, @state, @deadline, @total_price, @raw_json, @synced_at
      )
      ON CONFLICT(relationship_id) DO UPDATE SET
        platform_user_id = excluded.platform_user_id,
        project_id = excluded.project_id,
        state = excluded.state,
        deadline = excluded.deadline,
        total_price = excluded.total_price,
        raw_json = excluded.raw_json,
        synced_at = excluded.synced_at
    `);

    const result = stmt.run(rel);
    return result.lastInsertRowid as number;
  }

  findByRelationshipId(relationshipId: number): MhsHireRelationshipRow | undefined {
    const stmt = this.db.prepare("SELECT * FROM mhs_hire_relationships WHERE relationship_id = ?");
    return stmt.get(relationshipId) as MhsHireRelationshipRow | undefined;
  }

  findByPlatformUserId(platformUserId: string): MhsHireRelationshipRow[] {
    const stmt = this.db.prepare("SELECT * FROM mhs_hire_relationships WHERE platform_user_id = ?");
    return stmt.all(platformUserId) as MhsHireRelationshipRow[];
  }

  findAll(): MhsHireRelationshipRow[] {
    const stmt = this.db.prepare("SELECT * FROM mhs_hire_relationships");
    return stmt.all() as MhsHireRelationshipRow[];
  }

  delete(id: number): void {
    this.db.prepare("DELETE FROM mhs_hire_relationships WHERE id = ?").run(id);
  }

  deleteByPlatformUserId(platformUserId: string): number {
    const stmt = this.db.prepare("DELETE FROM mhs_hire_relationships WHERE platform_user_id = ?");
    const result = stmt.run(platformUserId);
    return result.changes;
  }
}