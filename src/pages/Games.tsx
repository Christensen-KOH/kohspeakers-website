import { useMemo, useState } from 'react';
import staticGames from 'virtual:static-games';
import { GameCard } from '../components/ContentCard';
import { EmptyState, PageBanner, SkeletonCards } from '../components/ui';
import { useContent } from '../lib/useContent';
import { LEVELS } from '../lib/types';

interface ArcadeGame {
  key: string;
  to: string;
  title: string;
  description: string | null;
  level: string;
  cover: string | null;
  repoUrl: string | null;
}

export default function Games() {
  const { items, loading, error } = useContent({ section: 'games' });
  const [level, setLevel] = useState('All');

  const games = useMemo<ArcadeGame[]>(
    () => [
      ...items.map((i) => ({
        key: i.id,
        to: `/games/${i.id}`,
        title: i.title,
        description: i.description,
        level: i.level,
        cover: i.cover_url,
        repoUrl: i.repo_url,
      })),
      ...staticGames.map((g) => ({
        key: `local-${g.slug}`,
        to: `/games/local-${g.slug}`,
        title: g.title,
        description: null,
        level: 'All Levels',
        cover: null,
        repoUrl: null,
      })),
    ],
    [items],
  );

  const shown = level === 'All' ? games : games.filter((g) => g.level === level || g.level === 'All Levels');

  return (
    <>
      <PageBanner eyebrow="Free to play · No sign-up" title="Games Arcade" dark>
        <p>Practice vocabulary, listening and speaking while you play. Every game opens full screen.</p>
      </PageBanner>

      <section className="section-tight">
        <div className="container">
          <div className="toolbar">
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

          {error && <p className="alert alert-error" style={{ marginBottom: 20 }}>Some games could not be loaded right now.</p>}

          {loading ? (
            <SkeletonCards count={6} />
          ) : games.length === 0 ? (
            <EmptyState icon="gamepad" title="No games yet">
              <p>New English games are being built. Check back soon!</p>
            </EmptyState>
          ) : shown.length === 0 ? (
            <EmptyState icon="search" title="No games at this level yet">
              <button type="button" className="btn btn-secondary" onClick={() => setLevel('All')}>Show all games</button>
            </EmptyState>
          ) : (
            <>
              <p className="result-count">{shown.length} game{shown.length === 1 ? '' : 's'}</p>
              <div className="content-grid">
                {shown.map((g) => (
                  <GameCard key={g.key} to={g.to} title={g.title} description={g.description} level={g.level} cover={g.cover} seed={g.key} repoUrl={g.repoUrl} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
