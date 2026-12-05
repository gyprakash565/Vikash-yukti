// src/components/Navbar.jsx
import { useState, useEffect } from 'react';
import { BulbIcon, MenuIcon, UserAvatarIcon } from './Icons';
import { supabase } from '../lib/supabaseClient';

export default function Navbar({ user, onToggleDrawer, onOpenProfile, onBrandClick }) {
  const [currentUsername, setCurrentUsername] = useState(
    user?.user_metadata?.username || user?.email?.split('@')[0] || 'solver'
  );

  useEffect(() => {
    if (!user) return;
    
    // Fetch live sanitized username from public.profiles table
    const fetchLiveProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', user.id)
        .maybeSingle();

      if (data?.username) {
        setCurrentUsername(data.username);
      }
    };

    fetchLiveProfile();
  }, [user]);

  return (
    <header style={styles.header}>
      {/* 1. Left: Drawer Hamburger Trigger */}
      <button onClick={onToggleDrawer} style={styles.menuBtn} title="Toggle Sidebar">
        <MenuIcon size={24} />
      </button>

      {/* 2. Center: Glowing Bulb + SolveNet Brand */}
      <div onClick={onBrandClick} style={styles.brandContainer}>
        <BulbIcon size={28} glow={true} />
        <span style={styles.brandTitle}>SolveNet</span>
      </div>

      {/* 3. Right: @username + Profile Icon (Matching sketch) */}
      <div onClick={onOpenProfile} style={styles.userProfilePill} title="View My Profile">
        <span style={styles.userText}>@{currentUsername}</span>
        <div style={styles.avatarCircle}>
          <UserAvatarIcon size={16} />
        </div>
      </div>
    </header>
  );
}

const styles = {
  header: {
    height: '62px',
    backgroundColor: '#0c0c10',
    borderBottom: '1px solid #1f1f28',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 20px',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
  },
  menuBtn: {
    background: 'none',
    border: 'none',
    color: '#f4f4f5',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    padding: '8px',
    borderRadius: '6px',
  },
  brandContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer',
    userSelect: 'none',
  },
  brandTitle: {
    fontSize: '22px',
    fontWeight: '800',
    letterSpacing: '-0.5px',
    color: '#ffffff',
    textShadow: '0 0 12px rgba(255,255,255,0.2)',
  },
  userProfilePill: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#13131a',
    border: '1px solid #282836',
    padding: '5px 12px 5px 14px',
    borderRadius: '24px',
    cursor: 'pointer',
    transition: 'border 0.2s',
  },
  userText: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#e4e4e7',
  },
  avatarCircle: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: '#271014',
    border: '1px solid #ef4444',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ef4444',
  },
};