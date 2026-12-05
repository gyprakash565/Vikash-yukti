// src/components/UserProfile.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { UserAvatarIcon, UpvoteSvg, TrashSvg } from './Icons';

export default function UserProfile({ profileUserId, currentUser, onBack, onSelectProblem, onStartChat }) {
  const targetId = profileUserId || currentUser?.id;
  const isSelf = currentUser && currentUser.id === targetId;

  const [profileData, setProfileData] = useState(null);
  const [myProblems, setMyProblems] = useState([]);
  const [mySolutions, setMySolutions] = useState([]);
  const [myComments, setMyComments] = useState([]);
  const [friendship, setFriendship] = useState(null);
  const [activeTab, setActiveTab] = useState('problems');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!targetId) return;
    loadUserData();
  }, [targetId]);

  const loadUserData = async () => {
    setLoading(true);

    // 1. Profile details
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', targetId)
      .single();
    if (prof) setProfileData(prof);

    // 2. Target's problems
    const { data: probs } = await supabase
      .from('problems')
      .select('*')
      .eq('author_id', targetId)
      .order('created_at', { ascending: false });
    if (probs) setMyProblems(probs || []);

    // 3. Target's solutions
    const { data: sols } = await supabase
      .from('solutions')
      .select('*, problems:problem_id(id, title)')
      .eq('solver_id', targetId)
      .order('created_at', { ascending: false });
    if (sols) setMySolutions(sols || []);

    // 4. Target's comments
    const { data: coms } = await supabase
      .from('comments')
      .select('*, problems:problem_id(id, title)')
      .eq('author_id', targetId)
      .order('created_at', { ascending: false });
    if (coms) setMyComments(coms || []);

    // 5. Connection check
    if (!isSelf && currentUser) {
      const { data: rel } = await supabase
        .from('friendships')
        .select('*')
        .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${targetId}),and(sender_id.eq.${targetId},receiver_id.eq.${currentUser.id})`)
        .maybeSingle();
      setFriendship(rel || null);
    }

    setLoading(false);
  };

  // Delete Handlers (Permanently removes from DB)
  const handleDeleteProblem = async (e, problemId) => {
    e.stopPropagation();
    if (!window.confirm("Pakka is post ko delete karna hai? Iske saare solutions aur comments bhi permanently delete ho jayenge!")) return;
    setDeletingId(problemId);
    try {
      const { error } = await supabase.from('problems').delete().eq('id', problemId);
      if (error) throw error;
      setMyProblems((prev) => prev.filter((p) => p.id !== problemId));
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteSolution = async (e, solutionId) => {
    e.stopPropagation();
    if (!window.confirm("Is solution ko delete karna chahte ho?")) return;
    setDeletingId(solutionId);
    try {
      const { error } = await supabase.from('solutions').delete().eq('id', solutionId);
      if (error) throw error;
      setMySolutions((prev) => prev.filter((s) => s.id !== solutionId));
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteComment = async (e, commentId) => {
    e.stopPropagation();
    if (!window.confirm("Is comment ko delete karna chahte ho?")) return;
    setDeletingId(commentId);
    try {
      const { error } = await supabase.from('comments').delete().eq('id', commentId);
      if (error) throw error;
      setMyComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return <div style={{ padding: '60px', textAlign: 'center', color: '#ef4444' }}>Loading solver profile...</div>;
  }

  const cleanUsername = profileData?.username || 'solver';
  const acceptedSolutionsCount = mySolutions.filter((s) => s.is_accepted).length;

  return (
    <div style={styles.container}>
      <button onClick={onBack} style={styles.backBtn}>
        ← Back
      </button>

      {/* Profile Header */}
      <div style={styles.profileHeader}>
        <div style={styles.avatar}>
          <UserAvatarIcon size={38} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h2 style={styles.usernameHeading}>{cleanUsername}</h2>
              <p style={styles.handleText}>@{cleanUsername} {isSelf && <span style={{ color: '#71717a' }}>(You)</span>}</p>
            </div>

            {!isSelf && currentUser && (
              <div>
                {friendship?.status === 'accepted' ? (
                  <button onClick={() => onStartChat && onStartChat(targetId, cleanUsername)} style={styles.chatBtn}>
                    Message Friend
                  </button>
                ) : null}
              </div>
            )}
          </div>

          <div style={styles.statsGrid}>
            <div style={styles.statBox}>
              <span style={styles.statNum}>{myProblems.length}</span>
              <span style={styles.statLabel}>Posts</span>
            </div>
            <div style={styles.statBox}>
              <span style={styles.statNum}>{mySolutions.length}</span>
              <span style={styles.statLabel}>Solutions</span>
            </div>
            <div style={styles.statBox}>
              <span style={styles.statNum}>{myComments.length}</span>
              <span style={styles.statLabel}>Comments</span>
            </div>
            <div style={styles.statBox}>
              <span style={{ ...styles.statNum, color: '#ef4444' }}>{acceptedSolutionsCount}</span>
              <span style={styles.statLabel}>Accepted</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={styles.tabBar}>
        <button
          onClick={() => setActiveTab('problems')}
          style={{
            ...styles.tabBtn,
            borderBottom: activeTab === 'problems' ? '2px solid #ef4444' : '2px solid transparent',
            color: activeTab === 'problems' ? '#ef4444' : '#a1a1aa',
          }}
        >
          Posts ({myProblems.length})
        </button>
        <button
          onClick={() => setActiveTab('solutions')}
          style={{
            ...styles.tabBtn,
            borderBottom: activeTab === 'solutions' ? '2px solid #ef4444' : '2px solid transparent',
            color: activeTab === 'solutions' ? '#ef4444' : '#a1a1aa',
          }}
        >
          Solutions ({mySolutions.length})
        </button>
        <button
          onClick={() => setActiveTab('comments')}
          style={{
            ...styles.tabBtn,
            borderBottom: activeTab === 'comments' ? '2px solid #ef4444' : '2px solid transparent',
            color: activeTab === 'comments' ? '#ef4444' : '#a1a1aa',
          }}
        >
          Comments ({myComments.length})
        </button>
      </div>

      {/* Tab Panels */}
      <div style={{ marginTop: '20px' }}>
        {/* POSTS TAB */}
        {activeTab === 'problems' && (
          myProblems.length === 0 ? (
            <div style={styles.emptyCard}>No posts found.</div>
          ) : (
            myProblems.map((prob) => (
              <div key={prob.id} style={styles.itemCard} onClick={() => onSelectProblem(prob.id)}>
                <div style={styles.cardTopRow}>
                  <span style={styles.categoryBadge}>{prob.category}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={styles.statusBadge}>{prob.status}</span>
                    {isSelf && (
                      <button
                        onClick={(e) => handleDeleteProblem(e, prob.id)}
                        disabled={deletingId === prob.id}
                        style={styles.deleteBtn}
                        title="Delete Post"
                      >
                        <TrashSvg size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <h4 style={styles.itemTitle}>{prob.title}</h4>
                <div style={styles.metaRow}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <UpvoteSvg size={14} filled={true} /> {prob.upvotes_count || 0} Upvotes
                  </span>
                  {prob.code_files?.length > 0 && <span>• {prob.code_files.length} code file(s)</span>}
                </div>
              </div>
            ))
          )
        )}

        {/* SOLUTIONS TAB */}
        {activeTab === 'solutions' && (
          mySolutions.length === 0 ? (
            <div style={styles.emptyCard}>No solutions proposed yet.</div>
          ) : (
            mySolutions.map((sol) => (
              <div
                key={sol.id}
                style={{
                  ...styles.itemCard,
                  borderLeft: sol.is_accepted ? '3px solid #ef4444' : '1px solid #1f1f2b',
                }}
                onClick={() => onSelectProblem(sol.problem_id)}
              >
                <div style={styles.cardTopRow}>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#f4f4f5' }}>
                    Re: {sol.problems?.title || 'Problem Thread'}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {sol.is_accepted && <span style={styles.acceptedBadge}>✓ Accepted</span>}
                    {isSelf && (
                      <button
                        onClick={(e) => handleDeleteSolution(e, sol.id)}
                        disabled={deletingId === sol.id}
                        style={styles.deleteBtn}
                        title="Delete Solution"
                      >
                        <TrashSvg size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <p style={styles.solutionText}>{sol.plan_explanation}</p>
                <span style={{ fontSize: '11px', color: '#71717a' }}>Difficulty: {sol.difficulty}</span>
              </div>
            ))
          )
        )}

        {/* COMMENTS TAB */}
        {activeTab === 'comments' && (
          myComments.length === 0 ? (
            <div style={styles.emptyCard}>No comments posted yet.</div>
          ) : (
            myComments.map((com) => (
              <div
                key={com.id}
                style={styles.itemCard}
                onClick={() => onSelectProblem(com.problem_id)}
              >
                <div style={styles.cardTopRow}>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#f4f4f5' }}>
                    Re: {com.problems?.title || 'Problem Thread'}
                  </span>
                  {isSelf && (
                    <button
                      onClick={(e) => handleDeleteComment(e, com.id)}
                      disabled={deletingId === com.id}
                      style={styles.deleteBtn}
                      title="Delete Comment"
                    >
                      <TrashSvg size={14} />
                    </button>
                  )}
                </div>
                <p style={styles.commentText}>{com.content}</p>
                <span style={{ fontSize: '10px', color: '#71717a' }}>
                  {new Date(com.created_at).toLocaleDateString()}
                </span>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
}

const styles = {
  container: { maxWidth: '840px', margin: '0 auto', padding: '10px 0 60px' },
  backBtn: { background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '14px', fontWeight: '700', marginBottom: '16px' },
  profileHeader: { display: 'flex', gap: '20px', alignItems: 'center', backgroundColor: '#0d0d12', border: '1px solid #1f1f2b', borderRadius: '12px', padding: '24px', marginBottom: '24px' },
  avatar: { width: '68px', height: '68px', borderRadius: '50%', backgroundColor: '#1f0a0e', border: '1px solid #ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', flexShrink: 0 },
  usernameHeading: { margin: 0, fontSize: '24px', fontWeight: '800', color: '#ffffff' },
  handleText: { margin: '4px 0 16px', color: '#ef4444', fontSize: '13px', fontWeight: '600' },
  chatBtn: { backgroundColor: '#1a0b0e', color: '#ef4444', border: '1px solid #ef4444', padding: '8px 16px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', fontSize: '13px' },
  statsGrid: { display: 'flex', gap: '12px', flexWrap: 'wrap' },
  statBox: { backgroundColor: '#08080a', border: '1px solid #1a1a24', borderRadius: '8px', padding: '8px 16px', textAlign: 'center' },
  statNum: { display: 'block', fontSize: '18px', fontWeight: '800', color: '#fafafa' },
  statLabel: { fontSize: '11px', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.4px' },
  tabBar: { display: 'flex', borderBottom: '1px solid #1f1f28', gap: '24px' },
  tabBtn: { background: 'none', border: 'none', padding: '12px 6px', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  itemCard: { backgroundColor: '#0d0d12', border: '1px solid #1f1f2b', borderRadius: '10px', padding: '16px 18px', marginBottom: '12px', cursor: 'pointer' },
  cardTopRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  categoryBadge: { backgroundColor: '#26090d', color: '#ef4444', border: '1px solid #ef444440', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '700' },
  statusBadge: { fontSize: '12px', color: '#ef4444', fontWeight: '600' },
  deleteBtn: { background: '#26090d', border: '1px solid #ef444440', color: '#ef4444', padding: '5px 8px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' },
  itemTitle: { margin: '0 0 8px', fontSize: '16px', fontWeight: '700', color: '#f4f4f5' },
  metaRow: { display: 'flex', gap: '12px', fontSize: '12px', color: '#71717a' },
  acceptedBadge: { color: '#ef4444', fontSize: '11px', fontWeight: '700' },
  solutionText: { fontSize: '13px', color: '#a1a1aa', margin: '6px 0', lineHeight: '1.4' },
  commentText: { fontSize: '13px', color: '#e4e4e7', margin: '6px 0', lineHeight: '1.4' },
  emptyCard: { backgroundColor: '#0d0d12', border: '1px dashed #22222e', borderRadius: '10px', padding: '40px', textAlign: 'center', color: '#71717a', fontSize: '14px' },
};