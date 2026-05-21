import { serverFetchPaginated } from '@/src/models/api';
import { replyToReview } from '@/src/controllers/vendor.controller';

interface ReviewRecord {
  id: string; rating: number; title: string | null; body: string | null;
  isVerified: boolean; vendorReply: string | null; createdAt: string;
  customer: { user: { name: string; avatarUrl: string | null } };
  product: { id: string; name: string; slug: string };
}

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} className={`text-sm ${i <= rating ? 'text-amber-400' : 'text-gray-200'}`}>★</span>
      ))}
    </div>
  );
}

export default async function VendorReviewsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const page = searchParams['page'] ?? '1';
  const rating = searchParams['rating'] ?? '';
  const productId = searchParams['productId'] ?? '';

  const params: Record<string, string> = { page, limit: '20' };
  if (rating) params['rating'] = rating;
  if (productId) params['productId'] = productId;

  const { data: reviews, meta } = await serverFetchPaginated<ReviewRecord>(
    `/api/v1/reviews?${new URLSearchParams(params)}`
  ).catch(() => ({ data: [] as ReviewRecord[], meta: { total: 0, page: 1, totalPages: 1, limit: 20, hasMore: false } }));

  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '—';

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Reviews</h1>
        <div className="text-right">
          <p className="text-3xl font-bold text-gray-900">{avgRating}</p>
          <p className="text-xs text-gray-400">{meta.total} reviews</p>
        </div>
      </div>

      {/* Rating filter */}
      <div className="flex gap-1">
        {['', '5', '4', '3', '2', '1'].map(r => (
          <a key={r} href={`/vendor/reviews?rating=${r}`}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
              rating === r ? 'bg-navy text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}>
            {r ? `${r}★` : 'All'}
          </a>
        ))}
      </div>

      <div className="space-y-4">
        {reviews.map(review => (
          <div key={review.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-brand flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {review.customer.user.name[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm">{review.customer.user.name}</p>
                  <p className="text-xs text-gray-400">{review.product.name}</p>
                </div>
              </div>
              <div className="text-right">
                <Stars rating={review.rating} />
                <p className="text-xs text-gray-400 mt-0.5">{new Date(review.createdAt).toLocaleDateString('en-ZA')}</p>
              </div>
            </div>
            {review.title && <p className="font-medium text-gray-900 text-sm mb-1">{review.title}</p>}
            {review.body && <p className="text-gray-600 text-sm">{review.body}</p>}
            {review.isVerified && (
              <span className="inline-block mt-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                Verified Purchase
              </span>
            )}

            {review.vendorReply ? (
              <div className="mt-3 bg-gray-50 rounded-lg p-3">
                <p className="text-xs font-medium text-gray-500 mb-1">Your reply</p>
                <p className="text-sm text-gray-700">{review.vendorReply}</p>
              </div>
            ) : (
              <form action={async (fd: FormData) => {
                'use server';
                const reply = fd.get('reply') as string;
                if (reply?.trim()) await replyToReview(review.id, reply.trim());
              }} className="mt-3 flex gap-2">
                <input name="reply" placeholder="Reply to this review…" required
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                <button type="submit"
                  className="bg-navy text-white text-xs px-3 py-1.5 rounded-lg hover:bg-navy/90 transition font-medium">
                  Reply
                </button>
              </form>
            )}
          </div>
        ))}
        {reviews.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">No reviews yet</div>
        )}
      </div>
    </div>
  );
}
