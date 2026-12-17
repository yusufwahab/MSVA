import { createSign, randomInt } from "node:crypto";
import type { Config } from "../lib/config.js";
import type { Db } from "../lib/db.js";
import { randomToken, sha256 } from "../lib/security.js";

/* ---------------------------------------------------------------- Email */

export type OtpPurpose = "activate" | "reset";

/** Extra details for a student's scholarship invitation email. Staff accounts get the plain activation email instead. */
export interface StudentInvite {
  /** Course(s) the student was enrolled in, for example "Front-End Development". */
  course: string;
  /** The general Telegram community every student must join. */
  telegramUrl: string;
}

/** The headline number in the scholarship invitation. Update it when a new intake is announced. */
const APPLICANTS = "12,430+";

/**
 * One-time codes for account activation and password reset. MSVA generates and checks the code;
 * the mailer only delivers the email.
 */
export interface OtpMailer {
  readonly mode: "test" | "brevo";
  sendCode(to: { email: string; name: string; invite?: StudentInvite }, purpose: OtpPurpose): Promise<{ ok: boolean; error?: string }>;
  /** True only when the code is correct, unused, unexpired and the newest one sent to this address. */
  verifyCode(email: string, code: string): Promise<boolean>;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The code comes first in the text so it is easy to find, and the link pre-fills the email address. */
export function otpEmail(cfg: Config, purpose: OtpPurpose, name: string, email: string, code: string, invite?: StudentInvite) {
  const activate = purpose === "activate";
  const page = `${cfg.APP_URL}/${activate ? "activate" : "reset-password"}?email=${encodeURIComponent(email)}`;
  const life = activate ? `${cfg.ACTIVATION_CODE_TTL_HOURS} hours` : `${cfg.RESET_CODE_TTL_MINUTES} minutes`;
  if (activate && invite) return studentInviteEmail({ name, email, code, page, life, invite });
  const subject = activate ? "Your MS Virtual Academy activation code" : "Your MS Virtual Academy password reset code";
  const lead = activate ? "You have been invited to MS Virtual Academy. Use this code to activate your account and choose a password." : "Use this code to choose a new password.";
  const text = `Your MS Virtual Academy code is ${code}\n\nHello ${name},\n${lead}\nEnter the code, this email address and your password here: ${page}\n\nThe code expires in ${life}, and only the newest code works. If you did not ask for this, ignore this email.`;
  const html = `<div style="font-family:Georgia,serif;max-width:560px;margin:auto;color:#1b1f2a"><h1 style="font-size:22px;color:#1d2b53">${esc(subject)}</h1><p>Hello ${esc(name)},</p><p>${esc(lead)}</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:20px 0">${esc(code)}</p><p><a href="${esc(page)}" style="background:#1d2b53;color:#fff;padding:10px 16px;text-decoration:none;display:inline-block">Open the page</a></p><p>The code expires in ${life}, and only the newest code works. If you did not ask for this, ignore this email.</p><p style="color:#666;font-size:13px">MS Virtual Academy</p></div>`;
  return { subject, text, html };
}

/** The scholarship invitation: congratulations, the mandatory Telegram group, then the student's portal details. */
function studentInviteEmail(i: { name: string; email: string; code: string; page: string; life: string; invite: StudentInvite }) {
  const { name, email, code, page, life, invite } = i;
  const course = invite.course || "your course of study";
  const subject = "Congratulations! 🎉 Your MS Virtual Academy Portal Access & Next Steps 😉";
  const text = [
    `Your MS Virtual Academy invitation code is ${code}`,
    "",
    `Dear ${name},`,
    "",
    `Congratulations once again on being selected for a full tuition scholarship to study ${course} at MS Virtual Academy! Out of ${APPLICANTS} applicants, your application stood out, and we are thrilled to have you on board. We hope you make the very best use of this opportunity to build your skills and advance your career.`,
    "",
    "IMPORTANT NOTICE REGARDING DATA SUPPORT & STIPENDS",
    "If you have been selected as eligible for our student data support and stipends, you will receive a separate follow-up email shortly after this invitation with further details.",
    "Disclaimer: Not all scholarship recipients are eligible for data support and stipends. Please do not expect a confirmation email regarding data support unless you specifically qualify under our selection criteria.",
    "",
    "STEP 1: JOIN THE GENERAL TELEGRAM COMMUNITY (MANDATORY)",
    "Before logging into your student dashboard, you must join our official student community on Telegram.",
    "IT IS VERY, VERY IMPORTANT THAT YOU JOIN THIS TELEGRAM GROUP IMMEDIATELY. This is our primary medium of communication, and it is where all details regarding your onboarding process, important updates, and the direct link to your live onboarding session will be shared. Joining the group is imperative so you do not miss out on your induction.",
    `Join the General Telegram Group here: ${invite.telegramUrl}`,
    "",
    "STEP 2: ACCESS YOUR STUDENT PORTAL",
    "Because MS Virtual Academy is strictly invite-only, your account has been pre-registered using the details from your application. Use the unique credentials below:",
    `Portal link: ${page}`,
    `Email / Username: ${email}`,
    `Unique Invitation Code: ${code}`,
    `Registered Course: ${course}`,
    "Open the link, check your email address, enter the code and choose a password. You will go straight to your dashboard.",
    `(Note: Keep your invitation code confidential, as it is tied specifically to your student profile. It expires in ${life}, and only the newest code works.)`,
    "",
    "Once again, congratulations on earning your spot, and welcome to the MSVA family! We wish you the very best as you begin this journey with us.",
    "",
    "Warm regards,",
    "Admissions & Scholarship Team",
    "MS Virtual Academy | msvirtualacademy.com",
  ].join("\n");

  const row = (label: string, value: string) =>
    `<tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#6b6b6b;font-size:13px;width:38%;vertical-align:top">${label}</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-size:15px;font-weight:600;color:#111">${value}</td></tr>`;
  const html = `<!doctype html><html><body style="margin:0;background:#f3f1ea;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;color:#1b1b1b">
<div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e8e3d3">
  <div style="background:#0a0a0a;padding:28px 32px">
    <div style="font-size:26px;font-weight:800;color:#f4bd32;letter-spacing:1px">MSVA</div>
    <div style="font-size:13px;color:#bdbdbd;margin-top:2px">MS Virtual Academy</div>
  </div>
  <div style="padding:32px">
    <h1 style="margin:0 0 6px;font-size:24px;line-height:1.3;color:#0a0a0a">Congratulations, ${esc(name)}! 🎉</h1>
    <p style="margin:0 0 18px;color:#6b6b6b;font-size:14px">Your MS Virtual Academy portal access and next steps</p>
    <p style="line-height:1.65;margin:0 0 16px">Congratulations once again on being selected for a <strong>full tuition scholarship</strong> to study <strong>${esc(course)}</strong> at MS Virtual Academy! Out of ${esc(APPLICANTS)} applicants, your application stood out, and we are thrilled to have you on board. We hope you make the very best use of this opportunity to build your skills and advance your career.</p>

    <div style="background:#faf6e6;border-left:4px solid #f4bd32;border-radius:8px;padding:14px 16px;margin:0 0 26px">
      <div style="font-weight:700;margin-bottom:6px">Important notice regarding data support &amp; stipends</div>
      <div style="font-size:14px;line-height:1.6;color:#444">If you have been selected as eligible for our student data support and stipends, you will receive a separate follow-up email shortly after this invitation with further details.</div>
      <div style="font-size:13px;line-height:1.6;color:#6b6b6b;margin-top:8px"><strong>Disclaimer:</strong> Not all scholarship recipients are eligible for data support and stipends. Please do not expect a confirmation email regarding data support unless you specifically qualify under our selection criteria.</div>
    </div>

    <h2 style="font-size:18px;margin:0 0 8px;color:#0a0a0a"><span style="display:inline-block;background:#0a0a0a;color:#f4bd32;border-radius:999px;font-size:13px;padding:3px 10px;margin-right:8px">Step 1</span>Join the Telegram community <span style="color:#c0392b;font-size:13px">(mandatory)</span></h2>
    <p style="line-height:1.65;margin:0 0 12px">Before logging into your student dashboard, you must join our official student community on Telegram.</p>
    <p style="line-height:1.65;margin:0 0 16px;font-weight:700;color:#8a1c12">IT IS VERY, VERY IMPORTANT THAT YOU JOIN THIS TELEGRAM GROUP IMMEDIATELY.</p>
    <p style="line-height:1.65;margin:0 0 18px">This is our primary medium of communication, and it is where all details regarding your onboarding process, important updates, and the direct link to your live onboarding session will be shared. Joining the group is imperative so you do not miss out on your induction.</p>
    <p style="margin:0 0 30px"><a href="${esc(invite.telegramUrl)}" style="display:inline-block;background:#229ed9;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:999px">👉 Join the General Telegram Group</a></p>

    <h2 style="font-size:18px;margin:0 0 8px;color:#0a0a0a"><span style="display:inline-block;background:#0a0a0a;color:#f4bd32;border-radius:999px;font-size:13px;padding:3px 10px;margin-right:8px">Step 2</span>Access your student portal</h2>
    <p style="line-height:1.65;margin:0 0 14px">Because MS Virtual Academy is strictly invite-only, your account has been pre-registered using the details from your application. Use the unique credentials below.</p>
    <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 8px">
      ${row("Portal link", `<a href="${esc(page)}" style="color:#946b08">Open the portal</a>`)}
      ${row("Email / Username", esc(email))}
      ${row("Unique Invitation Code", `<span style="font-size:26px;letter-spacing:6px;font-weight:800;color:#0a0a0a">${esc(code)}</span>`)}
      ${row("Registered Course", esc(course))}
    </table>
    <p style="margin:18px 0 22px"><a href="${esc(page)}" style="display:inline-block;background:#f4bd32;color:#0a0a0a;text-decoration:none;font-weight:800;padding:14px 28px;border-radius:999px">Activate my account</a></p>
    <p style="font-size:14px;line-height:1.6;color:#444;margin:0 0 6px">Open the link, check your email address, enter the code and choose a password. You will go straight to your dashboard.</p>
    <p style="font-size:13px;line-height:1.6;color:#6b6b6b;margin:0 0 28px"><em>Note: keep your invitation code confidential, as it is tied specifically to your student profile. It expires in ${esc(life)}, and only the newest code works.</em></p>

    <p style="line-height:1.65;margin:0 0 20px">Once again, congratulations on earning your spot 🏆 and welcome to the MSVA family! We wish you the very best as you begin this journey with us.</p>
    <p style="margin:0;line-height:1.5">Warm regards,<br><strong>Admissions &amp; Scholarship Team</strong><br><a href="https://msvirtualacademy.com" style="color:#946b08">MS Virtual Academy · msvirtualacademy.com</a></p>
  </div>
</div></body></html>`;
  return { subject, text, html };
}

/** Stores a hash of each code and checks it later; subclasses only deliver the message. */
abstract class DbOtpMailer implements OtpMailer {
  abstract readonly mode: "test" | "brevo";
  constructor(
    protected db: Db,
    protected cfg: Config,
  ) {}
  protected abstract deliver(to: string, msg: { subject: string; text: string; html: string }): Promise<{ ok: boolean; error?: string }>;

