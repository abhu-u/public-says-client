import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import PollForm from '../components/PollForm';

export default function PollFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    setLoading(true);
    api.polls
      .get(id)
      .then(setPoll)
      .catch((err) => {
        addToast(err.message, 'warning');
        navigate('/admin/polls');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleSubmit = async (payload) => {
    try {
      setSaving(true);
      if (isEdit) {
        await api.polls.update(id, payload);
        addToast('Poll updated');
      } else {
        await api.polls.create(payload);
        addToast('Poll created');
      }
      navigate('/admin/polls');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-caption">Loading poll...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link
          to="/admin/polls"
          className="p-2 rounded-md bg-surface border border-border text-muted hover:text-ink transition-colors"
          title="Back to polls"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            {isEdit ? 'Edit Poll' : 'Create Poll'}
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Configure poll options, voting rules, and independent correct answer reveal.
          </p>
        </div>
      </div>

      {isEdit && poll?.linkedArticles?.length > 0 && (
        <div className="bg-surface border border-border rounded-lg p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-caption mb-2">
            Linked Articles ({poll.linkedArticles.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {poll.linkedArticles.map((art) => (
              <Link
                key={art._id}
                to={`/admin/articles/${art._id}/edit`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-border text-xs font-semibold text-ink hover:border-brand transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-brand" />
                {art.title}
              </Link>
            ))}
          </div>
        </div>
      )}

      <PollForm
        initialData={poll}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/admin/polls')}
        submitLabel={isEdit ? 'Save Poll Changes' : 'Create Poll'}
        saving={saving}
      />
    </div>
  );
}

