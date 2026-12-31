import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '../lib/api';
import { formatDate } from '../lib/format';
import { mediaUrl } from '../lib/env';
import { useAuth } from '../context/AuthContext';
import type { Product } from '../data/catalog';
import PhotoViewer from './PhotoViewer';

interface Reply {
  id: string;
  comment: string;
  createdAt: string;
  user: { id: string; name: string };
  children?: Reply[];
}

export interface ApiReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { id: string; name: string };
  variant: { id: string; name: string | null } | null;
  reviewImages?: { id: string; url: string }[];
  likes: number;
  isVerifiedPurchase?: boolean;
  hasUserLiked: boolean;
  reviewReplies?: Reply[];
}

const reviewsKey = (productId: string) => ['reviews', productId] as const;

/** Reviews for a product (null when the store hides them). Only buyers with a delivered order can post. */
function useProductReviews(productId: string) {
  return useQuery({
    queryKey: reviewsKey(productId),
    queryFn: () => api<ApiReview[] | null>(`/reviews/${productId}`),
  });
}

function Stars({ value }: { value: number }) {
  return (
    <span className="stars-given" aria-label={`${value} out of 5 stars`}>
      {'★'.repeat(value)}
      <span className="stars-empty">{'★'.repeat(5 - value)}</span>
    </span>
  );
}

export default function ProductReviews({ product, variantId }: { product: Product; variantId: string }) {
  const reviews = useProductReviews(product.productId);
  const { isLoggedIn, openLoginModal } = useAuth();
  const [writing, setWriting] = useState(false);
  const [viewing, setViewing] = useState<{ photos: string[]; start: number; alt: string } | null>(null);
  const qc = useQueryClient();
  const like = useMutation({
    mutationFn: (id: string) => api(`/reviews/${id}/like`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: reviewsKey(product.productId) }),
  });

  const list = reviews.data ?? [];
  if (reviews.isSuccess && reviews.data === null) return null; // reviews hidden for this product
  const average = list.length ? list.reduce((n, r) => n + r.rating, 0) / list.length : 0;

  return (
    <section className="pdp-reviews-section" id="reviews">
      <div className="pdp-container">
        <div className="reviews-header-row">
          <div>
            <span className="reviews-eyebrow">CUSTOMER VOICES</span>
            <h2 className="reviews-title">Verified Customer Experiences</h2>
            {list.length > 0 && (
              <div className="reviews-score-summary">
                <Stars value={Math.round(average)} />
                <span className="summary-number">{average.toFixed(1)} out of 5</span>
                <span className="summary-count">({list.length} {list.length === 1 ? 'review' : 'reviews'})</span>
              </div>
            )}
          </div>
          <button type="button" className="btn-open-review-modal" onClick={() => (isLoggedIn ? setWriting(true) : openLoginModal('sign-in'))}>
            <span>Write a review</span>
          </button>
        </div>

        {reviews.isPending ? (
          <p className="reviews-empty">Loading reviews…</p>
        ) : list.length === 0 ? (
          <p className="reviews-empty">No reviews yet. Bought this pack? Share how it tasted once it's delivered.</p>
        ) : (
          <div className="reviews-cards-grid">
            {list.map((rev) => (
              <article key={rev.id} className="customer-review-card">
                <div className="review-top-row">
                  <div className="reviewer-info">
                    <span className="reviewer-name">{rev.user.name}</span>
                    {rev.variant?.name && <span className="reviewer-city">{rev.variant.name}</span>}
                  </div>
                  <span className="review-date">{formatDate(rev.createdAt)}</span>
                </div>
                <div className="review-stars-row">
                  <Stars value={rev.rating} />
                  {rev.isVerifiedPurchase && <span className="verified-pill">Verified Purchase</span>}
                </div>
                {rev.comment && <p className="review-comment-text">{rev.comment}</p>}
                {rev.reviewImages && rev.reviewImages.length > 0 && (
                  <div className="review-photo-row">
                    {rev.reviewImages.map((img, i) => (
                      <button
                        key={img.id} type="button" className="review-photo-btn" aria-label={`View photo ${i + 1} from ${rev.user.name}`}
                        onClick={() => setViewing({ photos: rev.reviewImages!.map((x) => mediaUrl(x.url) ?? ''), start: i, alt: `Photo from ${rev.user.name}` })}
                      >
                        <img src={mediaUrl(img.url)} alt="" loading="lazy" />
                        <span aria-hidden="true">View</span>
                      </button>
                    ))}
                  </div>
                )}
                {rev.reviewReplies?.map((reply) => (
                  <div key={reply.id} className="review-reply">
                    <strong>{reply.user.name}</strong> {reply.comment}
                  </div>
                ))}
                <button
                  type="button"
                  className={`review-like-btn ${rev.hasUserLiked ? 'is-active' : ''}`}
                  onClick={() => (isLoggedIn ? like.mutate(rev.id) : openLoginModal('sign-in'))}
                  aria-pressed={rev.hasUserLiked}
                >
                  Helpful{rev.likes > 0 ? ` (${rev.likes})` : ''}
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
      {viewing && <PhotoViewer {...viewing} onClose={() => setViewing(null)} />}
      {writing && <WriteReviewDialog product={product} variantId={variantId} onClose={() => setWriting(false)} />}
    </section>
  );
}

function WriteReviewDialog({ product, variantId, onClose }: { product: Product; variantId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [error, setError] = useState('');
  const create = useMutation({
    mutationFn: () => {
      const form = new FormData();
      form.append('productId', product.productId);
      form.append('variantId', variantId);
      form.append('rating', String(rating));
      if (comment.trim()) form.append('comment', comment.trim());
      images.forEach((f) => form.append('images', f));
      return api('/reviews', { method: 'POST', body: form });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: reviewsKey(product.productId) }),
  });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (images.some((f) => f.size > 5 * 1024 * 1024)) return setError('Each photo must be under 5 MB.');
    try {
      await create.mutateAsync();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="dialog" onSubmit={submit} noValidate>
        <h3 id="review-title">Review {product.name}</h3>
        <p className="dialog-note">Reviews are for verified buyers of this pack size once the order is delivered.</p>
        <div className="star-select-row" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star} star${star > 1 ? 's' : ''}`}
              className={`star-select-btn ${star <= rating ? 'selected' : ''}`}
              onClick={() => setRating(star)}
            >
              ★
            </button>
          ))}
        </div>
        <label className="form-field">
          <span>Your review</span>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={4} maxLength={2000} placeholder="Taste, freshness, crunch, packaging…" />
        </label>
        <label className="form-field">
          <span>Photos (optional, up to 5)</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple capture="environment" onChange={(e) => setImages(Array.from(e.target.files ?? []).slice(0, 5))} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={create.isPending}>{create.isPending ? 'Posting…' : 'Post review'}</button>
        </div>
      </form>
    </div>
  );
}
