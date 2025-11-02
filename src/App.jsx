import React, { useEffect, useState, useRef, useCallback } from "react";
import { BrowserRouter as Router, Routes, Route, Link, useParams, useNavigate, Navigate } from "react-router-dom";

/*
  Single-file React app that demonstrates:
  - Fetching a paginated list of photos from Lorem Picsum (https://picsum.photos/)
  - Responsive grid of thumbnails with author names
  - Infinite scroll to load more pages (using IntersectionObserver)
  - Click to navigate to a detail view (/photos/:id) showing full image and metadata
  - Loading and error states
  - TailwindCSS-friendly class names used (no Tailwind imports here)

  How to use this file:
  - Use it as your main App.jsx (or App.tsx adapted) inside a Vite / Create React App project.
  - Install dependencies: react-router-dom
  - Setup Tailwind (optional) or change classes to your preferred CSS.

  Notes about the API:
  - List endpoint: https://picsum.photos/v2/list?page=1&limit=30
  - Individual photo info: https://picsum.photos/id/{id}/info
*/

const API_LIST = (page, limit = 30) => `https://picsum.photos/v2/list?page=${page}&limit=${limit}`;
const API_INFO = (id) => `https://picsum.photos/id/${id}/info`;

function useInfinitePhotos({ startPage = 1, limit = 30 } = {}) {
  const [photos, setPhotos] = useState([]);
  const [page, setPage] = useState(startPage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  const fetchPage = useCallback(async (p) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API_LIST(p, limit));
      if (!res.ok) throw new Error(`List fetch failed: ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("Unexpected data format from API");

      // Picsum returns an empty array when there are no more pages
      setPhotos((prev) => [...prev, ...data]);
      if (data.length < limit) setHasMore(false);
    } catch (err) {
      console.error(err);
      setError(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    // load the first page
    fetchPage(page);
  }, [fetchPage]); // we want first load only; subsequent pages triggered by loadMore

  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;
    const next = page + 1;
    setPage(next);
    fetchPage(next);
  }, [fetchPage, hasMore, loading, page]);

  return { photos, loading, error, hasMore, loadMore };
}

function PhotosList() {
  const { photos, loading, error, hasMore, loadMore } = useInfinitePhotos({ startPage: 1, limit: 30 });
  const observerRef = useRef();
  const loadMoreRef = useRef();

  // IntersectionObserver to trigger loadMore when the sentinel comes into view
  useEffect(() => {
    if (loading) return; // don't attach while loading
    const opts = { root: null, rootMargin: "300px", threshold: 0 };
    observerRef.current = new IntersectionObserver((entries) => {
      const first = entries[0];
      if (first.isIntersecting && hasMore) {
        loadMore();
      }
    }, opts);
    const el = loadMoreRef.current;
    if (el) observerRef.current.observe(el);
    return () => {
      if (observerRef.current && el) observerRef.current.unobserve(el);
    };
  }, [loading, loadMore, hasMore]);

  return (
    <div>
      <header className="header">
        <h1>Picsum Gallery</h1>
      </header>

      <main>
        {error && (
          <div className="error-message" role="alert">Error: {error}</div>
        )}

        <section className="photo-grid">
          {photos.map((p) => (
            <PhotoCard key={p.id} photo={p} />
          ))}
        </section>

        <div ref={loadMoreRef} className="loading-spinner">
          {loading && (
            <div role="status" aria-live="polite">
              <div className="loading-spinner-dot"></div>
              <span className="sr-only">Loading more photos...</span>
            </div>
          )}
          {!hasMore && !loading && (
            <div>— End of list —</div>
          )}
        </div>
      </main>
    </div>
  );
}

function PhotoCard({ photo }) {
  const thumbUrl = `https://picsum.photos/id/${photo.id}/300/200`;
  return (
    <Link 
      to={`/photos/${photo.id}`} 
      className="photo-card"
      aria-label={`View details of photo by ${photo.author}`}
    >
      <img
        src={thumbUrl}
        alt={`Photo by ${photo.author}`}
        loading="lazy"
      />
      <div className="photo-card-info">
        <p title={photo.author}>{photo.author}</p>
      </div>
    </Link>
  );
}

function PhotoDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(API_INFO(id));
        if (!res.ok) throw new Error(`Failed to fetch photo ${id}: ${res.status}`);
        const data = await res.json();
        if (!cancelled) setPhoto(data);
      } catch (err) {
        console.error(err);
        if (!cancelled) setError(err.message || String(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id]);

  return (
    <div className="photo-detail">
      <button onClick={() => navigate(-1)} className="back-button">← Back</button>

      {loading && <div className="loading-spinner">Loading photo...</div>}
      {error && <div className="error-message">Error: {error}</div>}

      {photo && (
        <article className="photo-card">
          <h2>{photo.author ? `Photo by ${photo.author}` : 'Untitled'}</h2>

          <div className="photo-wrapper">
            {/* Use a more reasonable size (1200px wide) for detail view */}
            <img 
              src={`https://picsum.photos/id/${photo.id}/1200/800`} 
              alt={`By ${photo.author}`}
              loading="lazy"
            />
            <div className="photo-actions">
              <a 
                href={photo.download_url} 
                target="_blank" 
                rel="noreferrer"
                className="view-original-btn"
                title="View original size image"
              >
                View Original ({photo.width} × {photo.height})
              </a>
            </div>
          </div>

          <div className="photo-card-info">
            <p><strong>Author:</strong> {photo.author || 'Unknown'}</p>
            <p><strong>ID:</strong> {photo.id}</p>
            <p><strong>Original Dimensions:</strong> {photo.width} × {photo.height}</p>
            <p><strong>URL:</strong> <a href={photo.url} target="_blank" rel="noreferrer">Open on Picsum</a></p>
            <p><strong>Description:</strong> {photo.author ? `A photo by ${photo.author} from Lorem Picsum.` : 'No description available.'}</p>
          </div>
        </article>
      )}
    </div>
  );
}

export default function App() {
  // Use basename for GitHub Pages
  return (
    <Router basename="/picsum-photo-gallery">
      <Routes>
        <Route path="/" element={<PhotosList />} />
        <Route path="/photos/:id" element={<PhotoDetail />} />
        {/* fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
