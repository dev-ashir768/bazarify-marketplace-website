import { z } from "zod";

const email = z.string().trim().min(1, "Enter your email").pipe(z.email("Enter a valid email address"));

export const signInSchema = z.object({
  name: z.string(),
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z.object({
  name: z.string().trim().max(100, "Name is too long"),
  email,
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(128, "Password is too long")
    .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Include at least one letter and one number"),
});

export type AuthFormValues = z.infer<typeof signUpSchema>;
