import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PASSWORD, agentFor, createAdmin, makeCtx, resetDb, signIn } from "./helpers.js";
import { hashPassword } from "../src/lib/security.js";

const ctx = makeCtx();
const { agent } = agentFor(ctx);
type A = ReturnType<typeof agent>;
let admin: A, student: A, other: A;

const input = {
  name: "Frontend Intern",
  organisation: "Acme Labs",
  duration: "3 months",
  applyUrl: "https://acme.example/apply",
  benefits: "Stipend\nMentorship",
  description: "Build real interfaces with a product team.",
};

async function makeStudent(email: string) {
  await ctx.db.user.create({ data: { email, name: email, role: "STUDENT", status: "ACTIVE", passwordHash: await hashPassword(PASSWORD), activatedAt: new Date(), studentCode: `MSVA-${Math.floor(Math.random() * 90000 + 10000)}` } });
  const a = agent();
  await signIn(a, email);
  return a;
}

beforeAll(async () => {
  await resetDb(ctx);
  await createAdmin(ctx);
  admin = agent();
  await signIn(admin, "admin@msva.test");
  student = await makeStudent("s1@msva.test");
  other = await makeStudent("s2@msva.test");
});
afterAll(async () => {
  await ctx.db.$disconnect();
});

describe("internships", () => {
  it("lets only an admin manage internships and validates the apply link", async () => {
    expect((await student.post("/api/admin/internships").send(input)).status).toBe(403);
    const bad = await admin.post("/api/admin/internships").send({ ...input, applyUrl: "javascript:alert(1)" });
    expect(bad.status).toBe(400);
    const missing = await admin.post("/api/admin/internships").send({ ...input, organisation: "" });
    expect(missing.status).toBe(400);
    // A bare domain is accepted and stored with https.
    const ok = await admin.post("/api/admin/internships").send({ ...input, applyUrl: "acme.example/apply" });
    expect(ok.status).toBe(201);
    expect(ok.body.internship.applyUrl).toBe("https://acme.example/apply");
  });

  it("shows each active internship to a student once in the pop-up, and always in the list", async () => {
    const list = await admin.get("/api/admin/internships");
    const id = list.body.internships[0].id as string;

    const first = await student.get("/api/student/internships/unseen");
    expect(first.body.internships.map((i: { id: string }) => i.id)).toEqual([id]);
    expect((await student.post("/api/student/internships/seen").send({ ids: [id] })).status).toBe(200);
    expect((await student.get("/api/student/internships/unseen")).body.internships).toEqual([]);

    // Still in the student's internship list, no longer marked new; another student still sees the pop-up.
    const mine = await student.get("/api/student/internships");
    expect(mine.body.internships[0]).toMatchObject({ id, name: "Frontend Intern", applyUrl: "https://acme.example/apply", isNew: false });
    expect((await other.get("/api/student/internships/unseen")).body.internships).toHaveLength(1);
  });

  it("hides an internship from students when it is switched off, and removes it when deleted", async () => {
    const id = (await admin.get("/api/admin/internships")).body.internships[0].id as string;
    expect((await admin.patch(`/api/admin/internships/${id}`).send({ active: false })).status).toBe(200);
    expect((await other.get("/api/student/internships")).body.internships).toEqual([]);
    expect((await other.get("/api/student/internships/unseen")).body.internships).toEqual([]);

    expect((await admin.patch(`/api/admin/internships/${id}`).send({ active: true, duration: "6 months" })).body.internship.duration).toBe("6 months");
    expect((await admin.delete(`/api/admin/internships/${id}`)).status).toBe(200);
    expect((await admin.delete(`/api/admin/internships/${id}`)).status).toBe(404);
    expect((await other.get("/api/student/internships")).body.internships).toEqual([]);
  });
});
