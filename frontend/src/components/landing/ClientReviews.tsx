import { useState } from 'react';
import { Play, X, Video, Building2, Quote } from 'lucide-react';
import { usePortalStore } from '../../lib/portalStore';
import { assetUrl } from '../../lib/api';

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

export default function ClientReviews() {
  const { state } = usePortalStore();
  const [activeReview, setActiveReview] = useState<any>(null);

  const approvedReviews = (state.clientReviews || [])
    .filter((r) => r.status === 'approved')
    .slice(0, 3);

  if (approvedReviews.length === 0) {
    return null;
  }

  const activeMedia = activeReview ? getMediaPlayback(activeReview.videoUrl) : null;

  return (
    <section
      id="client-reviews"
      className="py-16 lg:py-20 bg-gray-50/70 border-t border-gray-200/70 text-[#12151C]"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-3xl mx-auto text-center mb-12 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0077F5]">
            Principal & School Stories
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#12151C]">
            Trusted by School Leaders Across Campuses
          </h2>
          <p className="text-gray-600 text-sm sm:text-base">
            Watch verified video reviews from principals and school administrators using DevNixEdu.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {approvedReviews.map((review) => (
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
                  <div className="relative z-10 w-12 h-12 rounded-full bg-[#0077F5] group-hover:bg-blue-600 flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-105">
                    <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                  </div>
                  <span className="relative z-10 mt-3 text-xs font-semibold text-gray-200">
                    Watch Principal Video Review
                  </span>
                </button>

                <div className="p-6 space-y-3">
                  {review.quote ? (
                    <div className="flex items-start gap-2.5 text-sm text-gray-700 leading-relaxed">
                      <Quote className="w-4 h-4 text-[#0077F5] shrink-0 mt-0.5" />
                      <p>{review.quote}</p>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="px-6 py-4 bg-gray-50/60 border-t border-gray-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#12151C] truncate">
                    {review.clientName}
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-1.5 truncate mt-0.5">
                    <Building2 className="w-3.5 h-3.5 text-[#0077F5] shrink-0" />
                    <span className="truncate">
                      {review.clientRole ? `${review.clientRole} · ` : ''}
                      {review.schoolName}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveReview(review)}
                  className="text-xs font-bold text-[#0077F5] hover:underline shrink-0"
                >
                  Play
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Video Player Modal */}
      {activeReview && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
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
    </section>
  );
}
