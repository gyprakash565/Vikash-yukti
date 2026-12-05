import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ThumbsUp } from 'lucide-react';

export default function UpvoteButton({ problemId, initialCount = 0, user, onRequireAuth }) {
  const [count, setCount] = useState(initialCount);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(false);

  // Check if current user has already voted
  useEffect(() => {
    if (!user) {
      setHasVoted(false);
      return;
    }

    const checkVoteStatus = async () => {
      const { data } = await supabase
        .from('upvotes')
        .select('user_id')
        .eq('user_id', user.id)
        .eq('problem_id', problemId)
        .maybeSingle();

      if (data) setHasVoted(true);
    };

    checkVoteStatus();
  }, [user, problemId]);

  const handleToggle = async (e) => {
    e.stopPropagation(); // Card click detail page pe na le jaye
    if (!user) {
      onRequireAuth();
      return;
    }
    if (loading) return;

    setLoading(true);

    // Optimistic UI update (Instant feedback to user)
    const prevVoted = hasVoted;
    const prevCount = count;
    setHasVoted(!prevVoted);
    setCount(prevVoted ? prevCount - 1 : prevCount + 1);

    try {
      const { data, error } = await supabase.rpc('toggle_upvote', {
        target_problem_id: problemId,
      });

      if (error) throw error;
      setHasVoted(data.voted);
      setCount(data.count);
    } catch (err) {
      // Rollback if failed
      setHasVoted(prevVoted);
      setCount(prevCount);
      console.error('Upvote failed:', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        backgroundColor: hasVoted ? '#064e3b' : '#27272a',
        color: hasVoted ? '#34d399' : '#a1a1aa',
        border: hasVoted ? '1px solid #059669' : '1px solid #3f3f46',
        borderRadius: '6px',
        padding: '5px 12px',
        cursor: 'pointer',
        fontSize: '13px',
        fontWeight: '600',
        transition: 'all 0.2s ease',
      }}
    >
      <ThumbsUp size={15} fill={hasVoted ? '#34d399' : 'none'} />
      <span>{count}</span>
    </button>
  );
}