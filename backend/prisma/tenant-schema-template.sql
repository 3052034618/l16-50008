CREATE TABLE IF NOT EXISTS "__tenant_users" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "firstName" TEXT,
  "lastName" TEXT,
  "avatarUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "lastLoginAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "__tenant_users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "__tenant_users_email_key" ON "__tenant_users"("email");

CREATE TABLE IF NOT EXISTS "__tenant_projects" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "createdById" TEXT NOT NULL,
  "isArchived" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "__tenant_projects_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "__tenant_projects_createdById_idx" ON "__tenant_projects"("createdById");

CREATE TABLE IF NOT EXISTS "__tenant_tasks" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "projectId" TEXT NOT NULL,
  "assigneeId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'TODO',
  "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
  "dueDate" TIMESTAMP(3),
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "__tenant_tasks_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "__tenant_tasks_projectId_idx" ON "__tenant_tasks"("projectId");
CREATE INDEX IF NOT EXISTS "__tenant_tasks_assigneeId_idx" ON "__tenant_tasks"("assigneeId");
