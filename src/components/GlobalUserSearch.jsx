// src/components/GlobalUserSearch.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { SearchIcon, UserAvatarIcon } from './Icons';

export default function GlobalUserSearch({ currentUser, onOpenProfile, onStartChat }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const [friendships, setFriendships] = useState({});
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    fetchUsersAndFriendships(searchTerm);
  }, [searchTerm]);

  const fetchUsersAndFriendships = async (query) => {
    setLoading(true);

    // 1. Fetch Users
    let usersQuery = supabase
      .from('profiles')
      .select('id, username')
      .neq('id', currentUser.id)
      .limit(20);

    if (query.trim()) {
      usersQuery = usersQuery.ilike('username', `%${query.trim()}%`);
    }

    const { data: usersData } = await usersQuery;

    // 2. Fetch Friendships of currentUser
    const { data: rels } = await supabase
      .from('friendships')
      .select('*')
      .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`);

    const relMap = {};
    rels?.forEach((r) => {
      const otherId = r.sender_id === currentUser.id ? r.receiver_id : r.sender_id;
      relMap[otherId] = r;
    });

    setUsers(usersData || []);
    setFriendships(relMap);
    setLoading(false);
  };

  // Send Follow / Friend Request
  const handleSendRequest = async (targetId) => {
    setActionLoading((prev) => ({ ...prev, [targetId]: true }));
    try {
      const { data, error } = await supabase
        .from('friendships')
        .insert([{ sender_id: currentUser.id, receiver_id: targetId, status: 'pending' }])
        .select()
        .single();

      if (error) throw error;
      setFriendships((prev) => ({ ...prev, [targetId]: data }));
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [targetId]: false }));
    }
  };

  // Cancel Sent Request
  const handleCancelRequest = async (targetId, friendshipId) => {
    setActionLoading((prev) => ({ ...prev, [targetId]: true }));
    try {
      await supabase.from('friendships').delete().eq('id', friendshipId);
      setFriendships((prev) => {
        const copy = { ...prev };
        delete copy[targetId];
        return copy;
      });
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [targetId]: false }));
    }
  };

  // Accept Incoming Request
  const handleAcceptRequest = async (targetId, friendshipId) => {
    setActionLoading((prev) => ({ ...prev, [targetId]: true }));
    try {
      const { data, error } = await supabase
        .from('friendships')
        .update({ status: 'accepted', updated_at: new Date() })
        .eq('id', friendshipId)
        .select()
        .single();

      if (error) throw error;
      setFriendships((prev) => ({ ...prev, [targetId]: data }));
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [targetId]: false }));
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Discover Solvers</h2>
      <p style={styles.subText}>Search anyone on SolveNet by their Python-compliant identifier tag.</p>

      {/* Search Input Bar */}
      <div style={styles.searchBar}>
        <SearchIcon size={18} />
        <input
          type="text"
          placeholder="Type username (e.g. thakur_shyam)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={styles.searchInput}
        />
        {searchTerm && (
          <button onClick={() => setSearchTerm('')} style={styles.clearBtn}>✕</button>
        )}
      </div>

      {/* Users Results List */}
      <div style={styles.userList}>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#71717a', padding: '30px' }}>Searching database...</p>
        ) : users.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#71717a', padding: '30px' }}>No solvers found with that username.</p>
        ) : (
          users.map((u) => {
            const rel = friendships[u.id];
            const isPendingSent = rel && rel.status === 'pending' && rel.sender_id === currentUser.id;
            const isPendingReceived = rel && rel.status === 'pending' && rel.receiver_id === currentUser.id;
            const isFriends = rel && rel.status === 'accepted';

            return (
              <div key={u.id} style={styles.userRow}>
                {/* Left: Avatar + Username (Click to open profile) */}
                <div style={styles.userInfo} onClick={() => onOpenProfile(u.id)}>
                  <div style={styles.avatar}>
                    <UserAvatarIcon size={20} />
                  </div>
                  <div>
                    <span style={styles.username}>@{u.username}</span>
                    <span style={styles.tag}>SolveNet Developer</span>
                  </div>
                </div>

                {/* Right: Instagram-Style State Buttons */}
                <div style={styles.actionBtns}>
                  {!rel ? (
                    <button
                      onClick={() => handleSendRequest(u.id)}
                      disabled={actionLoading[u.id]}
                      style={styles.followBtn}
                    >
                      Follow / Request
                    </button>
                  ) : isPendingSent ? (
                    <button
                      onClick={() => handleCancelRequest(u.id, rel.id)}
                      disabled={actionLoading[u.id]}
                      style={styles.requestedBtn}
                      title="Click to cancel request"
                    >
                      Requested ✕
                    </button>
                  ) : isPendingReceived ? (
                    <button
                      onClick={() => handleAcceptRequest(u.id, rel.id)}
                      disabled={actionLoading[u.id]}
                      style={styles.confirmBtn}
                    >
                      Confirm
                    </button>
                  ) : isFriends ? (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <span style={styles.friendsTag}>Following</span>
                      <button
                        onClick={() => onStartChat(u.id, u.username)}
                        style={styles.msgBtn}
                      >
                        Message
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '680px',
    margin: '0 auto',
    backgroundColor: '#0d0d12',
    border: '1px solid #1f1f2b',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
  },
  heading: { margin: 0, fontSize: '22px', fontWeight: '800', color: '#ffffff' },
  subText: { margin: '4px 0 20px', color: '#71717a', fontSize: '13px' },
  searchBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#07070a',
    border: '1px solid #282838',
    borderRadius: '8px',
    padding: '0 14px',
    height: '46px',
    marginBottom: '20px',
  },
  searchInput: {
    flex: 1,
    background: 'none',
    border: 'none',
    color: '#ffffff',
    fontSize: '14px',
    outline: 'none',
  },
  clearBtn: { background: 'none', border: 'none', color: '#71717a', cursor: 'pointer', fontSize: '14px' },
  userList: { display: 'flex', flexDirection: 'column', gap: '10px' },
  userRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    backgroundColor: '#121218',
    border: '1px solid #1c1c26',
    borderRadius: '8px',
    transition: 'background 0.2s',
  },
  userInfo: { display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#240a0e',
    border: '1px solid #ef4444',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ef4444',
  },
  username: { display: 'block', fontSize: '14px', fontWeight: '700', color: '#fafafa' },
  tag: { display: 'block', fontSize: '11px', color: '#71717a' },
  actionBtns: { display: 'flex', alignItems: 'center' },
  followBtn: {
    backgroundColor: '#ef4444',
    color: '#fff',
    border: 'none',
    padding: '7px 14px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 0 10px rgba(239,68,68,0.3)',
  },
  requestedBtn: {
    backgroundColor: '#1b0d10',
    color: '#f87171',
    border: '1px solid #ef444450',
    padding: '7px 14px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  confirmBtn: {
    backgroundColor: '#10b981',
    color: '#fff',
    border: 'none',
    padding: '7px 14px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  friendsTag: {
    backgroundColor: '#1f1f2a',
    color: '#a1a1aa',
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
  },
  msgBtn: {
    backgroundColor: '#260a0f',
    border: '1px solid #ef4444',
    color: '#ef4444',
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '700',
    cursor: 'pointer',
  },
};