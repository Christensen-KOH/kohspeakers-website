import { Link } from 'react-router-dom';
import staticGames from 'virtual:static-games';
import ContentCard from '../components/ContentCard';
import { useContent } from '../lib/useContent';

export default function Games() {
  const { items, loading, error } = useContent({ section: 'games' });
  const isEmpty = !loading && items.length === 0 && staticGames.length === 0;

  return (
    <>
      <section className="page-intro">
        <h1>Games Arcade</h1>
        <p>Practice your English while you play. Pick a game to start — it opens full screen.</p>
      </section>

      {loading && <p className="center muted">Loading games…</p>}
      {error && <p className="center form-error">Could not load games right now.</p>}

      {isEmpty ? (
        <div className="empty-card">
          <span className="empty-icon" aria-hidden="true">🎮</span>
          <h2>No games yet</h2>
          <p>New English games are being built. Check back soon!</p>
        </div>
      ) : (
        <div className="content-grid">
          {items.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
          {staticGames.map((g) => (
            <Link key={g.slug} to={`/games/local-${g.slug}`} className="content-card">
              <div className="content-cover">
                <span className="content-icon" aria-hidden="true">🎮</span>
              </div>
              <div className="content-body">
                <div className="content-tags">
                  <span className="tag-pill">Game</span>
                </div>
                <h3>{g.title}</h3>
                <span className="content-action">Play ▶</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
