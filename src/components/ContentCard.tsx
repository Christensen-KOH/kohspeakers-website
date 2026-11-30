import { Link } from 'react-router-dom';
import { itemUrl, RESOURCE_TYPE_LABELS, type ContentItem } from '../lib/types';

const ICONS: Record<ContentItem['resource_type'], string> = {
  html: '🎮',
  pdf: '📄',
  audio: '🎧',
  video: '🎬',
  link: '🔗',
};

export default function ContentCard({ item }: { item: ContentItem }) {
  const isGame = item.section === 'games';
  const body = (
    <>
      <div className="content-cover">
        {item.cover_url ? (
          <img src={item.cover_url} alt="" loading="lazy" />
        ) : (
          <span className="content-icon" aria-hidden="true">{ICONS[item.resource_type]}</span>
        )}
      </div>
      <div className="content-body">
        <div className="content-tags">
          <span className="tag-pill">{isGame ? 'Game' : RESOURCE_TYPE_LABELS[item.resource_type]}</span>
          <span className="tag-pill tag-level">{item.level}</span>
        </div>
        <h3>{item.title}</h3>
        {item.description && <p>{item.description}</p>}
        <span className="content-action">{isGame ? 'Play ▶' : item.resource_type === 'link' ? 'Open ↗' : 'View ↗'}</span>
      </div>
    </>
  );

  if (isGame) {
    return (
      <Link to={`/games/${item.id}`} className="content-card">
        {body}
      </Link>
    );
  }
  return (
    <a href={itemUrl(item)} target="_blank" rel="noreferrer" className="content-card">
      {body}
    </a>
  );
}
