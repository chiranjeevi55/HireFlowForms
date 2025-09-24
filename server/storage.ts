import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq, like, and, or } from "drizzle-orm";
import { type User, type InsertUser, type Applicant, type InsertApplicant, type StatusHistory, type InsertStatusHistory, users, applicants, statusHistory } from "@shared/schema";
import { randomUUID } from "crypto";
import path from "path";
import fs from "fs";

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createApplicant(applicant: InsertApplicant): Promise<Applicant>;
  getApplicants(filters?: {
    search?: string;
    location?: string;
    experience?: string;
    techStack?: string;
    status?: string;
  }): Promise<Applicant[]>;
  getApplicantById(id: string): Promise<Applicant | undefined>;
  updateApplicantStatus(id: string, status: string, changedBy: string, notes?: string): Promise<boolean>;
  getStatusHistory(applicantId: string): Promise<StatusHistory[]>;
}

class SQLiteStorage implements IStorage {
  private db;
  private drizzleDb;

  constructor() {
    this.db = new Database("recruiting.db");
    this.drizzleDb = drizzle(this.db);
    
    // Create tables
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL
      );
    `);

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS applicants (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        city TEXT NOT NULL,
        country TEXT NOT NULL,
        experience_years TEXT NOT NULL,
        tech_stack TEXT NOT NULL,
        degree TEXT,
        university TEXT,
        graduation_year TEXT,
        portfolio_url TEXT,
        resume_filename TEXT,
        resume_path TEXT,
        status TEXT NOT NULL DEFAULT 'new',
        updated_at TEXT DEFAULT (datetime('now')),
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS status_history (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        applicant_id TEXT NOT NULL,
        previous_status TEXT,
        new_status TEXT NOT NULL,
        changed_by TEXT NOT NULL,
        notes TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (applicant_id) REFERENCES applicants (id),
        FOREIGN KEY (changed_by) REFERENCES users (id)
      );
    `);

    // Create default HR user if not exists
    const existingUser = this.db.prepare("SELECT * FROM users WHERE username = ?").get("admin@talentflow.com");
    if (!existingUser) {
      this.db.prepare(`
        INSERT INTO users (username, password) 
        VALUES (?, ?)
      `).run("admin@talentflow.com", "admin123"); // In production, use proper password hashing
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = this.drizzleDb.select().from(users).where(eq(users.id, id)).get();
    return result;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = this.drizzleDb.select().from(users).where(eq(users.username, username)).get();
    return result;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.drizzleDb.insert(users).values(user).run();
    return user;
  }

  async createApplicant(insertApplicant: InsertApplicant): Promise<Applicant> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const applicant: Applicant = { 
      ...insertApplicant,
      id,
      status: "new",
      updatedAt: now,
      createdAt: now,
      degree: insertApplicant.degree || null,
      university: insertApplicant.university || null,
      graduationYear: insertApplicant.graduationYear || null,
      portfolioUrl: insertApplicant.portfolioUrl || null,
      resumeFilename: insertApplicant.resumeFilename || null,
      resumePath: insertApplicant.resumePath || null,
    };
    
    this.drizzleDb.insert(applicants).values(applicant).run();
    return applicant;
  }

  async getApplicants(filters?: {
    search?: string;
    location?: string;
    experience?: string;
    techStack?: string;
    status?: string;
  }): Promise<Applicant[]> {
    let query = this.drizzleDb.select().from(applicants);
    
    const conditions = [];
    
    if (filters?.search) {
      conditions.push(
        or(
          like(applicants.fullName, `%${filters.search}%`),
          like(applicants.email, `%${filters.search}%`),
          like(applicants.techStack, `%${filters.search}%`)
        )
      );
    }
    
    if (filters?.location) {
      conditions.push(eq(applicants.country, filters.location));
    }
    
    if (filters?.experience) {
      conditions.push(eq(applicants.experienceYears, filters.experience));
    }
    
    if (filters?.techStack) {
      conditions.push(like(applicants.techStack, `%${filters.techStack}%`));
    }
    
    if (filters?.status) {
      conditions.push(eq(applicants.status, filters.status));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return query.orderBy(applicants.createdAt).all();
  }

  async getApplicantById(id: string): Promise<Applicant | undefined> {
    const result = this.drizzleDb.select().from(applicants).where(eq(applicants.id, id)).get();
    return result;
  }

  async updateApplicantStatus(id: string, status: string, changedBy: string, notes?: string): Promise<boolean> {
    try {
      // Get current applicant to get previous status
      const currentApplicant = await this.getApplicantById(id);
      if (!currentApplicant) {
        return false;
      }

      const now = new Date().toISOString();
      
      // Update applicant status
      this.drizzleDb
        .update(applicants)
        .set({ status, updatedAt: now })
        .where(eq(applicants.id, id))
        .run();

      // Add status history record
      const historyId = randomUUID();
      const statusHistoryRecord: StatusHistory = {
        id: historyId,
        applicantId: id,
        previousStatus: currentApplicant.status,
        newStatus: status,
        changedBy: changedBy,
        notes: notes || null,
        createdAt: now,
      };

      this.drizzleDb.insert(statusHistory).values(statusHistoryRecord).run();
      return true;
    } catch (error) {
      console.error("Error updating applicant status:", error);
      return false;
    }
  }

  async getStatusHistory(applicantId: string): Promise<StatusHistory[]> {
    const result = this.drizzleDb
      .select()
      .from(statusHistory)
      .where(eq(statusHistory.applicantId, applicantId))
      .orderBy(statusHistory.createdAt)
      .all();
    return result;
  }
}

export const storage = new SQLiteStorage();
