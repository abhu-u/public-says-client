import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  MoreVertical,
  MessageSquareOff,
  Send,
  User,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from './ToastContext';

export default function ArticleCommentsSection({ articleId }) {
  const { addToast } = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState(null);

  // Test/incoming comment form
  const [authorName, setAuthorName] = useState('');
  const [content, setContent] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (!articleId) return;
    setLoading(true);
    api.moderation
      .listArticleComments(articleId)
      .then(setComments)
      .catch((err) => addToast(err.message, 'warning'))
      .finally(() => setLoading(false));
  }, [articleId]);

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!authorName.trim() || !content.trim()) return;
    setPosting(true);
    try {
      const res = await api.moderation.postArticleComment(articleId, {
        authorName: authorName.trim(),
        content: content.trim(),
      });
      setAuthorName('');
      setContent('');
      if (res.filtered) {
        addToast('Comment contained a blacklisted word and was auto-filtered to Moderation', 'warning');
      } else if (res.comment) {
        setComments((prev) => [res.comment, ...prev]);
        addToast('Comment posted');
      }
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setPosting(false);
    }
  };

  const handleRemoveComment = async (commentId) => {
    setOpenMenuId(null);
    try {
      await api.moderation.removeComment(commentId, 'Admin');
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      addToast('Comment removed from public visibility and recorded in Moderation');
    } catch (err) {
      addToast(err.message, 'warning');
    }
  };

  return (
    <div id="comments" className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-lg text-ink flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-brand" />
            Article Comments
            <span className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold">
              {comments.length}
            </span>
          </h2>
          <p className="text-xs text-caption mt-0.5">
            Active comments visible to readers. Use the three-dot menu to manually remove a comment.
          </p>
        </div>

        <Link
          to="/moderation"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          Open Moderation Log
        </Link>
      </div>

      {/* Simulate / Post incoming comment */}
      <form
        onSubmit={handlePostComment}
        className="bg-surface border border-border rounded-md p-4 space-y-3"
      >
        <p className="text-xs font-semibold text-ink">
          Post Comment (checks blacklisted words automatically)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Commenter name…"
            className="px-3.5 py-2 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
          />
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write a comment…"
            className="sm:col-span-2 px-3.5 py-2 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={posting || !authorName.trim() || !content.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {posting ? 'Posting…' : 'Post Comment'}
          </button>
        </div>
      </form>

      {/* Active Comments List */}
      {loading ? (
        <p className="text-sm text-caption py-4 text-center">Loading comments…</p>
      ) : comments.length === 0 ? (
        <div className="bg-surface border border-border rounded-md p-6 text-center text-sm text-caption">
          No active comments on this article yet.
        </div>
      ) : (
        <div className="divide-y divide-border border border-border rounded-md">
          {comments.map((c) => (
            <div key={c._id} className="p-4 flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <User className="w-3.5 h-3.5 text-brand" />
                    {c.authorName}
                  </span>
                  <span className="inline-flex items-center gap-1 text-caption">
                    <Clock className="w-3 h-3" />
                    {new Date(c.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                  {c.content}
                </p>
              </div>

              {/* Three-dot menu */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setOpenMenuId((prev) => (prev === c._id ? null : c._id))}
                  className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface transition-colors"
                  aria-label="Comment actions"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {openMenuId === c._id && (
                  <div className="absolute right-0 mt-1 w-44 bg-white border border-border rounded-md py-1 z-30">
                    <button
                      type="button"
                      onClick={() => handleRemoveComment(c._id)}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-xs font-semibold text-ink hover:bg-surface transition-colors"
                    >
                      <MessageSquareOff className="w-3.5 h-3.5 text-accent" />
                      Remove Comment
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

