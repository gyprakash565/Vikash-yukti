// src/components/MessagesView.jsx
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { MessagesGlowIcon, UserAvatarIcon } from './Icons';

export default function MessagesView({ currentUser, defaultTargetFriendId }) {
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [activeFriend, setActiveFriend] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!currentUser) return;
    loadConnections();
  }, [currentUser]);

  // Load friends and pending requests
  const loadConnections = async () => {
    setLoading(true);

    const { data: friendships } = await supabase
      .from('friendships')
      .select(`
        id, status, sender_id, receiver_id,
        sender:sender_id(id, username),
        receiver:receiver_id(id, username)
      `)
      .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`);

    const acceptedList = [];
    const pendingList = [];

    friendships?.forEach((item) => {
      const otherUser = item.sender_id === currentUser.id ? item.receiver : item.sender;
      if (item.status === 'accepted') {
        acceptedList.push({ ...otherUser, friendshipId: item.id });
      } else if (item.status === 'pending' && item.receiver_id === currentUser.id) {
        pendingList.push({ ...item.sender, friendshipId: item.id });
      }
    });

    setFriends(acceptedList);
    setPendingRequests(pendingList);

    // If pre-selected friend to chat with
    if (defaultTargetFriendId) {
      const target = acceptedList.find((f) => f.id === defaultTargetFriendId);
      if (target) setActiveFriend(target);
    } else if (acceptedList.length > 0 && !activeFriend) {
      setActiveFriend(acceptedList[0]);
    }

    setLoading(false);
  };

  // Accept a pending friend request
  const handleAcceptRequest = async (friendshipId) => {
    await supabase
      .from('friendships')
      .update({ status: 'accepted', updated_at: new Date() })
      .eq('id', friendshipId);

    loadConnections();
  };

  // Reject / Remove request
  const handleRejectRequest = async (friendshipId) => {
    await supabase.from('friendships').delete().eq('id', friendshipId);
    loadConnections();
  };

  // Fetch messages and subscribe to Realtime channel
  useEffect(() => {
    if (!activeFriend || !currentUser) return;

    // 1. Fetch message history
    const fetchChatHistory = async () => {
      const { data } = await supabase
        .from('direct_messages')
        .select('*')
        .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${activeFriend.id}),and(sender_id.eq.${activeFriend.id},receiver_id.eq.${currentUser.id})`)
        .order('created_at', { ascending: true });

      setMessages(data || []);
      scrollToBottom();
    };

    fetchChatHistory();

    // 2. Realtime listener for incoming messages
    const channel = supabase
      .channel(`chat_${currentUser.id}_${activeFriend.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages' },
        (payload) => {
          const msg = payload.new;
          if (
            (msg.sender_id === currentUser.id && msg.receiver_id === activeFriend.id) ||
            (msg.sender_id === activeFriend.id && msg.receiver_id === currentUser.id)
          ) {
            setMessages((prev) => [...prev, msg]);
            scrollToBottom();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeFriend, currentUser]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeFriend) return;

    const textToSend = newMessage.trim();
    setNewMessage('');

    const { error } = await supabase.from('direct_messages').insert([
      {
        sender_id: currentUser.id,
        receiver_id: activeFriend.id,
        content: textToSend,
      },
    ]);

    if (error) {
      alert(error.message);
    }
  };

  if (loading) {
    return <div style={{ color: '#ef4444', textAlign: 'center', padding: '40px' }}>Loading connections...</div>;
  }

  return (
    <div style={chatStyles.container}>
      {/* Sidebar: Requests & Friend List */}
      <div style={chatStyles.sidebar}>
        {/* Pending Requests */}
        {pendingRequests.length > 0 && (
          <div style={chatStyles.requestSection}>
            <span style={chatStyles.sectionTitle}>Friend Requests ({pendingRequests.length})</span>
            {pendingRequests.map((req) => (
              <div key={req.friendshipId} style={chatStyles.requestCard}>
                <span style={{ fontSize: '13px', fontWeight: 'bold' }}>@{req.username}</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button onClick={() => handleAcceptRequest(req.friendshipId)} style={chatStyles.smallAcceptBtn}>
                    ✓
                  </button>
                  <button onClick={() => handleRejectRequest(req.friendshipId)} style={chatStyles.smallRejectBtn}>
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Accepted Friends List */}
        <span style={chatStyles.sectionTitle}>Active Connections ({friends.length})</span>
        {friends.length === 0 ? (
          <p style={{ color: '#52525b', fontSize: '13px', padding: '10px 0' }}>
            No friends yet. Visit public profiles to add solvers!
          </p>
        ) : (
          friends.map((friend) => {
            const isSelected = activeFriend?.id === friend.id;
            return (
              <button
                key={friend.id}
                onClick={() => setActiveFriend(friend)}
                style={{
                  ...chatStyles.friendItem,
                  backgroundColor: isSelected ? '#240a0e' : 'transparent',
                  borderLeft: isSelected ? '3px solid #ef4444' : '3px solid transparent',
                  color: isSelected ? '#ef4444' : '#fafafa',
                }}
              >
                <UserAvatarIcon size={18} />
                <span style={{ fontWeight: '600', fontSize: '13px' }}>@{friend.username}</span>
              </button>
            );
          })
        )}
      </div>

      {/* Main Chat Screen */}
      <div style={chatStyles.chatArea}>
        {activeFriend ? (
          <>
            {/* Chat Header */}
            <div style={chatStyles.chatHeader}>
              <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#ffffff' }}>
                Chat with <span style={{ color: '#ef4444' }}>@{activeFriend.username}</span>
              </span>
            </div>

            {/* Message Feed */}
            <div style={chatStyles.messageList}>
              {messages.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#71717a', margin: 'auto' }}>
                  Say hi to start the technical discussion!
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = m.sender_id === currentUser.id;
                  return (
                    <div
                      key={m.id}
                      style={{
                        ...chatStyles.messageRow,
                        justifyContent: isMine ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          ...chatStyles.messageBubble,
                          backgroundColor: isMine ? '#260a0f' : '#14141c',
                          borderColor: isMine ? '#ef4444' : '#22222e',
                          color: '#fafafa',
                        }}
                      >
                        <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.4' }}>{m.content}</p>
                        <span style={chatStyles.msgTime}>
                          {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} style={chatStyles.inputArea}>
              <input
                type="text"
                placeholder={`Message @${activeFriend.username}...`}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                style={chatStyles.chatInput}
              />
              <button type="submit" style={chatStyles.sendBtn}>
                Send
              </button>
            </form>
          </>
        ) : (
          <div style={chatStyles.noChatSelected}>
            <MessagesGlowIcon size={46} />
            <p style={{ marginTop: '12px', color: '#71717a' }}>Select a friend to open private conversation.</p>
          </div>
        )}
      </div>
    </div>
  );
}

const chatStyles = {
  container: { display: 'flex', height: '560px', backgroundColor: '#0d0d12', border: '1px solid #1f1f2b', borderRadius: '12px', overflow: 'hidden' },
  sidebar: { width: '240px', borderRight: '1px solid #1f1f2b', backgroundColor: '#09090c', padding: '16px 12px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' },
  sectionTitle: { fontSize: '11px', fontWeight: '700', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' },
  requestSection: { marginBottom: '14px', borderBottom: '1px solid #1a1a24', paddingBottom: '10px' },
  requestCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#14141c', padding: '8px 10px', borderRadius: '6px', marginBottom: '6px' },
  smallAcceptBtn: { background: '#10b981', border: 'none', color: '#fff', borderRadius: '4px', width: '24px', height: '24px', cursor: 'pointer', fontWeight: 'bold' },
  smallRejectBtn: { background: '#ef4444', border: 'none', color: '#fff', borderRadius: '4px', width: '24px', height: '24px', cursor: 'pointer', fontWeight: 'bold' },
  friendItem: { display: 'flex', alignItems: 'center', gap: '8px', padding: '10px', border: 'none', borderRadius: '4px', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 0.2s' },
  chatArea: { flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#0d0d12' },
  chatHeader: { padding: '14px 18px', borderBottom: '1px solid #1f1f2b', backgroundColor: '#0a0a0f' },
  messageList: { flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' },
  messageRow: { display: 'flex' },
  messageBubble: { maxWidth: '75%', padding: '10px 14px', borderRadius: '10px', border: '1px solid', position: 'relative' },
  msgTime: { display: 'block', fontSize: '10px', color: '#71717a', textAlign: 'right', marginTop: '4px' },
  inputArea: { display: 'flex', padding: '12px 16px', borderTop: '1px solid #1f1f2b', gap: '10px', backgroundColor: '#0a0a0f' },
  chatInput: { flex: 1, backgroundColor: '#14141c', border: '1px solid #282836', color: '#fff', padding: '10px 14px', borderRadius: '8px', outline: 'none', fontSize: '13px' },
  sendBtn: { backgroundColor: '#ef4444', color: '#fff', border: 'none', padding: '0 18px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' },
  noChatSelected: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
};