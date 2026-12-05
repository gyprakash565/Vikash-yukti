// src/App.jsx
import { useState, useEffect } from 'react';
import { supabase } from './lib/supabaseClient';
import Navbar from './components/Navbar';
import SidebarDrawer from './components/SidebarDrawer';
import AuthPage from './components/AuthPage';
import ProblemCard from './components/ProblemCard';
import CreateProblemModal from './components/CreateProblemModal';
import CreateSolutionModal from './components/CreateSolutionModal';
import ProblemDetail from './components/ProblemDetail';
import UserProfile from './components/UserProfile';
import MessagesView from './components/MessagesView';
import GlobalUserSearch from './components/GlobalUserSearch';
import NotificationsView from './components/NotificationsView';
import FriendsView from './components/FriendsView';
import { 
  PlusIcon, 
  SearchIcon, 
  BulbIcon, 
  WorkspaceGlowIcon, 
  SettingsGlowIcon 
} from './components/Icons';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [solveProblemId, setSolveProblemId] = useState(null);

  // Navigation views: 'feed' | 'search' | 'notifications' | 'messages' | 'friends' | 'detail' | 'profile' | 'workspace' | 'settings'
  const [currentView, setCurrentView] = useState('feed');
  const [selectedProblemId, setSelectedProblemId] = useState(null);
  
  const [viewingProfileId, setViewingProfileId] = useState(null);
  const [targetChatFriendId, setTargetChatFriendId] = useState(null);

  // Glow badges state
  const [hasNotification, setHasNotification] = useState(false);
  const [hasUnreadMessage, setHasUnreadMessage] = useState(false);

  const [problems, setProblems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthChecking(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsResettingPassword(true);
      }
      setUser(session?.user ?? null);
      setAuthChecking(false);
    });

    fetchProblems();

    return () => subscription.unsubscribe();
  }, []);

  const checkGlowBadges = async () => {
    if (!user) return;

    // Check pending friend requests
    const { count: reqCount } = await supabase
      .from('friendships')
      .select('id', { count: 'exact', head: true })
      .eq('receiver_id', user.id)
      .eq('status', 'pending');

    setHasNotification((reqCount || 0) > 0);
  };

  useEffect(() => {
    if (!user) return;
    checkGlowBadges();

    const channel = supabase
      .channel('app_realtime_alerts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'friendships' },
        (payload) => {
          if (payload.new.receiver_id === user.id && payload.new.status === 'pending') {
            setHasNotification(true);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages' },
        (payload) => {
          if (payload.new.receiver_id === user.id && currentView !== 'messages') {
            setHasUnreadMessage(true);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, currentView]);

  const fetchProblems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('problems')
      .select('*, profiles:author_id(username, display_name)')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setProblems(data);
    }
    setLoading(false);
  };

  const handleToggleUpvote = async (problemId) => {
    if (!user) return;
    try {
      await supabase.rpc('toggle_upvote', { target_problem_id: problemId });
      fetchProblems();
    } catch (err) {
      console.error(err);
    }
  };

  // Direct delete from feed
  const handleDeleteProblemFromFeed = async (problemId) => {
    if (!window.confirm("Pakka is post ko delete karna hai? Iske saare solutions aur comments bhi permanently delete ho jayenge!")) return;
    try {
      const { error } = await supabase.from('problems').delete().eq('id', problemId);
      if (error) throw error;
      setProblems((prev) => prev.filter((p) => p.id !== problemId));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleOpenUserProfile = (authorId) => {
    setViewingProfileId(authorId);
    setCurrentView('profile');
  };

  const handleStartChatWith = (friendId) => {
    setTargetChatFriendId(friendId);
    setHasUnreadMessage(false);
    setCurrentView('messages');
  };

  const handleViewChange = (view) => {
    if (view === 'profile') setViewingProfileId(user.id);
    if (view === 'notifications') setHasNotification(false);
    if (view === 'messages') setHasUnreadMessage(false);

    setCurrentView(view);
    setSelectedProblemId(null);
  };

  const filteredProblems = problems.filter((prob) => {
    return (
      prob.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prob.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  if (authChecking) {
    return (
      <div style={appLayout.loadingScreen}>
        <BulbIcon size={36} glow={true} />
        <span style={{ color: '#ef4444', fontWeight: 'bold', marginTop: '12px' }}>
          Loading SolveNet Engine...
        </span>
      </div>
    );
  }

  // Agar user logged out hai ya password reset mode active hai
  if (!user || isResettingPassword) {
    return (
      <AuthPage 
        initialMode={isResettingPassword ? 'forgot_newpass' : 'signin'}
        onRecoveryStart={() => setIsResettingPassword(true)}
        onAuthSuccess={() => {
          setIsResettingPassword(false);
          fetchProblems();
        }} 
      />
    );
  }

  const currentSidebarWidth = isSidebarExpanded ? '240px' : '68px';

  return (
    <div style={appLayout.container}>
      {/* 1. Top Navbar */}
      <Navbar
        user={user}
        onToggleDrawer={() => setIsSidebarExpanded(!isSidebarExpanded)}
        onOpenProfile={() => {
          setViewingProfileId(user.id);
          setCurrentView('profile');
        }}
        onBrandClick={() => {
          setCurrentView('feed');
          setSelectedProblemId(null);
        }}
      />

      {/* 2. Fixed Collapsible Sidebar */}
      <SidebarDrawer
        isOpen={isSidebarExpanded}
        currentView={currentView}
        onViewChange={handleViewChange}
        hasNotification={hasNotification}
        hasUnreadMessage={hasUnreadMessage}
      />

      {/* 3. Main Central Content */}
      <div
        style={{
          ...appLayout.mainWrapper,
          marginLeft: currentSidebarWidth,
          transition: 'margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <main style={appLayout.mainContent}>
          {/* VIEW: NOTIFICATIONS */}
          {currentView === 'notifications' && (
            <NotificationsView
              currentUser={user}
              onOpenProfile={(id) => handleOpenUserProfile(id)}
              onRefreshBadges={checkGlowBadges}
            />
          )}

          {/* VIEW: FRIENDS / FOLLOWING */}
          {currentView === 'friends' && (
            <FriendsView
              currentUser={user}
              onOpenProfile={(id) => handleOpenUserProfile(id)}
              onStartChat={(id) => handleStartChatWith(id)}
            />
          )}

          {/* VIEW: GLOBAL USER SEARCH */}
          {currentView === 'search' && (
            <GlobalUserSearch
              currentUser={user}
              onOpenProfile={(id) => handleOpenUserProfile(id)}
              onStartChat={(friendId) => handleStartChatWith(friendId)}
            />
          )}

          {/* VIEW: PROBLEM DETAIL */}
          {currentView === 'detail' && selectedProblemId && (
            <ProblemDetail
              problemId={selectedProblemId}
              onBack={() => {
                setCurrentView('feed');
                setSelectedProblemId(null);
                fetchProblems();
              }}
              user={user}
            />
          )}

          {/* VIEW: USER PROFILE / MYSELF */}
          {currentView === 'profile' && (
            <UserProfile
              profileUserId={viewingProfileId || user.id}
              currentUser={user}
              onBack={() => setCurrentView('feed')}
              onSelectProblem={(id) => {
                setSelectedProblemId(id);
                setCurrentView('detail');
              }}
              onStartChat={(targetFriendId) => handleStartChatWith(targetFriendId)}
            />
          )}

          {/* VIEW: COMMUNITY FEED */}
          {currentView === 'feed' && (
            <div style={appLayout.feedContainer}>
              <div style={appLayout.searchRow}>
                <button
                  onClick={() => setIsCreateOpen(true)}
                  style={appLayout.createProblemBtn}
                  title="Post New Problem"
                >
                  <PlusIcon size={24} />
                </button>

                <div style={appLayout.searchBox}>
                  <SearchIcon size={18} />
                  <input
                    type="text"
                    placeholder="Search SolveNet..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={appLayout.searchInput}
                  />
                </div>
              </div>

              {loading ? (
                <p style={{ textAlign: 'center', color: '#71717a', padding: '40px' }}>Loading posts...</p>
              ) : filteredProblems.length === 0 ? (
                <div style={appLayout.emptyState}>
                  <BulbIcon size={32} glow={false} />
                  <p style={{ marginTop: '10px' }}>No problems found. Hit (+) to create the first one!</p>
                </div>
              ) : (
                filteredProblems.map((prob) => (
                  <ProblemCard
                    key={prob.id}
                    problem={prob}
                    currentUserId={user.id}
                    onOpenDetail={() => {
                      setSelectedProblemId(prob.id);
                      setCurrentView('detail');
                    }}
                    onAuthorClick={(authorId) => handleOpenUserProfile(authorId)}
                    onSolveClick={() => setSolveProblemId(prob.id)}
                    onUpvoteToggle={() => handleToggleUpvote(prob.id)}
                    onDeleteProblem={handleDeleteProblemFromFeed}
                  />
                ))
              )}
            </div>
          )}

          {/* VIEW: WORKSPACE */}
          {currentView === 'workspace' && (
            <div style={appLayout.placeholderView}>
              <WorkspaceGlowIcon size={52} />
              <h2 style={{ marginTop: '16px', color: '#ffffff', fontSize: '24px' }}>Solver Workspace</h2>
              <p style={{ color: '#8e8e99', fontSize: '14px', marginTop: '6px' }}>
                Track active code drafts, saved problem threads, and pending solutions.
              </p>
            </div>
          )}

          {/* VIEW: MESSAGES (REALTIME CHAT) */}
          {currentView === 'messages' && (
            <MessagesView
              currentUser={user}
              defaultTargetFriendId={targetChatFriendId}
            />
          )}

          {/* VIEW: SETTINGS */}
          {currentView === 'settings' && (
            <div style={appLayout.placeholderView}>
              <SettingsGlowIcon size={52} />
              <h2 style={{ marginTop: '16px', color: '#ffffff', fontSize: '24px' }}>System Settings</h2>
              <p style={{ color: '#8e8e99', fontSize: '14px', marginTop: '6px' }}>
                Manage notification preferences, API keys, and account security.
              </p>
            </div>
          )}
        </main>
      </div>

      {/* MODALS */}
      <CreateProblemModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onProblemCreated={() => fetchProblems()}
        user={user}
      />

      {solveProblemId && (
        <CreateSolutionModal
          isOpen={!!solveProblemId}
          onClose={() => setSolveProblemId(null)}
          problemId={solveProblemId}
          onSolutionAdded={() => {
            setSolveProblemId(null);
            fetchProblems();
          }}
          user={user}
        />
      )}
    </div>
  );
}

const appLayout = {
  container: { minHeight: '100vh', backgroundColor: '#08080a', color: '#fafafa' },
  loadingScreen: { minHeight: '100vh', backgroundColor: '#08080a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
  mainWrapper: { minHeight: 'calc(100vh - 62px)', overflowY: 'auto' },
  mainContent: { maxWidth: '840px', margin: '0 auto', padding: '24px 20px 80px' },
  feedContainer: { display: 'flex', flexDirection: 'column', gap: '20px' },
  searchRow: { display: 'flex', alignItems: 'center', gap: '12px' },
  createProblemBtn: { backgroundColor: '#160a0d', border: '1px solid #ef4444', color: '#ef4444', width: '46px', height: '46px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 0 14px rgba(239, 68, 68, 0.35)', flexShrink: 0 },
  searchBox: { flex: 1, display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#0e0e13', border: '1px solid #22222e', borderRadius: '10px', padding: '0 16px', height: '46px' },
  searchInput: { flex: 1, background: 'none', border: 'none', color: '#fafafa', fontSize: '14px', outline: 'none' },
  emptyState: { backgroundColor: '#0e0e13', border: '1px dashed #282836', borderRadius: '12px', padding: '50px 20px', textAlign: 'center', color: '#71717a' },
  placeholderView: { backgroundColor: '#0e0e13', border: '1px solid #22222e', borderRadius: '12px', padding: '70px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 30px rgba(0,0,0,0.5)' },
};