'use client';

import { useState } from 'react';
import type { TrailNavigation } from '@/lib/trailNavigation';
import { track } from '@/lib/analytics';
import DirectionsLink from './DirectionsLink';

// Opens the trail in Google Maps. On a phone the links open the Google Maps
// app, where people get turn-by-turn directions. "Send" hands the link to the
// phone's share sheet (WhatsApp, Messages) or copies it on a computer.
export default function NavigateButtons({ name, navigation }: { name: string; navigation: TrailNavigation }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = navigation.directionsUrl;
    const title = `${name}: directions`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        track('trail_shared', { trail: name, how: 'share_sheet' });
        return;
      }
      await navigator.clipboard.writeText(url);
      track('trail_shared', { trail: name, how: 'copied' });
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The person closed the share sheet, or the browser blocked it.
    }
  }

  const base =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark';

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <DirectionsLink
          trail={name}
          to="start"
          href={navigation.directionsUrl}
          className={`${base} bg-brand-dark text-white hover:bg-brand-mid`}
        >
          <i className="fas fa-directions" aria-hidden="true" />
          Directions
          <span className="sr-only">to {name} in Google Maps (opens in a new tab)</span>
        </DirectionsLink>
        {navigation.route && (
          <DirectionsLink
            trail={name}
            to="route"
            href={navigation.route.url}
            className={`${base} border-2 border-brand-dark text-brand-dark hover:bg-white`}
          >
            <i className="fas fa-route" aria-hidden="true" />
            {navigation.route.label}
            <span className="sr-only">in Google Maps (opens in a new tab)</span>
          </DirectionsLink>
        )}
        <button type="button" onClick={share} className={`${base} border-2 border-brand-dark/20 text-brand-dark hover:bg-white`}>
          <i className={`fas ${copied ? 'fa-check' : 'fa-share-square'}`} aria-hidden="true" />
          {copied ? 'Link copied' : 'Send'}
        </button>
      </div>
      {navigation.route && (
        <p className="mt-2 text-xs text-gray-500">
          The route goes through the trail&apos;s main stops. Google picks the paths between them, so follow the trail signs
          on the ground.
        </p>
      )}
    </div>
  );
}
