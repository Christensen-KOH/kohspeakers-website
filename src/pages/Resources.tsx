import { useMemo, useState } from 'react';
import ContentCard from '../components/ContentCard';
import { useContent } from '../lib/useContent';
import { LEVELS, RESOURCE_TYPE_LABELS, type ResourceType } from '../lib/types';

const TYPE_FILTERS: ResourceType[] = ['pdf', 'audio', 'video', 'link'];

export default function Resources() {
  const { items, loading, error } = useContent({ section: 'resources' });
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const [type, setType] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!q || i.title.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q)) &&
        (!level || i.level === level || i.level === 'All Levels') &&
        (!type || i.resource_type === type),
    );
  }, [items, search, level, type]);

  return (
    <>
      <section className="page-intro">
        <h1>Teaching Resources</h1>
        <p>Worksheets, listening practice, videos and interactive links from KOH Speakers.</p>
      </section>

      <div className="filters">
        <input
          type="search"
          placeholder="Search resources…"
          aria-label="Search resources"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Filter by level" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">All levels</option>
          {LEVELS.filter((l) => l !== 'All Levels').map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <select aria-label="Filter by resource type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {TYPE_FILTERS.map((t) => (
            <option key={t} value={t}>{RESOURCE_TYPE_LABELS[t]}</option>
          ))}
        </select>
      </div>

      {loading && <p className="center muted">Loading resources…</p>}
      {error && <p className="center form-error">Could not load resources right now.</p>}

      {!loading && filtered.length === 0 ? (
        <div className="empty-card">
          <span className="empty-icon" aria-hidden="true">📚</span>
          <h2>{items.length === 0 ? 'No resources yet' : 'No matches'}</h2>
          <p>{items.length === 0 ? 'Teaching resources are coming soon.' : 'Try a different search or filter.'}</p>
        </div>
      ) : (
        <div className="content-grid">
          {filtered.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </>
  );
}
