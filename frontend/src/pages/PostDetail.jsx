import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getPostById, deletePost, reactToPost } from '../api/api';
import { useAuth } from '../context/AuthContext';
import CommentSection from '../components/CommentSection';
import './PostDetail.css';

const getInitials = (n) => (n ? n.slice(0, 2).toUpperCase() : '?');
const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

export default function PostDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [authorPostCount, setAuthorPostCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Scroll Progress Bar
  const [scrollProgress, setScrollProgress] = useState(0);

  // Table of Contents
  const [toc, setToc] = useState([]);
  const [activeHeading, setActiveHeading] = useState('');

  // Reactions count map
  const [reactions, setReactions] = useState({});

  useEffect(() => {
    setLoading(true);
    getPostById(id)
      .then((res) => {
        setPost(res.data.post);
        setRelatedPosts(res.data.relatedPosts || []);
        setAuthorPostCount(res.data.authorPostCount || 0);

        // Parse reactions
        const map = {};
        if (res.data.post?.reactions) {
          res.data.post.reactions.forEach((r) => {
            map[r.reactionType] = r.count;
          });
        }
        setReactions(map);
      })
      .catch((err) => {
        console.error('Failed to load post details:', err);
        setError('Post not found or failed to load.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Handle Reading Progress Scroll
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const scrolled = (window.scrollY / totalHeight) * 100;
        setScrollProgress(scrolled);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Parse Table of Contents headings from content
  useEffect(() => {
    if (post && post.content) {
      const paragraphs = post.content.split('\n').map((p) => p.trim()).filter(Boolean);
      const headings = [];
      paragraphs.forEach((para, idx) => {
        if (para.startsWith('##')) {
          const text = para.substring(2).trim();
          headings.push({ text, slug: `heading-${idx}` });
        }
      });
      setToc(headings);
    }
  }, [post]);

  // Scroll spy active heading highlighting
  useEffect(() => {
    if (toc.length === 0) return;
    const handleScrollSpy = () => {
      let currentActive = '';
      for (const item of toc) {
        const el = document.getElementById(item.slug);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140) {
            currentActive = item.slug;
          }
        }
      }
      if (currentActive) {
        setActiveHeading(currentActive);
      } else if (toc[0]) {
        setActiveHeading(toc[0].slug);
      }
    };
    window.addEventListener('scroll', handleScrollSpy);
    handleScrollSpy(); // check once on load
    return () => window.removeEventListener('scroll', handleScrollSpy);
  }, [toc]);

  const scrollToHeading = (slug) => {
    const el = document.getElementById(slug);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post permanently?')) return;
    try {
      await deletePost(id);
      navigate('/');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete post.');
    }
  };

  const handleReact = async (type) => {
    const key = `reacted_${id}_${type}`;
    if (localStorage.getItem(key)) {
      alert('You have already shared your reflection for this reaction type.');
      return;
    }
    try {
      await reactToPost(id, type);
      setReactions((prev) => ({
        ...prev,
        [type]: (prev[type] || 0) + 1,
      }));
      localStorage.setItem(key, 'true');
    } catch (err) {
      console.error('React error:', err);
    }
  };

  if (loading)
    return (
      <div className="spinner-wrapper" style={{ paddingTop: '8rem' }}>
        <div className="spinner" />
      </div>
    );

  if (error)
    return (
      <div className="page-wrapper container empty-state">
        <h3>{error}</h3>
        <Link to="/" className="btn btn-secondary" style={{ marginTop: '1rem' }}>
          ← Back Home
        </Link>
      </div>
    );

  const isAuthor = user && post.author && user.id === post.author.id;

  const reactionOptions = [
    { type: 'resonated', label: '✦ Resonated' },
    { type: 'moving', label: '🕯 Moving' },
    { type: 'thought', label: '◎ Thought-provoking' },
    { type: 'beautiful', label: '❧ Beautifully written' },
  ];

  return (
    <div className="post-detail page-wrapper">
      {/* 1. Reading Progress Bar */}
      <div className="scroll-progress" style={{ width: `${scrollProgress}%` }} />

      <div className="container">
        {/* Main Grid Wrapper for TOC */}
        <div className={`post-detail__layout ${toc.length > 0 ? 'post-detail__layout--has-toc' : 'post-detail__layout--no-toc'}`}>
          <article className="post-detail__article fade-up">
            {/* Breadcrumb */}
            <Link to="/" className="post-detail__back small-caps">
              ← Back to Journal
            </Link>

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="post-detail__tags">
                {post.tags.map((t) => (
                  <span key={t} className="post-tag small-caps">
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* Centered Typography Hero */}
            <header className="post-detail__header">
              <h1 className="post-detail__title">{post.title}</h1>
              <div className="post-detail__meta small-caps">
                <span>
                  By <strong className="post-detail__author-name">{post.author?.username}</strong>
                </span>
                <span className="post-detail__separator">·</span>
                <span>{formatDate(post.createdAt)}</span>
                <span className="post-detail__separator">·</span>
                <span>{post.read_time || 1} min read</span>
              </div>

              {isAuthor && (
                <div className="post-detail__author-actions">
                  <Link to={`/edit/${post.id}`} className="btn btn-secondary" id="detail-edit-btn">
                    Edit Post
                  </Link>
                  <button onClick={handleDelete} className="btn btn-danger" id="detail-delete-btn">
                    Delete
                  </button>
                </div>
              )}
            </header>

            <div className="divider" />

            {/* Elegant cover plate frame */}
            {post.coverImage && (
              <div className="post-detail__cover-container">
                <img src={post.coverImage} alt={post.title} className="post-detail__cover-img" />
              </div>
            )}

            {/* Content with drop cap and pull quote support */}
            <div className="post-detail__content">
              {post.content
                .split('\n')
                .map((p) => p.trim())
                .filter(Boolean)
                .map((para, i) => {
                  const isFirst = i === 0;

                  // Markdown subheadings (##) support
                  if (para.startsWith('##')) {
                    const text = para.substring(2).trim();
                    return (
                      <h2 key={i} id={`heading-${i}`} className="post-detail__heading">
                        {text}
                      </h2>
                    );
                  }

                  // Pull quotes starting with '>'
                  const isPullQuote = para.startsWith('>');
                  if (isPullQuote) {
                    return (
                      <blockquote key={i} className="post-detail__pullquote">
                        {para.substring(1).trim()}
                      </blockquote>
                    );
                  }

                  return (
                    <p key={i} className={isFirst ? 'drop-cap' : ''}>
                      {para}
                    </p>
                  );
                })}
            </div>

            {/* 7. Custom Author Bio Card */}
            <div className="post-detail__author-card">
              <div className="author-card__avatar">{getInitials(post.author?.username)}</div>
              <div className="author-card__info">
                <h3 className="author-card__name">{post.author?.username}</h3>
                <p className="author-card__bio">
                  {post.author?.bio || 'A thoughtful observer and contributor to the Inkwell journal.'}
                </p>
                <div className="author-card__meta small-caps">
                  <span>
                    {authorPostCount} {authorPostCount === 1 ? 'entry' : 'entries'} published
                  </span>
                  <Link to={`/?author=${encodeURIComponent(post.author?.username || '')}`} className="author-card__link">
                    See all posts →
                  </Link>
                </div>
              </div>
            </div>

            {/* 3. LocalStorage Deduplicated Post Reactions */}
            <div className="post-reactions">
              <div className="reactions-title small-caps">Share Your Reflection</div>
              <div className="reactions-row">
                {reactionOptions.map((opt) => {
                  const hasReacted = !!localStorage.getItem(`reacted_${id}_${opt.type}`);
                  return (
                    <button
                      key={opt.type}
                      onClick={() => handleReact(opt.type)}
                      className={`reaction-btn ${hasReacted ? 'reaction-btn--active' : ''}`}
                    >
                      <span>{opt.label}</span>
                      <span className="reaction-count">{reactions[opt.type] || 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divider" />

            {/* 6. Tag-based Related Posts */}
            {relatedPosts.length > 0 && (
              <div className="related-posts">
                <div className="ornament">
                  <span className="small-caps">Related Readings</span>
                </div>
                <div className="related-posts__grid">
                  {relatedPosts.map((rp) => (
                    <div key={rp.id} className="related-post-card">
                      <Link to={`/posts/${rp.id}`} className="related-post-card__title">
                        {rp.title}
                      </Link>
                      <div className="related-post-card__meta small-caps">
                        <span>By {rp.author?.username || 'Anonymous'}</span>
                        <span>{rp.read_time || 1} min read</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="divider" />
              </div>
            )}

            {/* Comments Section */}
            <CommentSection postId={post.id} initialComments={post.comments || []} />
          </article>

          {/* 4. Table of Contents sticky panel */}
          {toc.length > 0 && (
            <aside className="post-detail__toc-panel">
              <div className="toc-sticky-box">
                <h4 className="toc-title small-caps">Table of Contents</h4>
                <ul className="toc-list">
                  {toc.map((item) => (
                    <li
                      key={item.slug}
                      className={`toc-item ${activeHeading === item.slug ? 'toc-item--active' : ''}`}
                    >
                      <button onClick={() => scrollToHeading(item.slug)} className="toc-link">
                        {item.text}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
