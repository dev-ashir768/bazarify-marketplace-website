"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2Icon, ImagePlusIcon, XIcon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { routes } from "@/config/routes";
import { useAccount } from "@/features/account/hooks";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { MAX_IMAGE_MB, MAX_REVIEW_IMAGES, type ReviewFormValues, reviewSchema } from "@/schemas/review.schema";
import {
  deleteReview,
  deleteReviewImage,
  getMyReview,
  submitReview,
  updateReview,
  uploadReviewImage,
  type MyReview,
} from "@/services/review.service";

function Thumb({ file }: { file: File }) {
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="size-full object-cover" />;
}

const LABELS = ["Terrible", "Poor", "Okay", "Good", "Excellent"];

export function WriteReview({ productId, className }: { productId: string; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAccount();
  const qc = useQueryClient();
  const key = ["account", "review", productId] as const;
  const { data: mine } = useQuery({ queryKey: key, queryFn: () => getMyReview(productId), enabled: !!user, retry: false });
  const editing = !!mine;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [removed, setRemoved] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [result, setResult] = useState<"saved" | "deleted" | null>(null);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<MyReview | null>(null);
  const [uploadFailed, setUploadFailed] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const kept = mine?.images.filter((i) => !removed.includes(i.id)) ?? [];
  const existing = kept.length;

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    mode: "onTouched",
    defaultValues: { title: "", body: "" },
  });
  const rating = useWatch({ control, name: "rating" }) ?? 0;
  const shown = hover || rating;

  const start = () => {
    if (user === undefined) return;
    if (user === null) return router.push(routes.login(pathname));
    setDone(null);
    setResult(null);
    setError(null);
    setConfirmDelete(false);
    setFiles([]);
    setRemoved([]);
    setFileError(null);
    reset(mine ? { rating: mine.rating, title: mine.title ?? "", body: mine.body } : { title: "", body: "" });
    setOpen(true);
  };

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setFileError(null);
    const next = [...files];
    for (const f of Array.from(list)) {
      if (!f.type.startsWith("image/")) setFileError("Only image files can be added.");
      else if (f.size > MAX_IMAGE_MB * 1024 * 1024) setFileError(`Each photo must be under ${MAX_IMAGE_MB} MB.`);
      else if (next.length + existing >= MAX_REVIEW_IMAGES) setFileError(`You can add up to ${MAX_REVIEW_IMAGES} photos.`);
      else next.push(f);
    }
    setFiles(next);
    if (picker.current) picker.current.value = "";
  };

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      const review = mine ? await updateReview(mine.id, values) : await submitReview(productId, values);
      let failed = false;
      for (const id of removed) {
        try {
          await deleteReviewImage(review.id, id);
        } catch {
          failed = true;
        }
      }
      for (const file of files) {
        try {
          await uploadReviewImage(review.id, file);
        } catch {
          failed = true;
        }
      }
      setUploadFailed(failed);
      setDone(review);
      setResult("saved");
      setFiles([]);
      setRemoved([]);
      qc.setQueryData(key, review);
      void qc.invalidateQueries({ queryKey: key });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return router.push(routes.login(pathname));
      setError(err instanceof ApiError && err.status < 500 ? err.message : "Something went wrong. Please try again.");
    }
  });

  const onDelete = async () => {
    if (!mine) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteReview(mine.id);
      qc.setQueryData(key, null);
      setDone(mine);
      setResult("deleted");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError && err.status < 500 ? err.message : "Something went wrong. Please try again.");
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        className={cn(
          "inline-flex h-14.5 shrink-0 items-center justify-center rounded-md bg-surface px-5 text-base font-medium text-ink transition-colors hover:bg-surface/70 md:rounded-lg",
          className,
        )}
      >
        {editing ? "Edit your review" : "Write a Review"}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          {done ? (
            <div className="grid justify-items-center gap-3 py-6 text-center">
              <CheckCircle2Icon className="size-12 text-brand" />
              <DialogTitle className="text-xl font-semibold text-ink">
                {result === "deleted" ? "Review deleted" : editing && done.edited_at ? "Review updated" : "Thanks for your review!"}
              </DialogTitle>
              <DialogDescription className="text-sm text-ink-muted">
                {result === "deleted"
                  ? "Your review has been removed."
                  : done.status === "approved"
                    ? "It will appear on this page shortly."
                    : "It will show up as soon as our team has had a look."}
              </DialogDescription>
              {uploadFailed && (
                <p className="text-xs text-sale">Some photo changes could not be saved, but your review was.</p>
              )}
              <Button onClick={() => setOpen(false)} className="mt-2 h-12 rounded-md bg-brand px-8 text-white">
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="grid gap-5">
              <DialogHeader>
                <DialogTitle className="text-xl font-semibold text-ink">
                  {editing ? "Edit your review" : "Write a review"}
                </DialogTitle>
                <DialogDescription className="text-sm text-ink-muted">
                  {editing
                    ? "Update your rating or what you wrote."
                    : "Share what you thought. Reviews from buyers are marked as verified."}
                </DialogDescription>
              </DialogHeader>

              {mine && mine.status !== "approved" && (
                <p className="rounded-md bg-surface px-3 py-2 text-xs text-ink-muted">
                  {mine.status === "pending"
                    ? "Your review is waiting for approval. Editing it sends it for a fresh check."
                    : "This review is not visible on the product page."}
                </p>
              )}

              <div>
                <p className="mb-2 text-sm font-medium text-ink">Your rating</p>
                <div className="flex items-center gap-3">
                  <div className="flex" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        aria-label={`${n} star${n > 1 ? "s" : ""}`}
                        onMouseEnter={() => setHover(n)}
                        onClick={() => setValue("rating", n, { shouldValidate: true, shouldDirty: true })}
                        className="p-0.5 text-3xl leading-none transition-transform hover:scale-110"
                      >
                        <span className={n <= shown ? "text-rating" : "text-rating-empty"}>★</span>
                      </button>
                    ))}
                  </div>
                  {shown > 0 && <span className="text-sm text-ink-muted">{LABELS[shown - 1]}</span>}
                </div>
                {errors.rating && <p className="mt-1.5 text-xs text-sale">{errors.rating.message}</p>}
              </div>

              <OutlinedInput label="Title (optional)" maxLength={150} error={errors.title?.message} {...register("title")} />

              <div>
                <div className="group relative pt-2">
                  <textarea
                    id="review-body"
                    rows={5}
                    placeholder="What did you like or dislike? How was the quality?"
                    aria-invalid={errors.body ? true : undefined}
                    className={cn(
                      "w-full resize-none rounded-md border bg-transparent p-4 text-sm text-ink outline-none placeholder:text-ink-muted/60 focus:border-brand",
                      errors.body ? "border-sale" : "border-ink/25",
                    )}
                    {...register("body")}
                  />
                </div>
                {errors.body && <p className="mt-1.5 text-xs text-sale">{errors.body.message}</p>}
              </div>

              <div>
                <div className="flex flex-wrap gap-2">
                  {kept.map((img) => (
                    <div key={img.id} className="relative size-16 overflow-hidden rounded-md bg-surface">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt="Your photo" className="size-full object-cover" />
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() => setRemoved([...removed, img.id])}
                        className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white"
                      >
                        <XIcon className="size-3" />
                      </button>
                    </div>
                  ))}
                  {files.map((f, i) => (
                    <div key={`${f.name}-${i}`} className="relative size-16 overflow-hidden rounded-md bg-surface">
                      <Thumb file={f} />
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() => setFiles(files.filter((_, j) => j !== i))}
                        className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white"
                      >
                        <XIcon className="size-3" />
                      </button>
                    </div>
                  ))}
                  {files.length + existing < MAX_REVIEW_IMAGES && (
                    <button
                      type="button"
                      onClick={() => picker.current?.click()}
                      className="grid size-16 place-items-center rounded-md border border-dashed border-ink/30 text-ink-muted hover:border-brand hover:text-brand"
                      aria-label="Add photos"
                    >
                      <ImagePlusIcon className="size-5" />
                    </button>
                  )}
                </div>
                <input
                  ref={picker}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => addFiles(e.target.files)}
                />
                <p className={cn("mt-1.5 text-xs", fileError ? "text-sale" : "text-ink-muted")}>
                  {fileError ?? `Photos are optional: up to ${MAX_REVIEW_IMAGES} in total, ${MAX_IMAGE_MB} MB each.`}
                </p>
              </div>

              {error && (
                <p role="alert" className="rounded-md bg-sale-soft px-3 py-2 text-sm text-sale">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-12.5 w-full rounded-md bg-brand text-base font-medium text-white"
              >
                {isSubmitting ? "Saving…" : editing ? "Save changes" : "Submit review"}
              </Button>
              {editing &&
                (confirmDelete ? (
                  <div className="flex items-center justify-between gap-3 rounded-md bg-sale-soft px-3 py-2.5 text-sm">
                    <span className="text-sale">Delete this review for good?</span>
                    <span className="flex gap-2">
                      <button type="button" onClick={() => setConfirmDelete(false)} className="font-medium text-ink-muted">
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={onDelete}
                        disabled={deleting}
                        className="font-semibold text-sale disabled:opacity-60"
                      >
                        {deleting ? "Deleting…" : "Yes, delete"}
                      </button>
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-center text-sm font-medium text-sale hover:underline"
                  >
                    Delete review
                  </button>
                ))}
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
