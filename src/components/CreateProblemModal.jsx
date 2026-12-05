import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { X, Plus, Trash2, Code, Link as LinkIcon, Image, Upload } from 'lucide-react';

export default function CreateProblemModal({ isOpen, onClose, onProblemCreated, user }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Programming');
  const [externalLink, setExternalLink] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Multi-file code snippet state: [{ filename: '', code: '' }]
  const [codeFiles, setCodeFiles] = useState([]);

  if (!isOpen) return null;

  // Code file add handler
  const handleAddCodeFile = () => {
    setCodeFiles([...codeFiles, { filename: '', code: '' }]);
  };

  // Code file delete handler
  const handleRemoveCodeFile = (index) => {
    setCodeFiles(codeFiles.filter((_, idx) => idx !== index));
  };

  // Update specific code file details
  const handleCodeChange = (index, field, value) => {
    const updated = [...codeFiles];
    updated[index][field] = value;
    setCodeFiles(updated);
  };

  // File selection with 2MB strict limit validation
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const maxSizeBytes = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSizeBytes) {
      alert("File size 2MB se zyada hai! Storage bachane ke liye kripya ise Google Drive par upload karein aur external link paste karein.");
      e.target.value = null;
      setMediaFile(null);
      return;
    }

    setMediaFile(file);
  };

  // Submit problem to Supabase
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg("Please login to post a problem!");
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      let uploadedMediaUrl = null;

      // 1. Upload to Supabase Storage if file selected
      if (mediaFile) {
        const fileExt = mediaFile.name.split('.').pop();
        const fileName = `${user.id}_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('problem-media')
          .upload(filePath, mediaFile);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('problem-media')
          .getPublicUrl(filePath);

        uploadedMediaUrl = publicUrlData.publicUrl;
      }

      // Filter valid code files
      const validCodeFiles = codeFiles.filter(item => item.filename.trim() || item.code.trim());

      // 2. Insert problem record into database
      const { data, error: dbError } = await supabase
        .from('problems')
        .insert([
          {
            author_id: user.id,
            title: title.trim(),
            description: description.trim(),
            category,
            external_link: externalLink.trim() || null,
            media_url: uploadedMediaUrl,
            code_files: validCodeFiles,
          },
        ])
        .select();

      if (dbError) throw dbError;

      // Reset form & notify parent
      setTitle('');
      setDescription('');
      setExternalLink('');
      setMediaFile(null);
      setCodeFiles([]);
      onProblemCreated(data[0]);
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
          <h2>Ask a Problem</h2>
          <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
        </div>

        {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div>
            <label style={styles.label}>Title</label>
            <input
              type="text"
              placeholder="e.g. C++ Segmentation Fault in Linked List"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.row}>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={styles.select}
              >
                <option value="Programming">Programming / Code</option>
                <option value="Robotics/Hardware">Robotics & Hardware</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science/Research">Science & Research</option>
                <option value="Other">Other Community Issue</option>
              </select>
            </div>
          </div>

          <div>
            <label style={styles.label}>Problem Description</label>
            <textarea
              rows={4}
              placeholder="Explain what is going wrong and what you have tried..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              style={styles.textarea}
            />
          </div>

          {/* MULTI-FILE CODE SECTION */}
          <div style={styles.codeSection}>
            <div style={styles.codeHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code size={18} color="#10b981" />
                <span style={{ fontWeight: '600', fontSize: '14px' }}>Multi-File Code Snippets</span>
              </div>
              <button
                type="button"
                onClick={handleAddCodeFile}
                style={styles.addCodeBtn}
              >
                <Plus size={16} /> Add File
              </button>
            </div>

            {codeFiles.map((file, index) => (
              <div key={index} style={styles.codeBlock}>
                <div style={styles.codeBlockTop}>
                  <input
                    type="text"
                    placeholder="Filename (e.g. main.cpp, helper.h)"
                    value={file.filename}
                    onChange={(e) => handleCodeChange(index, 'filename', e.target.value)}
                    style={styles.fileInput}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveCodeFile(index)}
                    style={styles.trashBtn}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <textarea
                  rows={4}
                  placeholder="// Paste your code here..."
                  value={file.code}
                  onChange={(e) => handleCodeChange(index, 'code', e.target.value)}
                  style={styles.codeTextarea}
                />
              </div>
            ))}
          </div>

          {/* MEDIA & EXTERNAL LINKS */}
          <div style={styles.row}>
            <div style={{ flex: 1 }}>
              <label style={styles.label}>
                <Upload size={14} style={{ marginRight: '4px' }} />
                Image / PDF (Max 2MB)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                style={styles.fileChooser}
              />
            </div>

            <div style={{ flex: 1 }}>
              <label style={styles.label}>
                <LinkIcon size={14} style={{ marginRight: '4px' }} />
                YouTube / Loom / Drive Link
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
                style={styles.input}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? 'Publishing Problem...' : 'Post Problem'}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(4px)',
    overflowY: 'auto',
    padding: '20px 0',
  },
  modal: {
    backgroundColor: '#18181b',
    border: '1px solid #27272a',
    borderRadius: '12px',
    width: '95%',
    maxWidth: '650px',
    maxHeight: '90vh',
    overflowY: 'auto',
    padding: '24px',
    color: '#fafafa',
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '16px',
  },
  closeBtn: {
    background: 'transparent', border: 'none', color: '#a1a1aa', cursor: 'pointer',
  },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  label: { fontSize: '13px', fontWeight: '500', color: '#a1a1aa', display: 'flex', alignItems: 'center', marginBottom: '6px' },
  input: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: '#27272a',
    border: '1px solid #3f3f46',
    borderRadius: '6px',
    color: '#fafafa',
    outline: 'none',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: '#27272a',
    border: '1px solid #3f3f46',
    borderRadius: '6px',
    color: '#fafafa',
    outline: 'none',
  },
  textarea: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: '#27272a',
    border: '1px solid #3f3f46',
    borderRadius: '6px',
    color: '#fafafa',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  row: { display: 'flex', gap: '12px', flexWrap: 'wrap' },
  codeSection: {
    backgroundColor: '#121214',
    border: '1px solid #27272a',
    borderRadius: '8px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  codeHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
  addCodeBtn: {
    display: 'flex', alignItems: 'center', gap: '4px',
    backgroundColor: '#27272a', color: '#10b981', border: '1px solid #3f3f46',
    borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px',
  },
  codeBlock: {
    backgroundColor: '#1e1e24',
    borderRadius: '6px',
    border: '1px solid #333',
    padding: '8px',
  },
  codeBlockTop: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '6px',
  },
  fileInput: {
    backgroundColor: '#27272a', border: '1px solid #3f3f46',
    color: '#10b981', padding: '4px 8px', borderRadius: '4px',
    fontSize: '12px', width: '200px',
  },
  trashBtn: {
    background: 'none', border: 'none', color: '#ef4444',
    cursor: 'pointer', display: 'flex', alignItems: 'center',
  },
  codeTextarea: {
    width: '100%',
    backgroundColor: '#141416',
    border: '1px solid #27272a',
    color: '#38bdf8',
    fontFamily: 'monospace',
    fontSize: '13px',
    padding: '8px',
    borderRadius: '4px',
    boxSizing: 'border-box',
  },
  fileChooser: {
    width: '100%',
    padding: '7px 0',
    color: '#a1a1aa',
    fontSize: '12px',
  },
  submitBtn: {
    marginTop: '10px',
    padding: '12px',
    backgroundColor: '#10b981',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '15px',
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