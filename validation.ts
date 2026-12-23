import { z } from "zod";
export const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(40),
  email: z.string().email().optional().or(z.literal("")),
  accountType: z.enum(["REPORTER", "PARTNER"]),
  notifyEmail: z.boolean().default(false),
  orgName: z.string().trim().optional(),
  orgWebsite: z.string().url().optional().or(z.literal("")),
  orgType: z.enum(["marketplace", "wallet", "security team", "other"]).optional(),
  useCase: z.string().max(300).optional()
}).superRefine((v, ctx) => {
  if (v.accountType === "PARTNER") {
    if (!v.email) ctx.addIssue({ code: "custom", path: ["email"], message: "Email is required for partners" });
    if (!v.orgName) ctx.addIssue({ code: "custom", path: ["orgName"], message: "Organization name is required" });
    if (!v.orgWebsite) ctx.addIssue({ code: "custom", path: ["orgWebsite"], message: "Organization website is required" });
    if (!v.orgType) ctx.addIssue({ code: "custom", path: ["orgType"], message: "Organization type is required" });
  }
});
