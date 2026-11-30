import { Link } from 'react-router-dom';
import Icon, { type IconName } from './Icon';
import { itemUrl, playerRoute, RESOURCE_TYPE_LABELS, type ContentItem, type ResourceType } from '../lib/types';

export const TYPE_ICON: Record<ResourceType, IconName> = {
  html: 'gamepad',
  bundle: 'folder',
  zip: 'archive',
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

function RepoLink({ url, className = 'repo-link' }: { url: string; className?: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={className} aria-label="View source on GitHub" title="View source on GitHub">
      <Icon name="github" />
    </a>
  );
}

export function GameCard({ to, title, description, level, cover, seed, repoUrl }: {
  to: string;
  title: string;
  description?: string | null;
  level?: string;
  cover?: string | null;
  seed: string;
  repoUrl?: string | null;
}) {
  return (
    <div className="card-wrap">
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
      {/* Sibling of the card link (links can't nest), positioned in the card footer */}
      {repoUrl && <RepoLink url={repoUrl} className="repo-link repo-float" />}
    </div>
  );
}

export function ResourceCard({ item }: { item: ContentItem }) {
  const route = playerRoute(item);
  const type = item.resource_type;
  const label = route ? 'Launch' : type === 'zip' ? 'Download ZIP' : type === 'link' ? 'Open link' : 'Open / Download';
  const icon: IconName = route ? 'play' : type === 'link' ? 'external' : 'download';

  return (
    <article className="card card-hover content-card">
      {item.cover_url && <Cover src={item.cover_url} seed={item.id} icon={TYPE_ICON[type]} />}
      <div className="card-body">
        <div className="type-row">
          <span className={`type-icon t-${type}`}>
            <Icon name={TYPE_ICON[type]} />
          </span>
          <div>
            <span className={`badge ${type === 'zip' ? 'badge-accent' : 'badge-primary'}`}>{RESOURCE_TYPE_LABELS[type]}</span>{' '}
            <span className="badge">{item.level}</span>
          </div>
        </div>
        <h3>{item.title}</h3>
        {item.description && <p>{item.description}</p>}
        <div className="card-foot">
          {route ? (
            <Link to={route} className="btn btn-primary btn-sm">
              <Icon name={icon} filled /> {label}
            </Link>
          ) : (
            <a href={itemUrl(item)} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm" download={type === 'zip' ? '' : undefined}>
              <Icon name={icon} /> {label}
            </a>
          )}
          {item.repo_url && <RepoLink url={item.repo_url} />}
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
        repoUrl={item.repo_url}
      />
    );
  }
  return <ResourceCard item={item} />;
}
