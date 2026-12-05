// src/components/NotificationsView.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { UserAvatarIcon, BellGlowIcon } from './Icons';

export default function NotificationsView({ currentUser, onOpenProfile, onRefreshBadges }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    fetchPendingRequests();
  }, [currentUser]);

  const fetchPendingRequests = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('friendships')
      .select('id, sender_id, created_at, sender:sender_id(id, username)')
      .eq('receiver_id', currentUser.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    setRequests(data || []);
    setLoading(false);
  };

  const handleAccept = async (reqId) => {
    setActionLoading((prev) => ({ ...prev, [reqId]: true }));
    try {
      await supabase
        .from('friendships')
        .update({ status: 'accepted', updated_at: new Date() })
        .eq('id', reqId);

      setRequests((prev) => prev.filter((r) => r.id !== reqId));
      if (onRefreshBadges) onRefreshBadges();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [reqId]: false }));
    }
  };

  const handleDelete = async (reqId) => {
    setActionLoading((prev) => ({ ...prev, [reqId]: true }));
    try {
      await supabase.from('friendships').delete().eq('id', reqId);
      setRequests((prev) => prev.filter((r) => r.id !== reqId));
      if (onRefreshBadges) onRefreshBadges();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [reqId]: false }));
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Notifications</h2>
      <p style={styles.subText}>Pending connection and solver friend requests.</p>

      {loading ? (
        <p style={{ textAlign: 'center', color: '#71717a', padding: '30px' }}>Loading alerts...</p>
      ) : requests.length === 0 ? (
        <div style={styles.emptyCard}>
          <BellGlowIcon size={40} />
          <p style={{ marginTop: '12px', color: '#a1a1aa' }}>Sab shant hai! Koi nayi friend request nahi hai.</p>
        </div>
      ) : (
        <div style={styles.list}>
          {requests.map((r) => (
            <div key={r.id} style={styles.card}>
              <div style={styles.userInfo} onClick={() => onOpenProfile(r.sender?.id)}>
                <div style={styles.avatar}>
                  <UserAvatarIcon size={20} />
                </div>
                <div>
                  <span style={styles.userText}>@{r.sender?.username}</span>
                  <span style={styles.subTitle}>sent you a friend request</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleAccept(r.id)}
                  disabled={actionLoading[r.id]}
                  style={styles.confirmBtn}
                >
                  Confirm
                </button>
                <button
                  onClick={() => handleDelete(r.id)}
                  disabled={actionLoading[r.id]}
                  style={styles.deleteBtn}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { maxWidth: '680px', margin: '0 auto', backgroundColor: '#0d0d12', border: '1px solid #1f1f2b', borderRadius: '12px', padding: '24px' },
  heading: { margin: 0, fontSize: '22px', fontWeight: '800', color: '#ffffff' },
  subText: { margin: '4px 0 20px', color: '#71717a', fontSize: '13px' },
  emptyCard: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 20px', textAlign: 'center' },
  list: { display: 'flex', flexDirection: 'column', gap: '10px' },
  card: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', backgroundColor: '#121218', border: '1px solid #1c1c26', borderRadius: '8px' },
  userInfo: { display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' },
  avatar: { width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#240a0e', border: '1px solid #ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' },
  userText: { display: 'block', fontSize: '14px', fontWeight: '700', color: '#fafafa' },
  subTitle: { display: 'block', fontSize: '11px', color: '#71717a' },
  confirmBtn: { backgroundColor: '#ef4444', color: '#fff', border: 'none', padding: '7px 16px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' },
  deleteBtn: { backgroundColor: '#1c1c26', color: '#a1a1aa', border: '1px solid #282838', padding: '7px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
};