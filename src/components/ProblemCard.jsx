// src/components/ProblemCard.jsx
import { UpvoteSvg, DownvoteSvg, CommentSvg, DotsSvg } from './Icons';

export default function ProblemCard({
  problem,
  onOpenDetail,
  onSolveClick,
  userUpvoted = false,
  onUpvoteToggle,
}) {
  return (
    <div style={styles.cardContainer}>
      {/* 1. Header with Category & Author */}
      
<div style={styles.metaRow}>
  <span style={styles.categoryBadge}>{problem.category}</span>
  <span 
    style={{ ...styles.authorBadge, cursor: 'pointer', textDecoration: 'underline' }}
    onClick={(e) => {
      e.stopPropagation();
      if (onAuthorClick) onAuthorClick(problem.author_id);
    }}
  >
    by @{problem.profiles?.username || 'user'}
  </span>
</div>

      {/* 2. Title Section */}
      <div style={styles.titleSection} onClick={onOpenDetail}>
        <h3 style={styles.titleText}>{problem.title}</h3>
      </div>

      {/* 3. Description */}
      <p style={styles.descText}>{problem.description}</p>

      {/* 4. Large Attachments Box (Multi-file code / Media / Video Link) */}
      <div style={styles.attachmentBox}>
        {/* Code preview if exists */}
        {problem.code_files && problem.code_files.length > 0 && (
          <div style={styles.codeSnippetArea}>
            <div style={styles.codeTag}>
              {problem.code_files[0].filename || 'code_snippet'}
            </div>
            <pre style={styles.codePre}>
              {problem.code_files[0].code.slice(0, 200)}
              {problem.code_files[0].code.length > 200 ? '\n// ... click to see full code' : ''}
            </pre>
          </div>
        )}

        {/* Media Preview (Photo/PDF) */}
        {problem.media_url && !problem.media_url.endsWith('.pdf') && (
          <img src={problem.media_url} alt="Attachment" style={styles.mediaImage} />
        )}

        {/* External Video / Drive Link */}
        {problem.external_link && (
          <div style={styles.linkRow}>
            <span style={{ color: '#ef4444', fontSize: '13px', fontWeight: 'bold' }}>🔗 External Attachment:</span>
            <a href={problem.external_link} target="_blank" rel="noreferrer" style={styles.extLink}>
              {problem.external_link}
            </a>
          </div>
        )}

        {!problem.media_url && (!problem.code_files || problem.code_files.length === 0) && !problem.external_link && (
          <div style={styles.noAttach}>
            <span>No extra attachments uploaded</span>
          </div>
        )}
      </div>

      {/* 5. Bottom Action Bar matching photo: [Upvote | DownVote | Comment | Solve This | ...] */}
      <div style={styles.actionBar}>
        <button
          onClick={onUpvoteToggle}
          style={{
            ...styles.actionBtn,
            color: userUpvoted ? '#ef4444' : '#a1a1aa',
          }}
        >
          <UpvoteSvg size={16} filled={userUpvoted} />
          <span>Upvote ({problem.upvotes_count || 0})</span>
        </button>

        <div style={styles.divider} />

        <button style={styles.actionBtn} onClick={() => alert('Downvoted (Keeps low quality posts filtered)')}>
          <DownvoteSvg size={16} />
          <span>DownVote</span>
        </button>

        <div style={styles.divider} />

        <button style={styles.actionBtn} onClick={onOpenDetail}>
          <CommentSvg size={16} />
          <span>Comment</span>
        </button>

        <div style={styles.divider} />

        {/* Primary Action: Solve This */}
        <button style={styles.solveBtn} onClick={onSolveClick}>
          <span>Solve This</span>
        </button>

        <div style={styles.divider} />

        <button style={styles.dotsBtn} onClick={onOpenDetail}>
          <DotsSvg size={16} />
        </button>
      </div>
    </div>
  );
}

const styles = {
  cardContainer: {
    backgroundColor: '#0d0d12',
    border: '1px solid #1f1f2b',
    borderRadius: '12px',
    padding: '18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
  },
  metaRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    backgroundColor: '#26090d',
    color: '#ef4444',
    border: '1px solid #ef444440',
    padding: '3px 10px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.4px',
    textTransform: 'uppercase',
  },
  authorBadge: {
    fontSize: '12px',
    color: '#71717a',
  },
  titleSection: {
    cursor: 'pointer',
  },
  titleText: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#fafafa',
    lineHeight: '1.4',
  },
  descText: {
    fontSize: '14px',
    color: '#a1a1aa',
    lineHeight: '1.5',
  },
  attachmentBox: {
    backgroundColor: '#07070a',
    border: '1px solid #1a1a24',
    borderRadius: '8px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  codeSnippetArea: {
    backgroundColor: '#0a0a0f',
    borderRadius: '6px',
    border: '1px solid #252533',
    overflow: 'hidden',
  },
  codeTag: {
    backgroundColor: '#12121c',
    padding: '4px 10px',
    color: '#ef4444',
    fontFamily: 'monospace',
    fontSize: '11px',
    borderBottom: '1px solid #252533',
  },
  codePre: {
    margin: 0,
    padding: '10px',
    color: '#e4e4e7',
    fontSize: '12px',
    fontFamily: 'monospace',
    overflowX: 'auto',
  },
  mediaImage: {
    maxHeight: '260px',
    width: '100%',
    objectFit: 'cover',
    borderRadius: '6px',
    border: '1px solid #22222d',
  },
  linkRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    overflow: 'hidden',
  },
  extLink: {
    color: '#e4e4e7',
    fontSize: '13px',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  noAttach: {
    textAlign: 'center',
    padding: '16px',
    color: '#52525b',
    fontSize: '13px',
    fontStyle: 'italic',
  },
  actionBar: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#111117',
    border: '1px solid #22222e',
    borderRadius: '8px',
    overflow: 'hidden',
    marginTop: '4px',
  },
  actionBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    background: 'none',
    border: 'none',
    padding: '10px 6px',
    color: '#a1a1aa',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'color 0.2s',
  },
  divider: {
    width: '1px',
    height: '24px',
    backgroundColor: '#22222e',
  },
  solveBtn: {
    flex: 1.3,
    background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
    border: 'none',
    color: '#ffffff',
    padding: '10px 12px',
    fontWeight: '700',
    fontSize: '13px',
    cursor: 'pointer',
    letterSpacing: '0.3px',
    boxShadow: '0 0 12px rgba(239, 68, 68, 0.4)',
  },
  dotsBtn: {
    background: 'none',
    border: 'none',
    padding: '10px 14px',
    color: '#71717a',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};