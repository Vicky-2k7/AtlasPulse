import { useState } from 'react';
import { ExternalLink, ImageOff, PlayCircle } from 'lucide-react';
import type { ApodRecord } from '@/features/data/providers';
import { cn } from '@/lib/cn';

/**
 * Renders the media for a NASA APOD record. The feed's `url` field is the
 * article page, not always an image, so the provider resolves an image,
 * video file, or embeddable player. Every failure falls back to a labelled
 * panel with the official NASA link instead of a broken image.
 */
export function ApodMedia({
  record,
  className,
}: {
  record: ApodRecord;
  className?: string;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);

  const image = record.mediaType === 'image' ? record.url : '';
  const video = record.mediaType === 'video' ? record.videoUrl : '';
  const embed = record.mediaType === 'image' ? '' : record.embedUrl;
  const currentSource = image || video || embed;
  const failed = failedSource !== null && failedSource === currentSource;

  if (image && !failed) {
    return (
      <img
        src={image}
        alt={record.alt || record.title}
        className={cn('size-full object-contain', className)}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSource(image)}
      />
    );
  }

  if (video && !failed) {
    return (
      <video
        controls
        playsInline
        preload="metadata"
        poster={record.thumbnailUrl || undefined}
        className={cn('size-full object-contain', className)}
        onError={() => setFailedSource(video)}
      >
        <source src={video} />
        This browser cannot play the video. Open the official NASA entry for the media.
      </video>
    );
  }

  if (embed && !failed) {
    return (
      <iframe
        src={embed}
        title={record.title}
        className={cn('size-full border-0', className)}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        onError={() => setFailedSource(embed)}
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-5 text-center">
      <div className="flex size-11 items-center justify-center rounded-md border border-line bg-elev text-dim">
        {record.mediaType === 'video' ? (
          <PlayCircle className="size-5" aria-hidden />
        ) : (
          <ImageOff className="size-5" aria-hidden />
        )}
      </div>
      <p className="text-[12.5px] font-medium text-muted">
        {failed ? 'NASA media could not be loaded' : `This APOD is ${record.mediaType}`}
      </p>
      <p className="max-w-[40ch] text-[11px] leading-relaxed text-dim">
        AtlasPulse does not re-host NASA media. Open the official entry to view it at the source.
      </p>
      <a
        href={record.permalink}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-[11px] text-accent-strong hover:text-accent"
      >
        Open the official NASA entry
        <ExternalLink className="size-3" aria-hidden />
      </a>
    </div>
  );
}

/** Compact preview used on dashboard cards. Hides itself on a load error. */
export function ApodThumbnail({ record }: { record: ApodRecord }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = failedUrl !== null && failedUrl === record.url;

  if (record.mediaType !== 'image' || !record.url || failed) {
    return (
      <div className="flex h-[118px] w-full items-center justify-center gap-2 border-b border-line/70 bg-surface-2/50 text-[10.5px] text-dim">
        {record.mediaType === 'video' ? (
          <PlayCircle className="size-4" aria-hidden />
        ) : (
          <ImageOff className="size-4" aria-hidden />
        )}
        {record.mediaType === 'video' ? 'Video entry — open NASA to watch' : 'Preview not available — open NASA entry'}
      </div>
    );
  }

  return (
    <a href={record.permalink} target="_blank" rel="noreferrer" className="block overflow-hidden border-b border-line/70">
      <img
        src={record.url}
        alt={record.alt || record.title}
        loading="lazy"
        decoding="async"
        onError={() => setFailedUrl(record.url)}
        className="h-[118px] w-full bg-surface-2 object-cover opacity-90 transition-opacity hover:opacity-100"
      />
    </a>
  );
}
