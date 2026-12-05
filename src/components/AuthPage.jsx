// src/components/AuthPage.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { BulbIcon } from './Icons';
import { validatePythonIdentifier } from '../lib/validateUsername';

export default function AuthPage({ onAuthSuccess, onRecoveryStart, initialMode = 'signin' }) {
  // Modes: 'signin' | 'signup' | 'forgot_email' | 'forgot_otp' | 'forgot_newpass'
  const [authMode, setAuthMode] = useState(initialMode);

  useEffect(() => {
    if (initialMode) {
      setAuthMode(initialMode);
    }
  }, [initialMode]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [username, setUsername] = useState('');

  // OTP Verification States
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // 1. Sign In & Sign Up Handler
  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');

    if (authMode === 'signup') {
      const check = validatePythonIdentifier(username);
      if (!check.valid) {
        setErrorMsg(check.error);
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        setErrorMsg('Password kam se kam 6 characters ka hona chahiye!');
        setLoading(false);
        return;
      }
    }

    try {
      if (authMode === 'signup') {
        const cleanUsername = username.trim();
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              username: cleanUsername,
              display_name: cleanUsername,
            },
          },
        });

        if (error) throw error;

        if (data?.session) {
          await supabase.auth.signOut();
        }

        setAwaitingOtp(true);
        setInfoMsg(`Verification code aapke email (${email}) par bhej diya gaya hai!`);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
        onAuthSuccess();
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 2. Signup OTP Verification (Supports both 6 and 8 digit OTP)
  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otpCode.trim(),
        type: 'signup',
      });

      if (error) throw error;

      if (data?.session) {
        onAuthSuccess();
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (!signInErr) {
          onAuthSuccess();
        } else {
          setInfoMsg('Email verify ho gaya! Ab aap sign in kar sakte hain.');
          setAwaitingOtp(false);
          setAuthMode('signin');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Galat ya expired OTP code!');
    } finally {
      setLoading(false);
    }
  };

  // 3. Forgot Password - Step 1: Send Recovery OTP
  const handleSendResetOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Kripya apna email address enter karein!');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (error) throw error;

      setAuthMode('forgot_otp');
      setOtpCode('');
      setInfoMsg(`Password reset code aapke email (${email}) par bhej diya gaya hai!`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 4. Forgot Password - Step 2: Verify Recovery OTP (Supports both 6 and 8 digit OTP)
  const handleVerifyRecoveryOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      // App.jsx ko signal bhejo ki recovery process active hai
      if (onRecoveryStart) onRecoveryStart();

      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otpCode.trim(),
        type: 'recovery',
      });

      if (error) throw error;

      // Ab screen new password form par freeze rahegi bina dashboard par jump kiye
      setAuthMode('forgot_newpass');
      setInfoMsg('Code verified! Ab apna naya password set karein.');
    } catch (err) {
      setErrorMsg(err.message || 'Galat ya expired reset code!');
    } finally {
      setLoading(false);
    }
  };

  // 5. Forgot Password - Step 3: Update New Password
  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setErrorMsg('Naya password kam se kam 6 characters ka hona chahiye!');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Dono password match nahi kar rahe!');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      alert('Password successfully update ho gaya hai!');
      onAuthSuccess();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Resend Helper
  const handleResendSignupOtp = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
      });
      if (error) throw error;
      setInfoMsg('Naya verification code dobara bhej diya gaya hai!');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.glowOrb} />

      <div style={styles.card}>
        <div style={styles.brandBox}>
          <BulbIcon size={42} glow={true} />
          <h1 style={styles.brandTitle}>SolveNet</h1>
          <p style={styles.tagline}>Debug & Solve Technical Obstacles Together</p>
        </div>

        {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}
        {infoMsg && <div style={styles.infoBox}>{infoMsg}</div>}

        {/* 1. SIGNUP OTP SCREEN */}
        {awaitingOtp ? (
          <form onSubmit={handleVerifySignupOtp} style={styles.form}>
            <div>
              <label style={styles.label}>Enter Verification Code (8 digits)</label>
              <input
                type="text"
                maxLength={8}
                placeholder="12345678"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                required
                style={{
                  ...styles.input,
                  textAlign: 'center',
                  letterSpacing: '5px',
                  fontSize: '20px',
                  fontWeight: 'bold',
                }}
              />
              <span style={styles.subHint}>
                Check inbox or spam folder of <strong>{email}</strong>
              </span>
            </div>

            <button type="submit" disabled={loading || otpCode.length < 8} style={styles.submitBtn}>
              {loading ? 'Verifying Code...' : 'Confirm & Enter SolveNet'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
              <button type="button" onClick={handleResendSignupOtp} disabled={loading} style={styles.textLinkBtn}>
                Resend Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setAwaitingOtp(false);
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                style={styles.textLinkBtn}
              >
                Edit Email / Back
              </button>
            </div>
          </form>
        ) : authMode === 'forgot_email' ? (
          /* 2. FORGOT PASSWORD - STEP 1 (EMAIL PROMPT) */
          <form onSubmit={handleSendResetOtp} style={styles.form}>
            <div>
              <label style={styles.label}>Registered Email Address</label>
              <input
                type="email"
                placeholder="developer@solvenet.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={styles.input}
              />
              <span style={styles.subHint}>
                Hum is email par recovery code bhejenge.
              </span>
            </div>

            <button type="submit" disabled={loading} style={styles.submitBtn}>
              {loading ? 'Sending Code...' : 'Send Reset Code'}
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setErrorMsg('');
                setInfoMsg('');
              }}
              style={{ ...styles.textLinkBtn, alignSelf: 'center', marginTop: '10px' }}
            >
              ← Back to Sign In
            </button>
          </form>
        ) : authMode === 'forgot_otp' ? (
          /* 3. FORGOT PASSWORD - STEP 2 (OTP VERIFY) */
          <form onSubmit={handleVerifyRecoveryOtp} style={styles.form}>
            <div>
              <label style={styles.label}>Enter Password Reset Code</label>
              <input
                type="text"
                maxLength={8}
                placeholder="12345678"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                required
                style={{
                  ...styles.input,
                  textAlign: 'center',
                  letterSpacing: '5px',
                  fontSize: '20px',
                  fontWeight: 'bold',
                }}
              />
              <span style={styles.subHint}>
                Sent to <strong>{email}</strong>
              </span>
            </div>

            <button type="submit" disabled={loading || otpCode.length < 8} style={styles.submitBtn}>
              {loading ? 'Verifying...' : 'Verify Code'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px' }}>
              <button type="button" onClick={handleSendResetOtp} disabled={loading} style={styles.textLinkBtn}>
                Resend Reset Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('forgot_email');
                  setErrorMsg('');
                }}
                style={styles.textLinkBtn}
              >
                Change Email
              </button>
            </div>
          </form>
        ) : authMode === 'forgot_newpass' ? (
          /* 4. FORGOT PASSWORD - STEP 3 (NEW PASSWORD) */
          <form onSubmit={handleUpdatePassword} style={styles.form}>
            <div style={{ textAlign: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', color: '#10b981', fontWeight: 'bold' }}>
                Account Verified! Naya password banayein
              </span>
            </div>

            <div>
              <label style={styles.label}>Create New Password</label>
              <input
                type="password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div>
              <label style={styles.label}>Confirm New Password</label>
              <input
                type="password"
                placeholder="Repeat new password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <button type="submit" disabled={loading} style={styles.submitBtn}>
              {loading ? 'Updating Password...' : 'Save New Password & Enter SolveNet'}
            </button>
          </form>
        ) : (
          /* 5. NORMAL SIGN IN / SIGN UP FORM */
          <form onSubmit={handleAuth} style={styles.form}>
            {authMode === 'signup' && (
              <div>
                <label style={styles.label}>
                  Username <span style={{ color: '#ef4444', fontSize: '10px' }}>(Identifier Name Rules)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dev_ShyamSundar"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  style={styles.input}
                />
              </div>
            )}

            <div>
              <label style={styles.label}>Email Address</label>
              <input
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ ...styles.label, marginBottom: 0 }}>Password</label>
                {authMode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('forgot_email');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    style={styles.forgotBtn}
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <button type="submit" disabled={loading} style={styles.submitBtn}>
              {loading
                ? 'Processing...'
                : authMode === 'signup'
                ? 'Send Verification Code'
                : 'Enter SolveNet'}
            </button>
          </form>
        )}

        {/* BOTTOM SWITCHER */}
        {!awaitingOtp && !authMode.startsWith('forgot') && (
          <div style={styles.footer}>
            <span style={{ color: '#71717a', fontSize: '13px' }}>
              {authMode === 'signup' ? 'Already registered?' : 'New problem solver?'}
            </span>
            <button
              onClick={() => {
                setAuthMode(authMode === 'signup' ? 'signin' : 'signup');
                setErrorMsg('');
                setInfoMsg('');
              }}
              style={styles.switchBtn}
            >
              {authMode === 'signup' ? 'Sign In' : 'Create Account'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#070709',
    padding: '20px',
    position: 'relative',
    overflow: 'hidden',
  },
  glowOrb: {
    position: 'absolute',
    width: '450px',
    height: '450px',
    backgroundColor: '#ef4444',
    filter: 'blur(160px)',
    opacity: 0.12,
    borderRadius: '50%',
    pointerEvents: 'none',
  },
  card: {
    width: '100%',
    maxWidth: '420px',
    backgroundColor: '#0e0e13',
    border: '1px solid #24161a',
    borderRadius: '16px',
    padding: '36px 32px',
    boxShadow: '0 0 35px rgba(239, 68, 68, 0.12), 0 25px 50px -12px rgba(0, 0, 0, 0.8)',
    zIndex: 10,
    position: 'relative',
  },
  brandBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '24px',
  },
  brandTitle: {
    fontSize: '28px',
    fontWeight: '800',
    color: '#ffffff',
    marginTop: '12px',
    letterSpacing: '-0.5px',
  },
  tagline: {
    fontSize: '13px',
    color: '#8e8e99',
    marginTop: '4px',
    textAlign: 'center',
  },
  form: { display: 'flex', flexDirection: 'column', gap: '15px' },
  label: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#a1a1aa',
    marginBottom: '6px',
    display: 'block',
    letterSpacing: '0.4px',
  },
  subHint: {
    fontSize: '11px',
    color: '#71717a',
    marginTop: '6px',
    display: 'block',
    textAlign: 'center',
  },
  input: {
    width: '100%',
    padding: '12px 14px',
    backgroundColor: '#08080a',
    border: '1px solid #262633',
    borderRadius: '8px',
    color: '#ffffff',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  submitBtn: {
    marginTop: '6px',
    padding: '12px',
    backgroundColor: '#ef4444',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '14px',
    cursor: 'pointer',
    boxShadow: '0 0 18px rgba(239, 68, 68, 0.45)',
  },
  footer: {
    marginTop: '22px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '8px',
  },
  switchBtn: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontWeight: '700',
    fontSize: '13px',
    cursor: 'pointer',
    padding: 0,
  },
  forgotBtn: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontSize: '11px',
    fontWeight: '600',
    cursor: 'pointer',
    padding: 0,
  },
  textLinkBtn: {
    background: 'none',
    border: 'none',
    color: '#a1a1aa',
    fontSize: '12px',
    cursor: 'pointer',
    textDecoration: 'underline',
    padding: 0,
  },
  errorBox: {
    backgroundColor: '#2b0c10',
    border: '1px solid #ef4444',
    color: '#fca5a5',
    padding: '10px 12px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '14px',
  },
  infoBox: {
    backgroundColor: '#062817',
    border: '1px solid #10b981',
    color: '#6ee7b7',
    padding: '10px 12px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '14px',
  },
};