import { Link } from 'react-router-dom';
import Icon, { type IconName } from './Icon';
import { itemUrl, RESOURCE_TYPE_LABELS, type ContentItem, type ResourceType } from '../lib/types';

export const TYPE_ICON: Record<ResourceType, IconName> = {
  html: 'gamepad',
  pdf: 'file',
  audio: 'headphones',
  video: 'video',
  link: 'link',
};

/** Stable gradient per item so fallback covers don't change between renders. */
export function gradientFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return `g${h % 6}`;
}

export function Cover({ src, seed, icon, children }: { src?: string | null; seed: string; icon: IconName; children?: React.ReactNode }) {
  return (
    <div className="cover">
      {src ? (
        <img src={src} alt="" loading="lazy" />
      ) : (
        <div className={`cover-fallback ${gradientFor(seed)}`}>
          <Icon name={icon} />
        </div>
      )}
      {children}
    </div>
  );
}

export function GameCard({ to, title, description, level, cover, seed }: {
  to: string;
  title: string;
  description?: string | null;
  level?: string;
  cover?: string | null;
  seed: string;
}) {
  return (
    <Link to={to} className="card card-hover content-card">
      <Cover src={cover} seed={seed} icon="gamepad">
        <div className="cover-badges">
          <span className="badge"><Icon name="gamepad" /> Game</span>
          {level && <span className="badge">{level}</span>}
        </div>
        <div className="play-overlay">
          <span className="play-btn"><Icon name="play" filled /></span>
        </div>
      </Cover>
      <div className="card-body">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
        <div className="card-foot">
          <span className="btn btn-primary btn-sm">
            <Icon name="play" filled /> Play now
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ResourceCard({ item }: { item: ContentItem }) {
  const isFile = item.resource_type !== 'link';
  return (
    <article className="card card-hover content-card">
      {item.cover_url && <Cover src={item.cover_url} seed={item.id} icon={TYPE_ICON[item.resource_type]} />}
      <div className="card-body">
        <div className="type-row">
          <span className={`type-icon t-${item.resource_type}`}>
            <Icon name={TYPE_ICON[item.resource_type]} />
          </span>
          <div>
            <span className="badge badge-primary">{RESOURCE_TYPE_LABELS[item.resource_type]}</span>{' '}
            <span className="badge">{item.level}</span>
          </div>
        </div>
        <h3>{item.title}</h3>
        {item.description && <p>{item.description}</p>}
        <div className="card-foot">
          <a href={itemUrl(item)} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
            <Icon name={isFile ? 'download' : 'external'} /> {isFile ? 'Open / Download' : 'Open link'}
          </a>
        </div>
      </div>
    </article>
  );
}

/** Picks the right card for any Supabase content item. */
export default function ContentCard({ item }: { item: ContentItem }) {
  if (item.section === 'games') {
    return (
      <GameCard
        to={`/games/${item.id}`}
        title={item.title}
        description={item.description}
        level={item.level}
        cover={item.cover_url}
        seed={item.id}
      />
    );
  }
  return <ResourceCard item={item} />;
}
