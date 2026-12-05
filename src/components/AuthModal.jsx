import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { X, Lock, Mail, User } from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (isSignUp) {
        // Sign Up with metadata for our PostgreSQL trigger
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username.trim(),
              display_name: username.trim(),
            },
          },
        });
        if (error) throw error;
        alert('Account created successfully! Check your email if verification is required.');
      } else {
        // Sign In
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
      onAuthSuccess();
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2>{isSignUp ? 'Create SolveNet Account' : 'Welcome Back'}</h2>
          <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
        </div>

        {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

        <form onSubmit={handleAuth} style={styles.form}>
          {isSignUp && (
            <div style={styles.inputGroup}>
              <User size={18} style={styles.inputIcon} />
              <input
                type="text"
                placeholder="Username (e.g. dev_shyam)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={styles.input}
              />
            </div>
          )}

          <div style={styles.inputGroup}>
            <Mail size={18} style={styles.inputIcon} />
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.inputGroup}>
            <Lock size={18} style={styles.inputIcon} />
            <input
              type="password"
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Log In')}
          </button>
        </form>

        <div style={styles.footer}>
          <span>{isSignUp ? 'Already have an account?' : "Don't have an account?"}</span>
          <button 
            type="button" 
            onClick={() => { setIsSignUp(!isSignUp); setErrorMsg(''); }}
            style={styles.switchBtn}
          >
            {isSignUp ? 'Log In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(4px)',
  },
  modal: {
    backgroundColor: '#18181b',
    border: '1px solid #27272a',
    borderRadius: '12px',
    width: '90%',
    maxWidth: '400px',
    padding: '24px',
    color: '#fafafa',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '20px',
  },
  closeBtn: {
    background: 'transparent', border: 'none', color: '#a1a1aa',
    cursor: 'pointer',
  },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  inputGroup: {
    display: 'flex', alignItems: 'center',
    backgroundColor: '#27272a',
    borderRadius: '8px',
    padding: '0 12px',
    border: '1px solid #3f3f46',
  },
  inputIcon: { color: '#a1a1aa', marginRight: '8px' },
  input: {
    width: '100%',
    padding: '12px 0',
    background: 'transparent',
    border: 'none',
    color: '#fafafa',
    outline: 'none',
    fontSize: '14px',
  },
  submitBtn: {
    marginTop: '6px',
    padding: '12px',
    backgroundColor: '#10b981',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '15px',
  },
  footer: {
    marginTop: '20px',
    textAlign: 'center',
    fontSize: '13px',
    color: '#a1a1aa',
    display: 'flex',
    justifyContent: 'center',
    gap: '6px',
  },
  switchBtn: {
    background: 'none', border: 'none', color: '#10b981',
    cursor: 'pointer', fontWeight: 'bold', padding: 0,
  },
  errorBox: {
    backgroundColor: '#ef444420',
    border: '1px solid #ef4444',
    color: '#f87171',
    padding: '10px',
    borderRadius: '6px',
    marginBottom: '14px',
    fontSize: '13px',
  },
};