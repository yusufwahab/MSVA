-- Internships posted by the admin, and a record of which students have seen each in the sign-in pop-up.
CREATE TABLE "Internship" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "organisation" TEXT NOT NULL,
  "duration" TEXT NOT NULL,
  "applyUrl" TEXT NOT NULL,
  "benefits" TEXT NOT NULL DEFAULT '',
  "description" TEXT NOT NULL DEFAULT '',
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Internship_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Internship_active_createdAt_idx" ON "Internship"("active", "createdAt");

CREATE TABLE "InternshipSeen" (
  "userId" TEXT NOT NULL,
  "internshipId" TEXT NOT NULL,
  "seenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InternshipSeen_pkey" PRIMARY KEY ("userId", "internshipId")
);

ALTER TABLE "InternshipSeen" ADD CONSTRAINT "InternshipSeen_internshipId_fkey"
  FOREIGN KEY ("internshipId") REFERENCES "Internship"("id") ON DELETE CASCADE ON UPDATE CASCADE;
