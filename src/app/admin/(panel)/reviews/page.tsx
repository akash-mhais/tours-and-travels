import type { Metadata } from "next";
import { Star } from "lucide-react";
import { ConfirmButton, ToggleSwitch } from "@/components/admin/form";
import { ReviewForm } from "@/components/admin/ReviewForm";
import { ActiveBadge, Disclosure, EmptyState, Notice, PageHeader, Panel } from "@/components/admin/ui";
import { deleteReview, setReviewPublished } from "@/lib/admin/actions/reviews";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Reviews" };

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={14} className={n <= rating ? "fill-amber text-amber" : "text-line"} aria-hidden />
      ))}
    </span>
  );
}

export default async function ReviewsPage() {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");

  const [reviews, packages] = await Promise.all([
    db.review.findMany({ orderBy: { createdAt: "desc" }, include: { package: { select: { title: true } } } }),
    db.package.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
  ]);
  const packageOptions = packages.map((p) => ({ value: p.id, label: p.title }));
  const published = reviews.filter((r) => r.isPublished).length;

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Testimonials you have received from real customers. Nothing is shown on the website until you publish it."
      />
      {!canEdit ? <Notice>You have read-only access to reviews.</Notice> : null}

      {canEdit ? (
        <div className="mb-6">
          <Disclosure summary="Add a review" tone="add" open={reviews.length === 0}>
            <ReviewForm review={null} packages={packageOptions} />
          </Disclosure>
        </div>
      ) : null}

      <Panel
        title={`${reviews.length} review${reviews.length === 1 ? "" : "s"}`}
        description={`${published} published on the website.`}
        padded={false}
      >
        {reviews.length === 0 ? (
          <EmptyState icon={<Star size={20} />} title="No reviews yet">
            When a customer shares feedback, add it here in their own words and publish it.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {reviews.map((review) => (
              <li key={review.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-sm font-semibold text-ink">
                        {review.customerName}
                        {review.customerCity ? <span className="font-normal text-body">, {review.customerCity}</span> : null}
                      </p>
                      <Stars rating={review.rating} />
                    </div>
                    <p className="mt-1.5 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-ink-soft">{review.text}</p>
                    <p className="mt-2 text-xs text-muted">
                      Added {formatDate(review.createdAt)}
                      {review.package ? ` · ${review.package.title}` : " · General review"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {canEdit ? (
                      <>
                        <span className="text-xs text-body">{review.isPublished ? "Published" : "Hidden"}</span>
                        <ToggleSwitch
                          action={setReviewPublished}
                          id={review.id}
                          checked={review.isPublished}
                          label={`Review by ${review.customerName}: published`}
                        />
                      </>
                    ) : (
                      <ActiveBadge active={review.isPublished} on="Published" off="Hidden" />
                    )}
                  </div>
                </div>
                {canEdit ? (
                  <div className="mt-4 space-y-3">
                    <Disclosure summary="Edit this review">
                      <ReviewForm review={review} packages={packageOptions} />
                    </Disclosure>
                    <ConfirmButton
                      action={deleteReview}
                      fields={{ id: review.id }}
                      confirm={`Delete the review by ${review.customerName}?`}
                      confirmLabel="Yes, delete"
                    >
                      Delete
                    </ConfirmButton>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
