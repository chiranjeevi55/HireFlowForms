import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { insertApplicantSchema, insertUserSchema, updateApplicantStatusSchema } from "@shared/schema";
import { sendApplicationNotification } from "./services/sendgrid";

// Configure multer for file uploads
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const fileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: fileStorage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOC files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.session?.userId) {
      next();
    } else {
      res.status(401).json({ message: "Authentication required" });
    }
  };

  // Login endpoint
  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
      }

      const user = await storage.getUserByUsername(username);
      
      // Simple password check (in production, use proper password hashing)
      if (user && user.password === password) {
        req.session.userId = user.id;
        res.json({ success: true, user: { id: user.id, username: user.username } });
      } else {
        res.status(401).json({ message: "Invalid credentials" });
      }
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Logout endpoint
  app.post("/api/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  // Check authentication status
  app.get("/api/auth/me", async (req, res) => {
    if (req.session?.userId) {
      const user = await storage.getUser(req.session.userId);
      if (user) {
        res.json({ user: { id: user.id, username: user.username } });
      } else {
        res.status(401).json({ message: "User not found" });
      }
    } else {
      res.status(401).json({ message: "Not authenticated" });
    }
  });

  // Submit application
  app.post("/api/applications", upload.single('resume'), async (req, res) => {
    try {
      const applicantData = {
        fullName: req.body.fullName,
        email: req.body.email,
        phone: req.body.phone,
        city: req.body.city,
        country: req.body.country,
        experienceYears: req.body.experienceYears,
        techStack: req.body.techStack,
        degree: req.body.degree || "",
        university: req.body.university || "",
        graduationYear: req.body.graduationYear || "",
        portfolioUrl: req.body.portfolioUrl || "",
        resumeFilename: req.file?.originalname || "",
        resumePath: req.file?.path || "",
      };

      // Validate the data
      const validatedData = insertApplicantSchema.parse(applicantData);
      
      // Save to database
      const applicant = await storage.createApplicant(validatedData);
      
      // Send notification email
      if (req.file?.path) {
        await sendApplicationNotification(applicant, req.file.path);
      } else {
        await sendApplicationNotification(applicant);
      }

      res.json({ success: true, applicant });
    } catch (error: any) {
      console.error("Application submission error:", error);
      
      // Clean up uploaded file if there was an error
      if (req.file?.path) {
        fs.unlink(req.file.path, () => {});
      }
      
      if (error.issues) {
        // Zod validation error
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.issues.map((issue: any) => ({
            field: issue.path.join('.'),
            message: issue.message
          }))
        });
      } else {
        res.status(500).json({ message: "Failed to submit application" });
      }
    }
  });

  // Get all applications (protected)
  app.get("/api/applications", requireAuth, async (req, res) => {
    try {
      const { search, location, experience, techStack, status } = req.query;
      
      const filters = {
        search: search as string,
        location: location as string,
        experience: experience as string,
        techStack: techStack as string,
        status: status as string,
      };

      const applications = await storage.getApplicants(filters);
      res.json(applications);
    } catch (error) {
      console.error("Get applications error:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  // Update applicant status (protected)
  app.patch("/api/applications/:id/status", requireAuth, async (req, res) => {
    try {
      const { status, notes } = updateApplicantStatusSchema.parse(req.body);
      const applicantId = req.params.id;
      const userId = req.session.userId;

      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }

      const success = await storage.updateApplicantStatus(applicantId, status, userId, notes);
      
      if (success) {
        res.json({ success: true, message: "Status updated successfully" });
      } else {
        res.status(404).json({ message: "Applicant not found" });
      }
    } catch (error: any) {
      console.error("Update status error:", error);
      if (error.issues) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.issues.map((issue: any) => ({
            field: issue.path.join('.'),
            message: issue.message
          }))
        });
      } else {
        res.status(500).json({ message: "Failed to update status" });
      }
    }
  });

  // Get status history for an applicant (protected)
  app.get("/api/applications/:id/status-history", requireAuth, async (req, res) => {
    try {
      const history = await storage.getStatusHistory(req.params.id);
      res.json(history);
    } catch (error) {
      console.error("Get status history error:", error);
      res.status(500).json({ message: "Failed to fetch status history" });
    }
  });

  // Download resume (protected)
  app.get("/api/applications/:id/resume", requireAuth, async (req, res) => {
    try {
      const applicant = await storage.getApplicantById(req.params.id);
      
      if (!applicant || !applicant.resumePath) {
        return res.status(404).json({ message: "Resume not found" });
      }

      if (!fs.existsSync(applicant.resumePath)) {
        return res.status(404).json({ message: "Resume file not found on disk" });
      }

      res.download(applicant.resumePath, applicant.resumeFilename || "resume.pdf");
    } catch (error) {
      console.error("Resume download error:", error);
      res.status(500).json({ message: "Failed to download resume" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
