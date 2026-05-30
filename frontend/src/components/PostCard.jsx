import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './PostCard.css';

const getInitials = (name) => name ? name.slice(0, 2).toUpperCase() : '?';

const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

const getReadTime = (content) => {
  const wpm = 200;
  const words = content ? content.trim().split(/\s+/).length : 0;
  return `${Math.ceil(words / wpm) || 1} min read`;
};

export default function PostCard({ post, onDelete }) {
  const { user } = useAuth();
  const isAuthor = user && user.id === post.author?.id;

  return (
    <article className="post-card fade-up">
      <div className="post-card__issue small-caps">
        Vol. I, No. {post.id} &nbsp;·&nbsp; {formatDate(post.createdAt)}
      </div>
      
      <Link to={`/posts/${post.id}`} className="post-card__title-link">
        <h2 className="post-card__title">{post.title}</h2>
      </Link>
      
      <p className="post-card__excerpt">
        {post.excerpt || (post.content && post.content.substring(0, 180) + '...')}
      </p>
      
      <div className="post-card__footer">
        <div className="post-card__actions-wrapper">
          {isAuthor && (
            <div className="post-card__actions">
              <Link to={`/edit/${post.id}`} className="btn btn-secondary post-card__action-btn" id={`edit-post-${post.id}`}>
                Edit
              </Link>
              <button onClick={() => onDelete(post.id)} className="btn btn-danger post-card__action-btn" id={`delete-post-${post.id}`}>
                Delete
              </button>
            </div>
          )}
        </div>
        
        <div className="post-card__byline small-caps">
          By <span className="post-card__author-name">{post.author?.username || 'Anonymous'}</span> &nbsp;·&nbsp; {getReadTime(post.content)}
        </div>
      </div>
    </article>
  );
}
