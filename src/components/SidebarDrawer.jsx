// src/components/SidebarDrawer.jsx
import { HomeSvg, SearchIcon, BellIcon, CommentSvg, FriendsIcon, BriefcaseSvg, UserAvatarIcon, SettingsSvg } from './Icons';
import { supabase } from '../lib/supabaseClient';

export default function SidebarDrawer({ 
  isOpen, 
  currentView, 
  onViewChange,
  hasNotification = false,
  hasUnreadMessage = false 
}) {
  const menuItems = [
    { id: 'feed', label: 'Home', icon: <HomeSvg size={20} /> },
    { id: 'search', label: 'Search', icon: <SearchIcon size={20} /> },
    { 
      id: 'notifications', 
      label: 'Notifications', 
      icon: <BellIcon size={20} />, 
      hasGlow: hasNotification 
    },
    { 
      id: 'messages', 
      label: 'Messages', 
      icon: <CommentSvg size={20} />, 
      hasGlow: hasUnreadMessage 
    },
    { id: 'friends', label: 'Friends', icon: <FriendsIcon size={20} /> },
    { id: 'workspace', label: 'Workspace', icon: <BriefcaseSvg size={20} /> },
    { id: 'profile', label: 'Myself', icon: <UserAvatarIcon size={20} /> },
    { id: 'settings', label: 'Settings', icon: <SettingsSvg size={20} /> },
  ];

  return (
    <aside
      style={{
        ...styles.sidebar,
        width: isOpen ? '240px' : '68px',
      }}
    >
      <nav style={styles.navStack}>
        {menuItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              title={!isOpen ? item.label : undefined}
              style={{
                ...styles.navItem,
                backgroundColor: isActive ? '#240a0e' : 'transparent',
                color: isActive ? '#ef4444' : item.hasGlow ? '#f87171' : '#a1a1aa',
                borderLeft: isActive ? '3px solid #ef4444' : '3px solid transparent',
                justifyContent: isOpen ? 'flex-start' : 'center',
                padding: isOpen ? '12px 20px' : '12px 0',
                boxShadow: isActive ? 'inset 10px 0 15px -8px rgba(239,68,68,0.35)' : 'none',
              }}
            >
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '24px' }}>
                {item.icon}
                
                {/* Glowing Indicator Dot (Only when notification/message is active) */}
                {item.hasGlow && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-2px',
                      right: '-2px',
                      width: '8px',
                      height: '8px',
                      backgroundColor: '#ef4444',
                      borderRadius: '50%',
                      boxShadow: '0 0 8px #ef4444, 0 0 14px #ef4444',
                    }}
                  />
                )}
              </div>
              {isOpen && (
                <span style={styles.navLabel}>{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div style={{ ...styles.footer, padding: isOpen ? '16px' : '12px 6px' }}>
        <button
          onClick={() => supabase.auth.signOut()}
          title="Sign Out"
          style={{
            ...styles.logoutBtn,
            padding: isOpen ? '10px' : '8px 4px',
            fontSize: isOpen ? '13px' : '11px',
          }}
        >
          {isOpen ? 'Sign Out' : 'Exit'}
        </button>
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    position: 'fixed',
    top: '62px',
    left: 0,
    bottom: 0,
    backgroundColor: '#0c0c10',
    borderRight: '1px solid #1f1f28',
    zIndex: 90,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    overflowX: 'hidden',
    userSelect: 'none',
  },
  navStack: { display: 'flex', flexDirection: 'column', paddingTop: '12px', gap: '3px' },
  navItem: { display: 'flex', alignItems: 'center', gap: '14px', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600', transition: 'all 0.2s ease', whiteSpace: 'nowrap', overflow: 'hidden' },
  navLabel: { letterSpacing: '0.3px' },
  footer: { borderTop: '1px solid #1a1a24' },
  logoutBtn: { width: '100%', backgroundColor: '#1b0d10', border: '1px solid #ef444440', borderRadius: '6px', color: '#ef4444', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s ease', whiteSpace: 'nowrap' },
};