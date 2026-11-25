import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Check,
  Play,
  Quote,
  Search,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { usePortalStore } from '../lib/portalStore';
import { assetUrl } from '../lib/api';

function getMediaPlayback(url?: string) {
  if (!url) return null;
  const resolved = assetUrl(url);
  const ytMatch = resolved.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch) {
    return { type: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1` };
  }
  const vimeoMatch = resolved.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) {
    return { type: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1` };
  }
  if (
    url.startsWith('/api/media/') ||
    url.startsWith('data:video/') ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(resolved)
  ) {
    return { type: 'video', src: resolved };
  }
  return { type: 'reference', src: resolved };
}

export default function HiddenClientReviewsPage() {
  const navigate = useNavigate();
  const { state, updateReviewStatus, deleteClientReview } = usePortalStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeReview, setActiveReview] = useState<any>(null);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (state.clientReviews || []).filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(r.clientName || '').toLowerCase().includes(q) ||
        String(r.schoolName || '').toLowerCase().includes(q) ||
        String(r.quote || '').toLowerCase().includes(q)
      );
    });
  }, [state.clientReviews, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    const all = state.clientReviews || [];
    return {
      total: all.length,
      approved: all.filter((r) => r.status === 'approved').length,
      pending: all.filter((r) => r.status === 'pending').length,
      rejected: all.filter((r) => r.status === 'rejected').length,
    };
  }, [state.clientReviews]);

  const activeMedia = activeReview ? getMediaPlayback(activeReview.videoUrl) : null;

  const handleBackToDashboard = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('devnix_reviews_vault_unlocked');
    }
    navigate('/super-admin', { state: { initialTab: 'reviews' } });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#12151C]">
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleBackToDashboard}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-[#0077F5] text-xs font-bold text-[#12151C] transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#0077F5]" />
              Back to Dashboard
            </button>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0077F5]">
                Super Admin Hidden Vault · All Client Reviews
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-[#12151C]">
                Complete Client Video Reviews ({counts.total})
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search client, school, or quote..."
                className="pl-8 pr-3.5 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-[#0077F5] w-60"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
              {[
                { key: 'all', label: `All (${counts.total})` },
                { key: 'approved', label: `Approved (${counts.approved})` },
                { key: 'pending', label: `Pending (${counts.pending})` },
                { key: 'rejected', label: `Rejected (${counts.rejected})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    statusFilter === tab.key
                      ? 'bg-white text-[#12151C] shadow-sm'
                      : 'text-gray-600 hover:text-[#12151C]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {state.loading ? (
          <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700 mb-6">
            Loading all client video reviews from MongoDB...
          </div>
        ) : null}

        {filteredReviews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-2">
            <Video className="w-10 h-10 text-gray-300 mx-auto" />
            <div className="text-sm font-bold text-[#12151C]">No client video reviews found</div>
            <p className="text-xs text-gray-500">
              Try another filter or upload new client video reviews from the Super Admin Dashboard.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReviews.map((review) => (
              <div
                key={review.id}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveReview(review)}
                    className="w-full aspect-video bg-[#12151C] relative flex flex-col items-center justify-center text-white group cursor-pointer overflow-hidden"
                  >
                    {review.thumbnail ? (
                      <img
                        src={assetUrl(review.thumbnail)}
                        alt={review.clientName}
                        className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition"
                      />
                    ) : null}
                    <span
                      className={`absolute top-3 right-3 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        review.status === 'approved'
                          ? 'bg-emerald-600 text-white'
                          : review.status === 'pending'
                          ? 'bg-amber-500 text-white'
                          : 'bg-red-600 text-white'
                      }`}
                    >
                      {review.status}
                    </span>
                    <div className="relative z-10 w-12 h-12 rounded-full bg-[#0077F5] group-hover:bg-blue-600 flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-105">
                      <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                    </div>
                    <span className="relative z-10 mt-3 text-xs font-semibold text-gray-200">
                      Play Client Review Video
                    </span>
                  </button>

                  <div className="p-5 space-y-3">
                    <div>
                      <div className="text-sm font-bold text-[#12151C]">{review.clientName}</div>
                      <div className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-[#0077F5] shrink-0" />
                        <span>
                          {review.clientRole ? `${review.clientRole} · ` : ''}
                          {review.schoolName}
                        </span>
                      </div>
                    </div>

                    {review.quote ? (
                      <div className="flex items-start gap-2 text-xs text-gray-700 leading-relaxed">
                        <Quote className="w-4 h-4 text-[#0077F5] shrink-0 mt-0.5" />
                        <p>{review.quote}</p>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveReview(review)}
                    className="text-xs font-bold text-[#0077F5] hover:underline"
                  >
                    Watch Video
                  </button>

                  <div className="flex items-center gap-1.5">
                    {review.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => updateReviewStatus(review.id, 'approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                      >
                        <Check className="w-3 h-3" />
                        Approve
                      </button>
                    )}
                    {review.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => updateReviewStatus(review.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-[11px] font-bold"
                      >
                        <X className="w-3 h-3" />
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteClientReview(review.id)}
                      className="p-1.5 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600 bg-white"
                      aria-label="Delete review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {activeReview && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-gray-200">
            <div className="px-5 py-4 bg-[#12151C] text-white flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{activeReview.clientName}</div>
                <div className="text-xs text-gray-400 truncate">{activeReview.schoolName}</div>
              </div>
              <button
                type="button"
                onClick={() => setActiveReview(null)}
                className="p-1.5 rounded-lg text-gray-300 hover:bg-gray-800 hover:text-white transition"
                aria-label="Close video modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-black aspect-video w-full flex items-center justify-center">
              {activeMedia?.type === 'iframe' ? (
                <iframe
                  src={activeMedia.src}
                  title={`Video review by ${activeReview.clientName}`}
                  className="w-full h-full"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : activeMedia?.type === 'video' ? (
                <video
                  src={activeMedia.src}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center text-white p-8 space-y-2">
                  <Video className="w-10 h-10 text-[#0077F5] mx-auto" />
                  <div className="text-sm font-bold">Video Reference</div>
                  <div className="text-xs font-mono text-gray-300 break-all">
                    {activeReview.videoUrl}
                  </div>
                </div>
              )}
            </div>

            {activeReview.quote ? (
              <div className="p-5 text-sm text-gray-700 bg-white border-t border-gray-100">
                “{activeReview.quote}”
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
