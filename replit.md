# Overview

This is a full-stack HR recruiting application built with React.js and Express.js, featuring a dynamic multi-step applicant form and an HR dashboard for managing applications. The application allows job applicants to submit their information through a user-friendly form with file upload capabilities, while HR personnel can view, filter, and manage applications through a dedicated dashboard.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React.js with TypeScript using Vite as the build tool
- **UI Components**: Radix UI primitives with shadcn/ui component library for consistent design
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design
- **State Management**: React Hook Form for form handling with Zod validation schemas
- **Data Fetching**: TanStack React Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Multi-step Form**: Custom step-based form implementation with progress tracking

## Backend Architecture
- **Framework**: Express.js with TypeScript for RESTful API endpoints
- **Session Management**: Express session middleware with configurable cookie settings
- **File Upload**: Multer middleware for handling resume file uploads with size and type restrictions
- **Development**: Vite integration for hot module replacement and development server

## Data Storage
- **Database**: SQLite with Better SQLite3 driver for local file-based storage
- **ORM**: Drizzle ORM for type-safe database operations and schema management
- **Migrations**: Drizzle Kit for database schema migrations and updates
- **Schema**: Separate tables for users (HR staff) and applicants with comprehensive field coverage

## Authentication & Authorization
- **Session-based Authentication**: Server-side sessions for HR dashboard access
- **Route Protection**: Middleware-based authentication checks for protected endpoints
- **No Authentication Required**: Public applicant form submission without login requirements

## External Dependencies
- **Email Service**: SendGrid integration for automated email notifications when applications are submitted
- **File Storage**: Local filesystem storage for uploaded resume files with organized directory structure
- **Development Tools**: Replit-specific plugins for enhanced development experience including error overlays and debugging tools
- **UI Framework**: Comprehensive Radix UI component ecosystem for accessible and customizable interface elements
- **Validation**: Zod schema validation for both client and server-side data validation ensuring data integrity

## Key Features
- **Dynamic Form**: Multi-step applicant form with real-time validation and file upload
- **Dashboard Interface**: Filterable table view for HR staff to manage applications
- **Responsive Design**: Mobile-first approach with adaptive layouts
- **Type Safety**: End-to-end TypeScript implementation with shared schemas
- **Error Handling**: Comprehensive error boundaries and user-friendly error messages