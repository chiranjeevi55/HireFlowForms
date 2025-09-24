import { sql } from "drizzle-orm";
import { text, integer, real } from "drizzle-orm/sqlite-core";
import { sqliteTable } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = sqliteTable("users", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const applicants = sqliteTable("applicants", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
  country: text("country").notNull(),
  experienceYears: text("experience_years").notNull(),
  techStack: text("tech_stack").notNull(), // JSON array as string
  degree: text("degree"),
  university: text("university"),
  graduationYear: text("graduation_year"),
  portfolioUrl: text("portfolio_url"),
  resumeFilename: text("resume_filename"),
  resumePath: text("resume_path"),
  status: text("status").notNull().default("new"),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

export const statusHistory = sqliteTable("status_history", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  applicantId: text("applicant_id").notNull().references(() => applicants.id),
  previousStatus: text("previous_status"),
  newStatus: text("new_status").notNull(),
  changedBy: text("changed_by").notNull().references(() => users.id),
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const applicantStatusEnum = z.enum([
  "new",
  "reviewing", 
  "interview_scheduled",
  "interview_completed",
  "hired",
  "rejected"
]);

export const insertApplicantSchema = createInsertSchema(applicants)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    status: true,
  })
  .extend({
    fullName: z.string().min(2, "Full name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email address"),
    phone: z.string().min(10, "Please enter a valid phone number"),
    city: z.string().min(2, "City is required"),
    country: z.string().min(2, "Country is required"),
    experienceYears: z.string().min(1, "Experience level is required"),
    techStack: z.string().min(1, "At least one technology is required"),
    portfolioUrl: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  });

export const insertStatusHistorySchema = createInsertSchema(statusHistory).omit({
  id: true,
  createdAt: true,
});

export const updateApplicantStatusSchema = z.object({
  status: applicantStatusEnum,
  notes: z.string().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertApplicant = z.infer<typeof insertApplicantSchema>;
export type Applicant = typeof applicants.$inferSelect;
export type InsertStatusHistory = z.infer<typeof insertStatusHistorySchema>;
export type StatusHistory = typeof statusHistory.$inferSelect;
export type ApplicantStatus = z.infer<typeof applicantStatusEnum>;
