import { Search, Filter } from 'lucide-react';

const CATEGORIES = [
  'All',
  'Programming',
  'Robotics/Hardware',
  'Mathematics',
  'Science/Research',
  'Other',
];

const STATUSES = [
  'All Statuses',
  'Open',
  'In Discussion',
  'Solution Found',
  'Solved',
];

export default function FilterBar({
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedStatus,
  setSelectedStatus,
}) {
  return (
    <div style={styles.container}>
      {/* Search Input */}
      <div style={styles.searchBox}>
        <Search size={18} style={styles.searchIcon} />
        <input
          type="text"
          placeholder="Search problems by title, keywords or description..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={styles.searchInput}
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} style={styles.clearBtn}>
            ✕
          </button>
        )}
      </div>

      {/* Category Pills & Status Dropdown */}
      <div style={styles.filterRow}>
        <div style={styles.categoryPills}>
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  ...styles.pill,
                  backgroundColor: isSelected ? '#10b981' : '#1f1f23',
                  color: isSelected ? '#ffffff' : '#a1a1aa',
                  border: isSelected ? '1px solid #10b981' : '1px solid #27272a',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Status Dropdown */}
        <div style={styles.statusSelectWrapper}>
          <Filter size={14} color="#a1a1aa" />
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={styles.statusSelect}
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '24px',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#18181b',
    border: '1px solid #27272a',
    borderRadius: '8px',
    padding: '0 14px',
  },
  searchIcon: {
    color: '#71717a',
    marginRight: '10px',
  },
  searchInput: {
    flex: 1,
    padding: '12px 0',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#fafafa',
    fontSize: '14px',
    outline: 'none',
  },
  clearBtn: {
    background: 'none',
    border: 'none',
    color: '#71717a',
    cursor: 'pointer',
    fontSize: '14px',
  },
  filterRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px',
  },
  categoryPills: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
  },
  pill: {
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  statusSelectWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#18181b',
    border: '1px solid #27272a',
    borderRadius: '6px',
    padding: '4px 10px',
  },
  statusSelect: {
    backgroundColor: 'transparent',
    color: '#d4d4d8',
    border: 'none',
    outline: 'none',
    fontSize: '12px',
    cursor: 'pointer',
  },
};