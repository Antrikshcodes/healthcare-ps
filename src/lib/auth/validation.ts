import { z } from "zod";

const email = z
  .string()
  .trim()
  .max(254)
  .pipe(z.email("Enter a valid email address."));
const name = z
  .string()
  .trim()
  .min(1, "Enter your full name.")
  .max(100, "Use at most 100 characters.")
  .regex(/^[^\p{Cc}]+$/u, "Remove control characters.")
  .transform((s) => s.replace(/\s+/g, " "));
const password = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(128, "Use at most 128 characters.")
  .refine((p) => !!p.trim(), "Enter a password.");
const matching = (input: { password: string; confirm: string }) =>
  input.password === input.confirm;
const mismatch = { message: "Passwords must match.", path: ["confirm"] };
export const requestSchema = z.strictObject({ email });
export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, "Enter your password.").max(1024),
});
export const signupSchema = z
  .strictObject({
    email,
    full_name: name,
    password,
    confirm: z.string(),
    terms: z.literal("on", {
      error: "Please accept the demo terms and privacy notice.",
    }),
  })
  .refine(matching, mismatch);
export const passwordSchema = z
  .strictObject({ password, confirm: z.string() })
  .refine(matching, mismatch);
const nullable = (schema: z.ZodString | z.ZodType<string>) =>
  z
    .string()
    .trim()
    .pipe(z.union([z.literal(""), schema]))
    .transform((s) => s || null);
export const profileSchema = z.strictObject({
  full_name: name,
  phone: nullable(
    z
      .string()
      .regex(/^\+?[0-9]{7,15}$/, "Use 7–15 digits with an optional leading +."),
  ),
  date_of_birth: nullable(
    z.iso
      .date({ error: "Enter a valid date." })
      .refine(
        (s) => s >= "1900-01-01" && s <= new Date().toISOString().slice(0, 10),
        "Choose a date between 1900 and today.",
      ),
  ),
  gender: nullable(
    z
      .string()
      .max(50)
      .regex(/^[^\p{Cc}]+$/u, "Remove control characters."),
  ),
});
export type Profile = z.output<typeof profileSchema> & {
  user_id: string;
  email: string;
  avatar_url: string | null;
};
