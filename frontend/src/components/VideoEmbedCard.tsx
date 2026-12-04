import React from 'react';
import { ExternalLink, Link2, PlayCircle } from 'lucide-react';

interface VideoEmbedCardProps {
  url: string;
  label: string;
  title?: string;
}

function getEmbedUrl(rawUrl: string): { kind: 'iframe'; src: string; provider: string } | { kind: 'video'; src: string } | { kind: 'external'; src: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { kind: 'external', src: '' };

  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('blob:')) {
    return { kind: 'video', src: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (videoId) {
        return {
          kind: 'iframe',
          src: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`,
          provider: 'YouTube',
        };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const segments = parsed.pathname.split('/').filter(Boolean);
      const id = segments[segments.length - 1];
      if (id && /^\d+$/.test(id)) {
        return {
          kind: 'iframe',
          src: `https://player.vimeo.com/video/${id}`,
          provider: 'Vimeo',
        };
      }
    }

    if (/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(parsed.pathname)) {
      return { kind: 'video', src: trimmed };
    }

    return { kind: 'external', src: trimmed };
  } catch {
    return { kind: 'video', src: trimmed };
  }
}

/**
 * Renders uploaded/direct video files, embedded YouTube/Vimeo players, or external video links.
 */
export const VideoEmbedCard: React.FC<VideoEmbedCardProps> = ({ url, label, title }) => {
  const resolved = getEmbedUrl(url);

  return (
    <div className="cinema-card overflow-hidden rounded-2xl p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="truncate text-xs font-bold uppercase tracking-wider text-gold-400">
          {label}{title ? `: ${title}` : ''}
        </p>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-gold-300"
        >
          Open Link <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {resolved.kind === 'video' ? (
        <video controls className="aspect-video w-full rounded-xl bg-black" src={resolved.src} />
      ) : resolved.kind === 'iframe' ? (
        <iframe
          src={resolved.src}
          title={title || label}
          className="aspect-video w-full rounded-xl border border-white/10 bg-black"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <a
          href={resolved.src}
          target="_blank"
          rel="noreferrer"
          className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-gold-500/30 bg-obsidian/90 p-4 text-center transition hover:border-gold-400 hover:bg-gold-500/10"
        >
          <PlayCircle className="h-10 w-10 text-gold-400" />
          <span className="text-sm font-semibold text-white">
            {title || 'Watch External Video Link'}
          </span>
          <span className="inline-flex max-w-full items-center gap-1 truncate text-xs text-zinc-400">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-gold-400" />
            <span className="truncate">{resolved.src}</span>
          </span>
        </a>
      )}
    </div>
  );
};
