// src/components/FriendsView.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { UserAvatarIcon, FriendsIcon } from './Icons';

export default function FriendsView({ currentUser, onOpenProfile, onStartChat }) {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFriends();
  }, [currentUser]);

  const fetchFriends = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('friendships')
      .select(`
        id, sender_id, receiver_id,
        sender:sender_id(id, username),
        receiver:receiver_id(id, username)
      `)
      .eq('status', 'accepted')
      .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`);

    const friendList = (data || []).map((rel) => {
      return rel.sender_id === currentUser.id ? rel.receiver : rel.sender;
    });

    setFriends(friendList);
    setLoading(false);
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Friends & Following</h2>
      <p style={styles.subText}>All solvers you are connected with on SolveNet.</p>

      {loading ? (
        <p style={{ textAlign: 'center', color: '#71717a', padding: '30px' }}>Loading network...</p>
      ) : friends.length === 0 ? (
        <div style={styles.emptyCard}>
          <FriendsIcon size={36} />
          <p style={{ marginTop: '12px', color: '#a1a1aa' }}>Abhi tak koi friends nahi hain. Search se solvers ko follow karo!</p>
        </div>
      ) : (
        <div style={styles.list}>
          {friends.map((friend) => (
            <div key={friend.id} style={styles.card}>
              <div style={styles.userInfo} onClick={() => onOpenProfile(friend.id)}>
                <div style={styles.avatar}>
                  <UserAvatarIcon size={20} />
                </div>
                <div>
                  <span style={styles.userText}>@{friend.username}</span>
                  <span style={styles.subTitle}>Connected Developer</span>
                </div>
              </div>

              <button
                onClick={() => onStartChat(friend.id, friend.username)}
                style={styles.msgBtn}
              >
                Message
              </button>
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
  msgBtn: { backgroundColor: '#260a0f', border: '1px solid #ef4444', color: '#ef4444', padding: '6px 16px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' },
};