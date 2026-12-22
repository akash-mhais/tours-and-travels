import type { Review } from "@prisma/client";
import { saveReview } from "@/lib/admin/actions/reviews";
import type { Option } from "@/lib/admin/types";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextAreaField, TextField } from "./form";

const RATINGS: Option[] = [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n === 1 ? "" : "s"}` }));

export function ReviewForm({ review, packages }: { review: Review | null; packages: Option[] }) {
  return (
    <ActionForm
      action={saveReview}
      hidden={review ? { id: review.id } : undefined}
      resetOnSuccess={!review}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      aria-label={review ? `Edit review by ${review.customerName}` : "Add a review"}
    >
      <TextField label="Customer name" name="customerName" required maxLength={80} defaultValue={review?.customerName ?? ""} />
      <TextField
        label="City"
        name="customerCity"
        maxLength={80}
        defaultValue={review?.customerCity ?? ""}
        hint="Where the customer is from."
      />
      <SelectField label="Rating" name="rating" options={RATINGS} defaultValue={String(review?.rating ?? 5)} />
      <SelectField
        label="Package"
        name="packageId"
        placeholder="General review"
        options={packages}
        defaultValue={review?.packageId ?? ""}
        hint="Optional. Shows the review on that package's page."
      />
      <TextAreaField
        label="Review"
        name="text"
        rows={4}
        required
        maxLength={1500}
        defaultValue={review?.text ?? ""}
        hint="Type the customer's own words, exactly as they gave them."
        className="col-span-full"
      />
      <CheckboxField
        label="Published"
        name="isPublished"
        defaultChecked={review?.isPublished ?? false}
        hint="Only published reviews appear on the website."
        className="sm:col-span-2"
      />
      <div className="col-span-full">
        <SubmitButton>{review ? "Save review" : "Add review"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
