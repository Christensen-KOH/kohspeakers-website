import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import staticGames from 'virtual:static-games';
import { supabase } from '../lib/supabase';
import type { ContentItem } from '../lib/types';

type Source =
  | { kind: 'src'; url: string; title: string }
  | { kind: 'srcdoc'; html: string; url: string; title: string };

/**
 * Supabase Storage serves uploaded .html as text/plain, so it cannot be framed
 * directly. Fetch the markup and render it via srcdoc in a sandboxed iframe,
 * with a <base> tag so any relative asset paths resolve next to the file.
 */
async function loadUploadedHtml(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const base = `<base href="${url.replace(/[^/]*$/, '')}">`;
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}${base}`) : base + html;
}

export default function GamePlayer() {
  const { gameId = '' } = useParams();
  const [source, setSource] = useState<Source | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (gameId.startsWith('local-')) {
        const g = staticGames.find((s) => s.slug === gameId.slice(6));
        if (g) setSource({ kind: 'src', url: g.url, title: g.title });
        else setError('Game not found.');
        return;
      }
      const { data, error } = await supabase
        .from('content_items')
        .select('*')
        .eq('id', gameId)
        .eq('section', 'games')
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setError('Game not found.');
        return;
      }
      const item = data as ContentItem;
      try {
        if (item.resource_type === 'html' && item.file_url) {
          const html = await loadUploadedHtml(item.file_url);
          if (!cancelled) setSource({ kind: 'srcdoc', html, url: item.file_url, title: item.title });
        } else {
          setSource({ kind: 'src', url: item.file_url || item.external_url || '', title: item.title });
        }
      } catch {
        if (!cancelled) setError('This game could not be loaded.');
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  useEffect(() => {
    if (source) document.title = `${source.title} | KOH Speakers`;
  }, [source]);

  return (
    <div className="player">
      <div className="player-bar">
        <Link to="/games" className="player-back">← Back to Games</Link>
        <span className="player-title">{source?.title ?? ''}</span>
        {source?.kind === 'src' && (
          <a href={source.url} target="_blank" rel="noreferrer" className="player-open" aria-label="Open in a new tab">↗</a>
        )}
      </div>
      <div className="player-stage">
        {error ? (
          <div className="empty-card">
            <p>{error}</p>
            <Link to="/games" className="cta-button">Back to Games</Link>
          </div>
        ) : !source ? (
          <p className="player-loading">Loading…</p>
        ) : source.kind === 'srcdoc' ? (
          <iframe
            title={source.title}
            srcDoc={source.html}
            sandbox="allow-scripts allow-pointer-lock allow-popups allow-forms allow-modals"
            allow="fullscreen; autoplay; microphone; gamepad"
            allowFullScreen
          />
        ) : (
          <iframe title={source.title} src={source.url} allow="fullscreen; autoplay; microphone; gamepad" allowFullScreen />
        )}
      </div>
    </div>
  );
}
