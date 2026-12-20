'use client';
import { useState } from 'react';

/** Keeps only the path, so pictures load through this site whatever address the Java server thinks it has. */
export const photoPath = (photo?: string | null) => (photo ? photo.replace(/^https?:\/\/[^/]+/, '') : null);

/** Round profile picture. Shows the first letter of the name when there is no picture or it fails to load. */
export function Avatar({ name, photo, className = '' }: { name?: string; photo?: string | null; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const address = photoPath(photo);
  return (
    <span className={`avatar ${className}`} aria-hidden="true">   {/* the name always stands next to it */}
      {address && address !== failed
        ? <img src={address} alt="" loading="lazy" onError={() => setFailed(address)} />
        : (name || '?').charAt(0).toUpperCase()}
    </span>
  );
}
