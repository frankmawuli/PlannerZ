import { z } from "zod";

export const MIN_AGE = 13;

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Tell us your full name")
      .max(100, "That name is a bit long"),
    email,
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(128, "Keep it under 128 characters")
      .regex(/[a-zA-Z]/, "Add at least one letter")
      .regex(/[0-9]/, "Add at least one number"),
    confirmPassword: z.string(),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick your date of birth")
      .refine((v) => !Number.isNaN(Date.parse(v)), "That date doesn't look right")
      .refine((v) => new Date(v) <= new Date(), "Birthdays can't be in the future")
      .refine((v) => new Date(v) >= new Date("1900-01-01"), "That date doesn't look right")
      .refine((v) => yearsSince(new Date(v)) >= MIN_AGE, `You need to be at least ${MIN_AGE} to sign up`),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });

function yearsSince(dob: Date): number {
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < dob.getUTCMonth() ||
    (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export type AuthFormState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Partial<Record<string, string>>;
};