  async sendCode(to: { email: string; name: string; invite?: StudentInvite }, purpose: OtpPurpose) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const ttlMs = purpose === "activate" ? this.cfg.ACTIVATION_CODE_TTL_HOURS * 3600_000 : this.cfg.RESET_CODE_TTL_MINUTES * 60_000;
    const row = await this.db.otpCode.create({ data: { email: to.email, codeHash: sha256(`${to.email}:${code}`), expiresAt: new Date(Date.now() + ttlMs) } });
    const r = await this.deliver(to.email, otpEmail(this.cfg, purpose, to.name, to.email, code, to.invite));
    if (r.ok) {
      // A newer code replaces every earlier unused one for this address, but only once it has actually been sent.
      await this.db.otpCode.updateMany({ where: { email: to.email, id: { not: row.id }, usedAt: null, supersededAt: null }, data: { supersededAt: new Date() } });
    } else {
      // A code nobody received is discarded, so an earlier code that did arrive keeps working.
      await this.db.otpCode.delete({ where: { id: row.id } }).catch(() => undefined);
    }
    return r;
  }

  async verifyCode(email: string, code: string) {
    const row = await this.db.otpCode.findFirst({ where: { email, usedAt: null, supersededAt: null }, orderBy: { createdAt: "desc" } });
    if (!row || row.expiresAt < new Date() || row.attempts >= 5) return false;
    if (row.codeHash !== sha256(`${email}:${code.trim()}`)) {
      await this.db.otpCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
      return false;
    }
    const used = await this.db.otpCode.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
    return used.count === 1;
  }
}

