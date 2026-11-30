import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { ResourceCard } from '../components/ContentCard';
import { EmptyState, PageBanner, SkeletonCards } from '../components/ui';
import { useContent } from '../lib/useContent';
import { LEVELS, RESOURCE_TYPE_LABELS, type ResourceType } from '../lib/types';

const TYPE_TABS: ('all' | ResourceType)[] = ['all', 'pdf', 'audio', 'video', 'link'];

export default function Resources() {
  const { items, loading, error } = useContent({ section: 'resources' });
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('All');
  const [type, setType] = useState<'all' | ResourceType>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!q || i.title.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q)) &&
        (level === 'All' || i.level === level || i.level === 'All Levels') &&
        (type === 'all' || i.resource_type === type),
    );
  }, [items, search, level, type]);

  const reset = () => {
    setSearch('');
    setLevel('All');
    setType('all');
  };

  return (
    <>
      <PageBanner eyebrow="Worksheets · Listening · Video · Links" title="Teaching Resource Library">
        <p>Free materials from KOH Speakers lessons — open them online or download for class and home practice.</p>
      </PageBanner>

      <section className="section-tight">
        <div className="container">
          <div className="toolbar">
            <div className="search">
              <Icon name="search" />
              <input
                type="search"
                placeholder="Search by title or topic…"
                aria-label="Search resources"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="tabs" role="tablist" aria-label="Resource type">
              {TYPE_TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={type === t}
                  className={`tab${type === t ? ' active' : ''}`}
                  onClick={() => setType(t)}
                >
                  {t === 'all' ? 'All' : RESOURCE_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
            <div className="filter-row">
              <span className="filter-label">Level</span>
              <div className="pills" role="group" aria-label="Filter by level">
                {['All', ...LEVELS.filter((l) => l !== 'All Levels')].map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={`pill${level === l ? ' active' : ''}`}
                    aria-pressed={level === l}
                    onClick={() => setLevel(l)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && <p className="alert alert-error" style={{ marginBottom: 20 }}>Resources could not be loaded right now.</p>}

          {loading ? (
            <SkeletonCards count={6} />
          ) : items.length === 0 ? (
            <EmptyState icon="book" title="No resources yet">
              <p>Teaching resources are coming soon.</p>
            </EmptyState>
          ) : filtered.length === 0 ? (
            <EmptyState icon="search" title="No matches">
              <p>Try a different search or filter.</p>
              <button type="button" className="btn btn-secondary" onClick={reset}>Clear filters</button>
            </EmptyState>
          ) : (
            <>
              <p className="result-count">
                {filtered.length} resource{filtered.length === 1 ? '' : 's'}
              </p>
              <div className="content-grid">
                {filtered.map((item) => (
                  <ResourceCard key={item.id} item={item} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
