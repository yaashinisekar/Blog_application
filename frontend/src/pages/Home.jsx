import { useState, useEffect } from 'react';
import api from '../api/api';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Home.css';

const CATEGORY_COLORS = {
  'LIFESTYLE': { bg: '#FBEAF0', text: '#993556' },
  'TRAVEL': { bg: '#E1F5EE', text: '#0F6E56' },
  'TECHNOLOGY': { bg: '#E6F1FB', text: '#185FA5' },
  'PRODUCTIVITY': { bg: '#FAEEDA', text: '#854F0B' },
  'CULTURE': { bg: '#EEEDFE', text: '#534AB7' },
  'FICTION': { bg: '#FAECE7', text: '#993C1D' },
  'PERSONAL GROWTH': { bg: '#EAF3DE', text: '#3B6D11' }
};

const getCategoryColors = (tag) => {
  const key = (tag || '').toUpperCase();
  return CATEGORY_COLORS[key] || { bg: '#E8DFD0', text: '#1A1208' };
};

const getInitials = (name) => {
  if (!name) return '??';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { username } = useParams();

  const [dbPosts, setDbPosts] = useState([]);
  const [selectedTag, setSelectedTag] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageErrors, setImageErrors] = useState({});

  useEffect(() => {
    setLoading(true);
    setError('');
    api.get('/posts?published=true&limit=8')
      .then((res) => {
        // Map database tags properly (backend sends array of tags, map to single uppercase category name for filter consistency)
        const formatted = (res.data.posts || []).map(p => {
          const tagsArray = Array.isArray(p.tags) ? p.tags : [];
          return {
            ...p,
            tag: tagsArray[0] ? tagsArray[0].toUpperCase() : 'GENERAL',
            date: new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          };
        });
        setDbPosts(formatted);
      })
      .catch((err) => {
        console.error('Failed to load posts from server:', err);
        setError('Failed to load journal entries. Please try refreshing the page.');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleImageError = (postId) => {
    setImageErrors(prev => ({ ...prev, [postId]: true }));
  };

  // Filter posts based on selectedTag pill and profile username parameter
  const filteredPosts = dbPosts.filter(p => {
    // 1. Author Profile Filter (URL param)
    if (username && (p.author?.username || '').toLowerCase() !== username.toLowerCase()) {
      return false;
    }
    // 2. Client Side Tag Filter (Pill filter)
    if (selectedTag === 'All') return true;
    const postTags = Array.isArray(p.tags) ? p.tags : [p.tag];
    return postTags.some(t => t.toUpperCase() === selectedTag.toUpperCase());
  });

  // Latest Articles: showing up to 8 posts returned from the API query
  const latestArticles = filteredPosts.slice(0, 8);

  // Group by category for dynamic category rows
  const categoryGroups = {};
  filteredPosts.forEach(post => {
    const cat = (post.tag || 'GENERAL').toUpperCase();
    if (!categoryGroups[cat]) categoryGroups[cat] = [];
    categoryGroups[cat].push(post);
  });

  // Keep categories with 2+ posts
  const categoriesWithMultiplePosts = Object.keys(categoryGroups).filter(cat => {
    return categoryGroups[cat].length >= 2;
  });

  // Aggregate writers dynamically from the loaded database posts
  const authorMap = {};
  dbPosts.forEach(post => {
    const authorName = post.author?.username || 'Anonymous';
    if (!authorMap[authorName]) {
      authorMap[authorName] = { name: authorName, count: 0 };
    }
    authorMap[authorName].count += 1;
  });
  const writersList = Object.values(authorMap);

  // Render a Single Post Card (reused in Tier 1 Grid and Category Rows)
  const renderCard = (post, isScrollRow = false) => {
    const colors = getCategoryColors(post.tag);
    const cardClass = isScrollRow ? 'post-card post-card--snap' : 'post-card';
    const linkPath = `/posts/${post.id}`;
    const authorName = post.author?.username || 'Anonymous';

    return (
      <Link key={post.id} to={linkPath} className={cardClass} style={{ textDecoration: 'none', color: 'inherit' }}>
        {/* Cover image at the top */}
        <div className="post-card__image-container">
          {post.coverImage && !imageErrors[post.id] ? (
            <img 
              src={post.coverImage} 
              alt={post.title} 
              className="post-card__img" 
              onError={() => handleImageError(post.id)}
            />
          ) : (
            <div className="post-card__img-placeholder">
              <span className="small-caps">{post.tag || 'GENERAL'}</span>
            </div>
          )}
        </div>

        {/* Card Body */}
        <div className="post-card__body">
          <div className="post-card__badge-row">
            <span 
              className="post-card__badge" 
              style={{ backgroundColor: colors.bg, color: colors.text }}
            >
              {post.tag || 'GENERAL'}
            </span>
          </div>

          <h3 className="post-card__title">{post.title}</h3>

          <p className="post-card__excerpt">{post.excerpt}</p>

          <div className="post-card__footer">
            <div className="post-card__author-avatar">
              {getInitials(authorName)}
            </div>
            <div className="post-card__author-meta small-caps">
              <span 
                className="post-card__author-name" 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  navigate(`/profile/${authorName}`);
                }}
                style={{ cursor: 'pointer' }}
              >
                {authorName}
              </span>
              <span className="post-card__dot">·</span>
              <span className="post-card__date">{post.date || 'Recently'}</span>
              {post.read_time && (
                <>
                  <span className="post-card__dot">·</span>
                  <span className="post-card__readtime">{post.read_time} min read</span>
                </>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div className="home-redesign">
      {/* 2. Masthead Cover Section */}
      <header className="masthead-cover fade-up">
        <div className="container">
          <h1 className="masthead-cover__title">Inkwell</h1>
          <p className="masthead-cover__tagline">A journal of quiet observation, literature, and culture</p>

          <div className="masthead-cover__buttons">
            {user ? (
              <Link to="/create" className="btn btn-primary btn--subscribe small-caps">
                Write an Entry
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn--subscribe small-caps">
                  Subscribe
                </Link>
                <Link to="/login" className="btn btn-secondary btn--signin small-caps">
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Author Profile Header Filter view */}
      {username && (
        <div className="profile-filter-header container fade-up">
          <div className="profile-filter-card">
            <h2>Entries by {username}</h2>
            <Link to="/explore" className="btn btn-secondary small-caps btn--clear-filter">
              Show All Articles
            </Link>
          </div>
        </div>
      )}

      {/* 3. Horizontal Tag Filter Bar */}
      <section className="filters-row fade-up">
        <div className="container">
          <div className="tag-filter-bar">
            {['All', 'Essays', 'Culture', 'Technology', 'Fiction', 'Travel', 'Lifestyle', 'Personal Growth'].map(tag => (
              <button
                key={tag}
                className={`tag-pill ${selectedTag.toLowerCase() === tag.toLowerCase() ? 'tag-pill--active' : ''}`}
                onClick={() => setSelectedTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Latest Articles section */}
      <section className="latest-section container fade-up">
        <div className="section-header-row">
          <h2 className="latest-section__heading">
            {username ? `${username}'s Latest` : 'Latest Articles'}
          </h2>
          <Link to="/explore" className="latest-section__view-all small-caps">
            View All Articles &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="latest-grid">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : filteredPosts.length === 0 ? (
          <div className="empty-state">
            <h3>No posts yet — be the first to write.</h3>
          </div>
        ) : (
          <div className="latest-grid">
            {latestArticles.map(post => renderCard(post))}
          </div>
        )}
      </section>

      {/* 5. Full-width separator rule */}
      <div className="full-width-rule" />

      {/* 6. Category Rows */}
      {selectedTag === 'All' && !username && categoriesWithMultiplePosts.map(cat => {
        const postsInCat = categoryGroups[cat] || [];
        return (
          <section key={cat} className="category-row-section container fade-up">
            <div className="category-row-header">
              <span className="category-row-title">{cat}</span>
              <div className="category-row-line" />
              <span className="category-row-count small-caps">
                {postsInCat.length} {postsInCat.length === 1 ? 'article' : 'articles'}
              </span>
            </div>

            <div className="category-scroll-container">
              {postsInCat.slice(0, 6).map(post => renderCard(post, true))}
              {postsInCat.length > 6 && (
                <div className="category-scroll-more-card">
                  <Link to="/explore" className="category-scroll-more-link small-caps">
                    See more in {cat} &rarr;
                  </Link>
                </div>
              )}
            </div>
          </section>
        );
      })}

      {/* 7. From our Writers Strip */}
      {writersList.length > 0 && !username && (
        <section className="writers-strip-section container fade-up">
          <div className="writers-strip-header small-caps">From our Writers</div>
          <div className="writers-strip">
            {writersList.map(writer => (
              <div key={writer.name} className="writer-strip-card">
                <div className="writer-strip-card__avatar">{getInitials(writer.name)}</div>
                <div className="writer-strip-card__info">
                  <h4 className="writer-strip-card__name">{writer.name}</h4>
                  <p className="writer-strip-card__count">{writer.count} {writer.count === 1 ? 'article' : 'articles'}</p>
                </div>
                <Link to={`/profile/${encodeURIComponent(writer.name)}`} className="writer-strip-card__link small-caps">
                  Read &rarr;
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8. Footer */}
      <footer className="footer-section">
        <div className="container">
          <div className="footer-line" />
          <h2 className="footer-section__logo">Inkwell</h2>
          <p className="footer-section__tagline">A journal of quiet observation, literature, and culture</p>
          <div className="footer-section__copyright small-caps">
            &copy; {new Date().getFullYear()} Inkwell. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