/** Records every message in the database so tests and local development can read the code. */
export class TestOtpMailer extends DbOtpMailer {
  readonly mode = "test" as const;
  protected async deliver(to: string, m: { subject: string; text: string; html: string }) {
    await this.db.emailMessage.create({ data: { to, subject: m.subject, kind: "otp", text: m.text, html: m.html, provider: "test", status: "captured" } });
    return { ok: true };
  }
}

/** Sends the code email through Brevo's transactional API (POST /v3/smtp/email). */
export class BrevoOtpMailer extends DbOtpMailer {
  readonly mode = "brevo" as const;
  constructor(
    db: Db,
    cfg: Config,
    private fetchFn: typeof fetch = fetch,
  ) {
    super(db, cfg);
  }
  protected async deliver(to: string, m: { subject: string; text: string; html: string }) {
    let error: string | undefined;
    try {
      const res = await this.fetchFn("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": this.cfg.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          sender: { name: this.cfg.EMAIL_FROM_NAME, email: this.cfg.EMAIL_FROM_ADDRESS },
          to: [{ email: to }],
          subject: m.subject,
          htmlContent: m.html,
          textContent: m.text,
        }),
      });
      if (!res.ok) error = `Brevo responded ${res.status}`;
    } catch (e) {
      error = e instanceof Error ? e.message : "Brevo request failed";
    }
    // The body holds the code, so only metadata is kept.
    await this.db.emailMessage.create({
      data: { to, subject: m.subject, kind: "otp", text: "", html: "", provider: "brevo", status: error ? "failed" : "sent", error },
    });
    return error ? { ok: false, error } : { ok: true };
  }
}

