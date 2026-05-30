import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPost } from '../api/api';
import './PostForm.css';

export default function CreatePost() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', content: '', excerpt: '', coverImage: '', tags: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Autosave and Restore States
  const [saveStatus, setSaveStatus] = useState('');
  const [hasLocalDraft, setHasLocalDraft] = useState(false);
  const [draftTime, setDraftTime] = useState('');

  // Check for unsaved draft on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem('inkwell_create_draft');
    const savedTime = localStorage.getItem('inkwell_create_draft_time');
    if (savedDraft) {
      const parsed = JSON.parse(savedDraft);
      if (parsed.title.trim() || parsed.content.trim()) {
        setHasLocalDraft(true);
        if (savedTime) {
          setDraftTime(new Date(Number(savedTime)).toLocaleString());
        }
      }
    }
  }, []);

  // Autosave loop every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (form.title.trim() || form.content.trim() || form.excerpt.trim()) {
        localStorage.setItem('inkwell_create_draft', JSON.stringify(form));
        const now = Date.now();
        localStorage.setItem('inkwell_create_draft_time', String(now));
        const timeStr = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setSaveStatus(`Draft saved at ${timeStr}`);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [form]);

  const restoreDraft = () => {
    const savedDraft = localStorage.getItem('inkwell_create_draft');
    if (savedDraft) {
      setForm(JSON.parse(savedDraft));
      setHasLocalDraft(false);
      setSaveStatus('Draft restored.');
    }
  };

  const discardDraft = () => {
    localStorage.removeItem('inkwell_create_draft');
    localStorage.removeItem('inkwell_create_draft_time');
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
      const res = await createPost(payload);
      // Clear autosave draft on successful publish
      localStorage.removeItem('inkwell_create_draft');
      localStorage.removeItem('inkwell_create_draft_time');
      navigate(`/posts/${res.data.post.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create post.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="post-form-page page-wrapper">
      {/* 5. Draft restore banner (full width) */}
      {hasLocalDraft && (
        <div className="draft-banner draft-banner--full-width">
          <div className="container draft-banner__inner">
            <span>You have an unsaved draft from {draftTime} &mdash; restore it?</span>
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
            <h1 className="post-form-card__title">✏ Write a New Post</h1>
            <p className="post-form-card__subtitle">Share your story with the world.</p>
          </div>

          {error && <p className="form-error">{error}</p>}

          <form onSubmit={handleSubmit} className="post-form" id="create-post-form">
            <div className="form-group">
              <label className="form-label" htmlFor="post-title">Title *</label>
              <input
                id="post-title"
                name="title"
                type="text"
                className="form-input post-form__title-input"
                placeholder="Your compelling headline…"
                value={form.title}
                onChange={handleChange}
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="post-excerpt">Short Excerpt</label>
              <input
                id="post-excerpt"
                name="excerpt"
                type="text"
                className="form-input"
                placeholder="A one-line summary (auto-generated if left empty)"
                value={form.excerpt}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="post-cover">Cover Image URL</label>
              <input
                id="post-cover"
                name="coverImage"
                type="url"
                className="form-input"
                placeholder="https://example.com/image.jpg"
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
              <label className="form-label" htmlFor="post-tags">Tags</label>
              <input
                id="post-tags"
                name="tags"
                type="text"
                className="form-input"
                placeholder="technology, design, travel  (comma-separated)"
                value={form.tags}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="post-content">Content *</label>
              <textarea
                id="post-content"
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
                onClick={() => navigate('/')}
                id="create-post-cancel"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                id="create-post-submit"
              >
                {loading ? 'Publishing…' : '🚀 Publish Post'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
