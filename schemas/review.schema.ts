import { z } from "zod";

export const MAX_REVIEW_IMAGES = 5;
export const MAX_IMAGE_MB = 8;

export const reviewSchema = z.object({
  rating: z.number({ error: "Tap a star to rate" }).int().min(1, "Tap a star to rate").max(5),
  title: z.string().trim().max(150, "Keep the title under 150 characters"),
  body: z
    .string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters)")
    .max(5000, "Keep the review under 5000 characters"),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;