/* ------------------------------------------------------------ ClueQuest */

export interface QuizLaunchRequest {
  quizId: string;
  /** MSVA's attempt id. ClueQuest pins the quiz and rules per assignmentRef and resumes an unfinished attempt. */
  assignmentRef: string;
  /** Opaque per-attempt student reference. Never contains a name or email. */
  learnerRef: string;
  returnUrl: string;
  passMarkPercent: number;
}
export interface QuizCheck {
  ok: boolean;
  title?: string;
  reason?: string;
}
export interface QuizClient {
  readonly mode: "test" | "live";
  /** Confirms the quiz exists, is published, is shared with learning platforms and can be played solo. */
  checkQuiz(quizId: string): Promise<QuizCheck>;
  createLaunch(req: QuizLaunchRequest): Promise<{ launchUrl: string; expiresAt: Date }>;
}

export class QuizNotConfiguredError extends Error {
  constructor(msg = "ClueQuest is not configured for this environment.") {
    super(msg);
  }
}

/** ClueQuest partner API v1 (see its docs/PARTNER_INTEGRATION.md). The API key stays on the server. */
export class LiveClueQuestClient implements QuizClient {
  readonly mode = "live" as const;
  constructor(
    private cfg: Config,
    private fetchFn: typeof fetch = fetch,
    private retryDelayMs = 2000,
    private timeoutMs = 20_000,
  ) {}
  /**
   * ClueQuest may be asleep on a free host, so the first call can time out or return a gateway error while it wakes.
   * One retry on a network failure or 502/503/504 hides that from the student. Other statuses are answers, not outages.
   */
  private async request(path: string, init: RequestInit = {}) {
    if (!this.cfg.CLUEQUEST_API_URL || !this.cfg.CLUEQUEST_API_KEY) throw new QuizNotConfiguredError();
    const url = `${this.cfg.CLUEQUEST_API_URL.replace(/\/$/, "")}/api/partner/v1/${path}`;
    const send = () =>
      this.fetchFn(url, {
        ...init,
        signal: AbortSignal.timeout(this.timeoutMs),
        headers: { authorization: `Bearer ${this.cfg.CLUEQUEST_API_KEY}`, "content-type": "application/json", accept: "application/json" },
      });
    try {
      const res = await send();
      if (![502, 503, 504].includes(res.status)) return res;
    } catch {
      /* fall through to the retry */
    }
    await new Promise((r) => setTimeout(r, this.retryDelayMs));
    return send();
  }
  async checkQuiz(quizId: string): Promise<QuizCheck> {
    const res = await this.request(`quizzes/${encodeURIComponent(quizId)}`);
    if (res.status === 404) {
      return { ok: false, reason: 'ClueQuest cannot find this quiz. Check the ID, and tick "Let connected learning platforms assign this quiz" on its Use page.' };
    }
    if (!res.ok) throw new Error(`ClueQuest responded ${res.status}`);
    const q = (await res.json()) as { title?: string; published?: boolean; activityTypes?: string[] };
    if (!q.published) return { ok: false, reason: "Publish this quiz in ClueQuest first." };
    if (!q.activityTypes?.includes("solo")) return { ok: false, reason: "This quiz cannot be played as an individual assignment." };
    return { ok: true, title: q.title ?? "" };
  }
  async createLaunch(req: QuizLaunchRequest) {
    const res = await this.request("launches", {
      method: "POST",
      body: JSON.stringify({
        quizId: req.quizId,
        assignmentRef: req.assignmentRef,
        learnerRef: req.learnerRef,
        returnUrl: req.returnUrl,
        activity: { type: "solo", style: "points", passMarkPercent: req.passMarkPercent, attemptLimit: 1 },
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { launchUrl?: string; expiresAt?: string; error?: unknown };
    if (!res.ok || !json.launchUrl || !json.expiresAt) {
      const detail = json.error ? ` ${JSON.stringify(json.error).slice(0, 300)}` : "";
      throw new Error(`ClueQuest launch failed (${res.status})${detail}`);
    }
    return { launchUrl: json.launchUrl, expiresAt: new Date(json.expiresAt) };
  }
}

/** Test-only adapter. Launch links point to a local stand-in page; nothing here talks to ClueQuest. */
export class TestQuizClient implements QuizClient {
  readonly mode = "test" as const;
  constructor(private cfg: Config) {}
  async checkQuiz(quizId: string): Promise<QuizCheck> {
    if (quizId.startsWith("00000000")) return { ok: false, reason: "ClueQuest cannot find this quiz." };
    return { ok: true, title: "Test quiz" };
  }
  async createLaunch(req: QuizLaunchRequest) {
    const u = new URL("/api/test/quiz/launch", this.cfg.API_PUBLIC_URL);
    u.searchParams.set("attempt", req.assignmentRef);
    u.searchParams.set("return", req.returnUrl);
    return { launchUrl: u.toString(), expiresAt: new Date(Date.now() + 15 * 60_000) };
  }
}

/* ------------------------------------------------------------- Paystack */

export interface PaystackVerification {
  status: "success" | "failed" | "abandoned" | "pending";
  amountKobo: number;
  currency: string;
  email: string;
  reference: string;
}
export interface PaystackClient {
  initialize(i: {
    email: string;
    amountKobo: number;
    currency: string;
    reference: string;
    callbackUrl: string;
  }): Promise<{ authorizationUrl: string }>;
  verify(reference: string): Promise<PaystackVerification>;
}

export class LivePaystackClient implements PaystackClient {
  constructor(
    private secret: string,
    private fetchFn: typeof fetch = fetch,
  ) {}
  private headers() {
    if (!this.secret) throw new Error("PAYSTACK_SECRET_KEY is not configured");
    return { authorization: `Bearer ${this.secret}`, "content-type": "application/json" };
  }
  async initialize(i: Parameters<PaystackClient["initialize"]>[0]) {
    const res = await this.fetchFn("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ email: i.email, amount: i.amountKobo, currency: i.currency, reference: i.reference, callback_url: i.callbackUrl }),
    });
    const json = (await res.json()) as { status: boolean; data?: { authorization_url: string } };
    if (!res.ok || !json.status || !json.data) throw new Error("Paystack could not start the payment");
    return { authorizationUrl: json.data.authorization_url };
  }
  async verify(reference: string): Promise<PaystackVerification> {
    const res = await this.fetchFn(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: this.headers() });
    const json = (await res.json()) as {
      status: boolean;
      data?: { status: PaystackVerification["status"]; amount: number; currency: string; reference: string; customer?: { email?: string } };
    };
    if (!res.ok || !json.status || !json.data) throw new Error("Paystack could not verify the payment");
    const d = json.data;
    return { status: d.status, amountKobo: d.amount, currency: d.currency, reference: d.reference, email: (d.customer?.email ?? "").toLowerCase() };
  }
}

/** In-memory adapter for automated tests: tests decide what "Paystack" reports. */
export class TestPaystackClient implements PaystackClient {
  results = new Map<string, PaystackVerification>();
  constructor(private cfg: Config) {}
  async initialize(i: Parameters<PaystackClient["initialize"]>[0]) {
    this.results.set(i.reference, { status: "pending", amountKobo: i.amountKobo, currency: i.currency, email: i.email, reference: i.reference });
    return { authorizationUrl: `${this.cfg.API_PUBLIC_URL}/api/test/paystack/pay?reference=${i.reference}` };
  }
  async verify(reference: string) {
    const r = this.results.get(reference);
    if (!r) throw new Error("Unknown reference");
    return r;
  }
}

/* --------------------------------------------------------------- Sheets */

export interface SheetsClient {
  appendRow(tab: string, values: (string | number)[]): Promise<void>;
}

export class TestSheetsClient implements SheetsClient {
  rows: { tab: string; values: (string | number)[] }[] = [];
  failNext = 0;
  async appendRow(tab: string, values: (string | number)[]) {
    if (this.failNext > 0) {
      this.failNext--;
      throw new Error("Sheets unavailable");
    }
    this.rows.push({ tab, values });
  }
}

/** Google Sheets via a service account (JWT bearer flow). Requires a sheet shared with the service account. */
export class GoogleSheetsClient implements SheetsClient {
  private token?: { value: string; exp: number };
  constructor(
    private sheetId: string,
    private credsJson: string,
    private fetchFn: typeof fetch = fetch,
  ) {}
  private async accessToken() {
    if (this.token && this.token.exp > Date.now() + 60_000) return this.token.value;
    const creds = JSON.parse(this.credsJson) as { client_email: string; private_key: string };
    const now = Math.floor(Date.now() / 1000);
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })}`;
    const sig = createSign("RSA-SHA256").update(unsigned).sign(creds.private_key, "base64url");
    const res = await this.fetchFn("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }),
    });
    const json = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!res.ok || !json.access_token) throw new Error("Google token request failed");
    this.token = { value: json.access_token, exp: Date.now() + (json.expires_in ?? 3600) * 1000 };
    return this.token.value;
  }
  async appendRow(tab: string, values: (string | number)[]) {
    const token = await this.accessToken();
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.sheetId}/values/${encodeURIComponent(tab)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
    const res = await this.fetchFn(url, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ values: [values] }),
    });
    if (!res.ok) throw new Error(`Sheets responded ${res.status}`);
  }
}

/* --------------------------------------------------- Certificate renderer */

export type CertificateKind = "PARTICIPATION" | "COMPLETION";
export interface CertificateData {
  kind: CertificateKind;
  studentName: string;
  studentCode: string;
  trackName: string;
  verificationRef: string;
  issuedOn: Date;
  verifyUrl: string;
}
export interface CertificateRenderer {
  render(d: CertificateData): Promise<Buffer>;
}

export function newReference(prefix: string) {
  return `${prefix}-${randomToken(6).replace(/[-_]/g, "").toUpperCase().slice(0, 10)}`;
}
