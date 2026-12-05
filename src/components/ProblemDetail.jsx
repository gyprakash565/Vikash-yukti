// src/components/ProblemDetail.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { UpvoteSvg, TrashSvg } from './Icons';
import CreateSolutionModal from './CreateSolutionModal';

export default function ProblemDetail({ problemId, onBack, user }) {
  const [problem, setProblem] = useState(null);
  const [solutions, setSolutions] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSolutionModalOpen, setIsSolutionModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadAllData();
  }, [problemId]);

  const loadAllData = async () => {
    setLoading(true);

    // 1. Problem
    const { data: probData } = await supabase
      .from('problems')
      .select('*, profiles:author_id(username, display_name)')
      .eq('id', problemId)
      .single();
    if (probData) setProblem(probData);

    // 2. Solutions
    const { data: solData } = await supabase
      .from('solutions')
      .select('*, profiles:solver_id(username, display_name)')
      .eq('problem_id', problemId)
      .order('is_accepted', { ascending: false })
      .order('created_at', { ascending: true });
    if (solData) setSolutions(solData || []);

    // 3. Normal Comments
    const { data: comData } = await supabase
      .from('comments')
      .select('*, profiles:author_id(username, display_name)')
      .eq('problem_id', problemId)
      .order('created_at', { ascending: true });
    if (comData) setComments(comData || []);

    setLoading(false);
  };

  // Add Normal Comment
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;
    setActionLoading(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert([{
          problem_id: problemId,
          author_id: user.id,
          content: newComment.trim()
        }])
        .select('*, profiles:author_id(username, display_name)')
        .single();

      if (error) throw error;
      setComments((prev) => [...prev, data]);
      setNewComment('');
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Handlers
  const handleDeleteProblem = async () => {
    if (!window.confirm("Sure ho is post ko delete karna hai? Ye poori feed aur database se gayab ho jayegi!")) return;
    try {
      await supabase.from('problems').delete().eq('id', problemId);
      onBack();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteSolution = async (solutionId) => {
    if (!window.confirm("Is solution ko delete karna hai?")) return;
    try {
      await supabase.from('solutions').delete().eq('id', solutionId);
      setSolutions((prev) => prev.filter((s) => s.id !== solutionId));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Is comment ko delete karna hai?")) return;
    try {
      await supabase.from('comments').delete().eq('id', commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleAccept = async (solutionId) => {
    if (!user || user.id !== problem.author_id) return;
    try {
      await supabase.rpc('toggle_accept_solution', {
        target_solution_id: solutionId,
        target_problem_id: problemId,
      });
      loadAllData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: '#ef4444' }}>Loading details...</div>;
  if (!problem) return <div style={{ padding: '60px', textAlign: 'center', color: '#ef4444' }}>Post not found!</div>;

  const isAuthor = user && user.id === problem.author_id;

  return (
    <div style={styles.container}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <button onClick={onBack} style={styles.backBtn}>
          ← Back to Feed
        </button>
        {isAuthor && (
          <button onClick={handleDeleteProblem} style={styles.deletePostBtn}>
            <TrashSvg size={14} /> Delete Post
          </button>
        )}
      </div>

      {/* Main Post Card */}
      <div style={styles.problemCard}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={styles.badge}>{problem.category}</span>
          <span style={{ fontSize: '13px', color: '#71717a' }}>Posted by @{problem.profiles?.username || 'user'}</span>
        </div>

        <h1 style={{ fontSize: '24px', margin: '8px 0', color: '#ffffff' }}>{problem.title}</h1>
        <p style={{ color: '#d4d4d8', lineHeight: '1.6', fontSize: '15px' }}>{problem.description}</p>

        {problem.code_files && problem.code_files.length > 0 && (
          <div style={styles.codeSection}>
            <div style={{ fontSize: '12px', color: '#ef4444', fontWeight: 'bold', marginBottom: '6px' }}>Attached Files:</div>
            {problem.code_files.map((file, idx) => (
              <div key={idx} style={{ marginBottom: '8px' }}>
                <div style={{ color: '#f87171', fontFamily: 'monospace', fontSize: '12px' }}>{file.filename}</div>
                <pre style={styles.pre}>{file.code}</pre>
              </div>
            ))}
          </div>
        )}

        {problem.media_url && !problem.media_url.endsWith('.pdf') && (
          <img src={problem.media_url} alt="Media evidence" style={{ maxWidth: '100%', borderRadius: '8px', marginTop: '12px' }} />
        )}

        <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #22222e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', color: '#ef4444', fontWeight: '700' }}>
            <UpvoteSvg size={15} filled={true} /> {problem.upvotes_count || 0} Upvotes
          </span>
          <span style={{ fontSize: '12px', color: '#a1a1aa' }}>
            Status: <strong style={{ color: problem.status === 'Solved' ? '#10b981' : '#ef4444' }}>{problem.status}</strong>
          </span>
        </div>
      </div>

      {/* SOLUTIONS SECTION */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '30px 0 16px' }}>
        <h2 style={{ fontSize: '18px', color: '#ffffff' }}>Proposed Solutions ({solutions.length})</h2>
        <button onClick={() => setIsSolutionModalOpen(true)} style={styles.solBtn}>
          + Propose Solution
        </button>
      </div>

      {solutions.length === 0 ? (
        <div style={styles.emptyBox}>No formal solutions proposed yet.</div>
      ) : (
        solutions.map((sol) => (
          <div
            key={sol.id}
            style={{
              ...styles.solutionCard,
              border: sol.is_accepted ? '2px solid #ef4444' : '1px solid #1f1f2b',
              backgroundColor: sol.is_accepted ? '#16080b' : '#0d0d12',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <div>
                <span style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '13px' }}>
                  Solver: @{sol.profiles?.username || 'user'}
                </span>
                {sol.is_accepted && <div style={{ color: '#ef4444', fontSize: '12px', fontWeight: '700', marginTop: '3px' }}>✓ Accepted Solution</div>}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={styles.diffBadge}>{sol.difficulty}</span>

                {isAuthor && (
                  <button
                    onClick={() => handleToggleAccept(sol.id)}
                    style={{
                      ...styles.acceptBtn,
                      backgroundColor: sol.is_accepted ? '#260a0f' : '#142918',
                      color: sol.is_accepted ? '#f87171' : '#34d399',
                    }}
                  >
                    {sol.is_accepted ? 'Unaccept' : 'Accept Solution'}
                  </button>
                )}

                {user && user.id === sol.solver_id && (
                  <button onClick={() => handleDeleteSolution(sol.id)} style={styles.deleteMiniBtn} title="Delete your solution">
                    <TrashSvg size={14} />
                  </button>
                )}
              </div>
            </div>

            <p style={{ color: '#e4e4e7', lineHeight: '1.5', fontSize: '14px' }}>{sol.plan_explanation}</p>

            {sol.code_files && sol.code_files.length > 0 && (
              <div style={{ marginTop: '10px' }}>
                {sol.code_files.map((file, idx) => (
                  <div key={idx} style={{ marginBottom: '6px' }}>
                    <div style={{ color: '#f87171', fontFamily: 'monospace', fontSize: '11px' }}>{file.filename}</div>
                    <pre style={styles.pre}>{file.code}</pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))
      )}

      {/* INSTAGRAM STYLE NORMAL COMMENTS SECTION */}
      <div style={{ marginTop: '36px', borderTop: '1px solid #1f1f2b', paddingTop: '24px' }}>
        <h2 style={{ fontSize: '18px', color: '#ffffff', marginBottom: '14px' }}>Comments ({comments.length})</h2>

        {/* Comment Form */}
        <form onSubmit={handleAddComment} style={styles.commentForm}>
          <input
            type="text"
            placeholder="Add a comment to this discussion..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            style={styles.commentInput}
          />
          <button type="submit" disabled={actionLoading || !newComment.trim()} style={styles.commentPostBtn}>
            Post
          </button>
        </form>

        {/* Comment List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
          {comments.length === 0 ? (
            <p style={{ color: '#52525b', fontSize: '13px' }}>No comments yet. Start the conversation!</p>
          ) : (
            comments.map((com) => {
              const isCommentAuthor = user && user.id === com.author_id;
              return (
                <div key={com.id} style={styles.commentItem}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '13px', marginRight: '8px' }}>
                        @{com.profiles?.username || 'solver'}
                      </span>
                      <span style={{ color: '#e4e4e7', fontSize: '13px', lineHeight: '1.4' }}>{com.content}</span>
                    </div>

                    {isCommentAuthor && (
                      <button onClick={() => handleDeleteComment(com.id)} style={styles.deleteMiniBtn} title="Delete your comment">
                        <TrashSvg size={13} />
                      </button>
                    )}
                  </div>
                  <span style={{ fontSize: '10px', color: '#71717a', marginTop: '4px', display: 'block' }}>
                    {new Date(com.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      <CreateSolutionModal
        isOpen={isSolutionModalOpen}
        onClose={() => setIsSolutionModalOpen(false)}
        problemId={problemId}
        onSolutionAdded={() => loadAllData()}
        user={user}
      />
    </div>
  );
}

const styles = {
  container: { maxWidth: '840px', margin: '0 auto', padding: '10px 0 60px' },
  backBtn: { background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  deletePostBtn: { background: '#26090d', border: '1px solid #ef444440', color: '#ef4444', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '600' },
  problemCard: { background: '#0d0d12', border: '1px solid #1f1f2b', borderRadius: '12px', padding: '24px' },
  badge: { backgroundColor: '#26090d', color: '#ef4444', border: '1px solid #ef444440', padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700' },
  codeSection: { background: '#08080a', border: '1px solid #1a1a24', padding: '12px', borderRadius: '8px', marginTop: '14px' },
  pre: { background: '#0d0d12', padding: '10px', borderRadius: '6px', color: '#f4f4f5', overflowX: 'auto', fontSize: '12px', fontFamily: 'monospace' },
  solBtn: { background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', fontSize: '13px' },
  emptyBox: { background: '#0d0d12', border: '1px dashed #1f1f2b', padding: '30px', textAlign: 'center', color: '#71717a', borderRadius: '8px', fontSize: '13px' },
  solutionCard: { borderRadius: '10px', padding: '16px', marginBottom: '12px' },
  diffBadge: { background: '#1c1c28', color: '#a1a1aa', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600' },
  acceptBtn: { border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' },
  deleteMiniBtn: { background: 'none', border: 'none', color: '#71717a', cursor: 'pointer', padding: '2px 4px', display: 'flex', alignItems: 'center' },
  commentForm: { display: 'flex', gap: '10px' },
  commentInput: { flex: 1, backgroundColor: '#0d0d12', border: '1px solid #22222e', borderRadius: '8px', padding: '10px 14px', color: '#ffffff', outline: 'none', fontSize: '13px' },
  commentPostBtn: { backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '8px', padding: '0 20px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' },
  commentItem: { backgroundColor: '#0d0d12', border: '1px solid #1c1c26', borderRadius: '8px', padding: '10px 14px' },
};