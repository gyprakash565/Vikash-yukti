import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { X, Plus, Trash2, Code } from 'lucide-react';

export default function CreateSolutionModal({ isOpen, onClose, problemId, onSolutionAdded, user }) {
  const [planExplanation, setPlanExplanation] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [requiredTools, setRequiredTools] = useState('');
  const [codeFiles, setCodeFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleAddCodeFile = () => {
    setCodeFiles([...codeFiles, { filename: '', code: '' }]);
  };

  const handleRemoveCodeFile = (index) => {
    setCodeFiles(codeFiles.filter((_, idx) => idx !== index));
  };

  const handleCodeChange = (index, field, value) => {
    const updated = [...codeFiles];
    updated[index][field] = value;
    setCodeFiles(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Login required to submit a solution!');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const validCodeFiles = codeFiles.filter(item => item.filename.trim() || item.code.trim());

      const { data, error } = await supabase
        .from('solutions')
        .insert([
          {
            problem_id: problemId,
            solver_id: user.id,
            plan_explanation: planExplanation.trim(),
            difficulty,
            estimated_cost: estimatedCost.trim() || null,
            required_tools: requiredTools.trim() || null,
            code_files: validCodeFiles,
          },
        ])
        .select('*, profiles:solver_id(username, display_name)');

      if (error) throw error;

      setPlanExplanation('');
      setEstimatedCost('');
      setRequiredTools('');
      setCodeFiles([]);
      onSolutionAdded(data[0]);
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
          <h3>Propose Solution</h3>
          <button onClick={onClose} style={styles.closeBtn}><X size={18} /></button>
        </div>

        {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div>
            <label style={styles.label}>Detailed Solution / Strategy</label>
            <textarea
              rows={4}
              placeholder="Step-by-step how to resolve this..."
              value={planExplanation}
              onChange={(e) => setPlanExplanation(e.target.value)}
              required
              style={styles.textarea}
            />
          </div>

          <div style={styles.row}>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} style={styles.select}>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Expert">Expert</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Est. Cost (Optional)</label>
              <input
                type="text"
                placeholder="e.g. $0 or ₹500"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                style={styles.input}
              />
            </div>
          </div>

          <div>
            <label style={styles.label}>Required Tools / Libraries</label>
            <input
              type="text"
              placeholder="e.g. GCC 13, React 19, Soldering Kit"
              value={requiredTools}
              onChange={(e) => setRequiredTools(e.target.value)}
              style={styles.input}
            />
          </div>

          {/* Solution Multi-File Code Snippets */}
          <div style={styles.codeSection}>
            <div style={styles.codeHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Code size={16} color="#10b981" />
                <span style={{ fontSize: '13px', fontWeight: '600' }}>Solution Code Files</span>
              </div>
              <button type="button" onClick={handleAddCodeFile} style={styles.addBtn}>
                <Plus size={14} /> Add Code
              </button>
            </div>

            {codeFiles.map((file, idx) => (
              <div key={idx} style={styles.codeBox}>
                <div style={styles.codeBoxTop}>
                  <input
                    type="text"
                    placeholder="Filename (e.g. solution.cpp)"
                    value={file.filename}
                    onChange={(e) => handleCodeChange(idx, 'filename', e.target.value)}
                    style={styles.fileInput}
                  />
                  <button type="button" onClick={() => handleRemoveCodeFile(idx)} style={styles.delBtn}>
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea
                  rows={4}
                  placeholder="// Paste fixed code..."
                  value={file.code}
                  onChange={(e) => handleCodeChange(idx, 'code', e.target.value)}
                  style={styles.codeText}
                />
              </div>
            ))}
          </div>

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? 'Submitting Solution...' : 'Submit Solution'}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center',
    justifyContent: 'center', zIndex: 1100, backdropFilter: 'blur(3px)',
  },
  modal: {
    backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '10px',
    width: '90%', maxWidth: '580px', maxHeight: '85vh', overflowY: 'auto',
    padding: '20px', color: '#fafafa',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' },
  closeBtn: { background: 'none', border: 'none', color: '#a1a1aa', cursor: 'pointer' },
  form: { display: 'flex', flexDirection: 'column', gap: '12px' },
  label: { fontSize: '12px', color: '#a1a1aa', marginBottom: '4px', display: 'block' },
  input: { width: '100%', padding: '8px 10px', background: '#27272a', border: '1px solid #3f3f46', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' },
  select: { width: '100%', padding: '8px 10px', background: '#27272a', border: '1px solid #3f3f46', borderRadius: '6px', color: '#fff' },
  textarea: { width: '100%', padding: '8px 10px', background: '#27272a', border: '1px solid #3f3f46', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' },
  row: { display: 'flex', gap: '10px' },
  codeSection: { background: '#121214', border: '1px solid #27272a', borderRadius: '6px', padding: '10px' },
  codeHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  addBtn: { background: '#27272a', color: '#10b981', border: '1px solid #3f3f46', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' },
  codeBox: { background: '#1e1e24', padding: '8px', borderRadius: '6px', marginTop: '6px', border: '1px solid #333' },
  codeBoxTop: { display: 'flex', justifyContent: 'space-between', marginBottom: '6px' },
  fileInput: { background: '#27272a', border: '1px solid #3f3f46', color: '#10b981', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', width: '180px' },
  delBtn: { background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' },
  codeText: { width: '100%', background: '#141416', border: '1px solid #27272a', color: '#38bdf8', fontFamily: 'monospace', fontSize: '12px', padding: '6px', borderRadius: '4px', boxSizing: 'border-box' },
  submitBtn: { padding: '10px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', marginTop: '6px' },
  errorBox: { background: '#ef444420', border: '1px solid #ef4444', color: '#f87171', padding: '8px', borderRadius: '4px', fontSize: '12px', marginBottom: '10px' },
};