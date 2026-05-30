import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { addComment, deleteComment, likeComment } from '../api/api';
import { Link } from 'react-router-dom';
import './CommentSection.css';

const getInitials = (name) => (name ? name.slice(0, 2).toUpperCase() : '?');
const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function CommentSection({ postId, initialComments = [] }) {
  const { user } = useAuth();
  const [comments, setComments] = useState(initialComments);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await addComment(postId, { content: text.trim() });
      setComments((prev) => [...prev, res.data.comment]);
      setText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post comment.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete comment.');
    }
  };

  const handleLike = async (commentId) => {
    const key = `comment_liked_${commentId}`;
    if (localStorage.getItem(key)) {
      alert('You have already marked this comment as helpful.');
      return;
    }
    try {
      const res = await likeComment(commentId);
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === commentId) {
            return {
              ...c,
              likes: {
                ...(c.likes || {}),
                count: res.data.count,
              },
            };
          }
          return c;
        })
      );
      localStorage.setItem(key, 'true');
    } catch (err) {
      console.error('Failed to like comment:', err);
    }
  };

  return (
    <section className="comment-section">
      <h3 className="comment-section__title small-caps">
        Discussion &mdash; {comments.length} Comment{comments.length !== 1 ? 's' : ''}
      </h3>

      {/* Comment Form */}
      {user ? (
        <form className="comment-form" onSubmit={handleSubmit} id="comment-form">
          <div className="comment-form__header small-caps">
            <span>Responding as <strong style={{ color: 'var(--accent)' }}>{user.username}</strong></span>
          </div>
          {error && <p className="form-error">{error}</p>}
          <textarea
            className="form-textarea comment-form__textarea"
            placeholder="Share your response..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            id="comment-input"
          />
          <div className="comment-form__footer">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !text.trim()}
              id="comment-submit-btn"
            >
              {loading ? 'Posting…' : 'Publish Comment'}
            </button>
          </div>
        </form>
      ) : (
        <div className="comment-login-prompt small-caps">
          <p>
            <Link to="/login" className="comment-login-prompt__link">Log in</Link> or{' '}
            <Link to="/register" className="comment-login-prompt__link">register</Link> to join the conversation.
          </p>
        </div>
      )}

      {/* Comment List */}
      {comments.length === 0 ? (
        <div className="empty-state comment-empty-state">
          <p className="small-caps" style={{ margin: 0, color: 'var(--text-meta)' }}>No responses have been posted yet.</p>
        </div>
      ) : (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="comment-item fade-up">
              <div className="comment-item__body">
                <div className="comment-item__header small-caps">
                  <span className="comment-item__author">{c.author?.username}</span>
                  <span className="comment-item__date">{formatDate(c.createdAt)}</span>
                  {user && user.id === c.author?.id && (
                    <button
                      className="comment-item__delete btn btn-danger"
                      onClick={() => handleDelete(c.id)}
                      id={`delete-comment-${c.id}`}
                      style={{ padding: '0.1rem 0.5rem', fontSize: '0.65rem' }}
                    >
                      Delete
                    </button>
                  )}
                </div>
                <p className="comment-item__content">{c.content}</p>
                <div className="comment-item__footer">
                  <button
                    onClick={() => handleLike(c.id)}
                    className={`comment-like-btn ${
                      localStorage.getItem(`comment_liked_${c.id}`) ? 'comment-like-btn--active' : ''
                    }`}
                  >
                    ↑ Helpful <span className="comment-like-count">{c.likes?.count || 0}</span>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
