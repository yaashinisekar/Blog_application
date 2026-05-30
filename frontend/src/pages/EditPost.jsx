import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPostById, updatePost } from '../api/api';
import { useAuth } from '../context/AuthContext';
import './PostForm.css';

export default function EditPost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState({ title: '', content: '', excerpt: '', coverImage: '', tags: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  // Autosave and Restore States
  const [saveStatus, setSaveStatus] = useState('');
  const [hasLocalDraft, setHasLocalDraft] = useState(false);
  const [draftTimeStr, setDraftTimeStr] = useState('');

  useEffect(() => {
    getPostById(id)
      .then((res) => {
        const p = res.data.post;
        if (user && p.author?.id !== user.id) {
          navigate(`/posts/${id}`);
          return;
        }
        
        const initialForm = {
          title: p.title || '',
          content: p.content || '',
          excerpt: p.excerpt || '',
          coverImage: p.coverImage || '',
          tags: Array.isArray(p.tags) ? p.tags.join(', ') : '',
        };
        setForm(initialForm);

        // Check if a local draft exists and is newer than server save time
        const savedDraft = localStorage.getItem(`inkwell_edit_draft_${id}`);
        const savedTime = localStorage.getItem(`inkwell_edit_draft_${id}_time`);
        if (savedDraft && savedTime) {
          const serverTime = new Date(p.updatedAt).getTime();
          if (Number(savedTime) > serverTime) {
            setHasLocalDraft(true);
            setDraftTimeStr(new Date(Number(savedTime)).toLocaleString());
          }
        }
      })
      .catch(() => setError('Failed to load post.'))
      .finally(() => setFetching(false));
  }, [id, user, navigate]);

  // Autosave loop every 30 seconds
  useEffect(() => {
    if (fetching) return;
    const interval = setInterval(() => {
      localStorage.setItem(`inkwell_edit_draft_${id}`, JSON.stringify(form));
      const now = Date.now();
      localStorage.setItem(`inkwell_edit_draft_${id}_time`, String(now));
      const timeStr = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setSaveStatus(`Draft saved at ${timeStr}`);
    }, 30000);

    return () => clearInterval(interval);
  }, [form, id, fetching]);

  const restoreDraft = () => {
    const savedDraft = localStorage.getItem(`inkwell_edit_draft_${id}`);
    if (savedDraft) {
      setForm(JSON.parse(savedDraft));
      setHasLocalDraft(false);
      setSaveStatus('Draft restored.');
    }
  };

  const discardDraft = () => {
    localStorage.removeItem(`inkwell_edit_draft_${id}`);
    localStorage.removeItem(`inkwell_edit_draft_${id}_time`);
    setHasLocalDraft(false);
    setSaveStatus('Draft discarded.');
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.content.trim()) {
      setError('Title and content are required.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        ...form,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };
      await updatePost(id, payload);
      // Clear autosave draft on successful publish
      localStorage.removeItem(`inkwell_edit_draft_${id}`);
      localStorage.removeItem(`inkwell_edit_draft_${id}_time`);
      navigate(`/posts/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update post.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching)
    return (
      <div className="spinner-wrapper" style={{ paddingTop: '8rem' }}>
        <div className="spinner" />
      </div>
    );

  return (
    <div className="post-form-page page-wrapper">
      {/* 5. Draft restore banner (full width) */}
      {hasLocalDraft && (
        <div className="draft-banner draft-banner--full-width">
          <div className="container draft-banner__inner">
            <span>You have an unsaved draft from {draftTimeStr} &mdash; restore it?</span>
            <div className="draft-banner__actions">
              <button type="button" onClick={restoreDraft} className="btn btn-secondary small-caps">
                Restore
              </button>
              <button type="button" onClick={discardDraft} className="btn btn-danger small-caps">
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="container">
        <div className="post-form-card fade-up">
          <div className="post-form-card__header">
            <h1 className="post-form-card__title">✏ Edit Post</h1>
            <p className="post-form-card__subtitle">Update your post and republish.</p>
          </div>

          {error && <p className="form-error">{error}</p>}

          <form onSubmit={handleSubmit} className="post-form" id="edit-post-form">
            <div className="form-group">
              <label className="form-label" htmlFor="edit-title">Title *</label>
              <input
                id="edit-title"
                name="title"
                type="text"
                className="form-input post-form__title-input"
                value={form.title}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-excerpt">Short Excerpt</label>
              <input
                id="edit-excerpt"
                name="excerpt"
                type="text"
                className="form-input"
                value={form.excerpt}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-cover">Cover Image URL</label>
              <input
                id="edit-cover"
                name="coverImage"
                type="url"
                className="form-input"
                value={form.coverImage}
                onChange={handleChange}
              />
              {form.coverImage && (
                <div className="post-form__image-preview">
                  <img src={form.coverImage} alt="Cover preview" onError={(e) => e.target.style.display = 'none'} />
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-tags">Tags</label>
              <input
                id="edit-tags"
                name="tags"
                type="text"
                className="form-input"
                placeholder="technology, design (comma-separated)"
                value={form.tags}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-content">Content *</label>
              <textarea
                id="edit-content"
                name="content"
                className="form-textarea post-form__content"
                placeholder="Begin writing…"
                value={form.content}
                onChange={handleChange}
                required
                rows={18}
              />
            </div>

            {/* 5. Subtle autosave status indicator */}
            {saveStatus && <p className="save-status small-caps">{saveStatus}</p>}

            <div className="post-form__actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate(`/posts/${id}`)}
                id="edit-post-cancel"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                id="edit-post-submit"
              >
                {loading ? 'Saving…' : '💾 Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
