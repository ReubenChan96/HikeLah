import type { Trail, TrailMeta } from '@/types/trail';
import { levelOf } from '@/lib/levels';
import { regionLabel, trailRegions } from '@/lib/regions';
import { walksOf } from '@/lib/walks';

export function buildCardClasses(trail: Trail): string {
  const classes: string[] = [];
  for (const region of trailRegions(trail)) classes.push(`region-${region}`);

  const typeMap: Record<string, string> = {
    'Challenge Trails': 'type-challenge',
    'Nature Parks':     'type-park',
    'Park Connector':   'type-connector',
  };
  if (typeMap[trail.trailType]) classes.push(typeMap[trail.trailType]);

  if (trail.forestedTrail) classes.push('trail-forest');
  if (trail.casualWalk)    classes.push('trail-walk');
  if (trail.floraFaunaSpotting) classes.push('sight-ff');
  if (trail.wildlifeSpotting)   classes.push('sight-animal');

  // A trail with several walks turns up under each of their levels.
  const levels = new Set([levelOf(trail.difficulty), ...walksOf(trail.name).map(walk => walk.level)]);
  for (const level of levels) if (level) classes.push(`level-${level}`);

  return classes.join(' ');
}

export function buildPills(trail: Trail, meta: TrailMeta | undefined): string[] {
  const pills: string[] = [];

  const regions = trailRegions(trail).map(regionLabel);
  if (regions.length) pills.push(regions.join('-'));

  const typeLabel: Record<string, string> = {
    'Challenge Trails': 'Challenge Trail',
    'Nature Parks':     'Nature Park',
    'Park Connector':   'Park Connector',
  };
  if (typeLabel[trail.trailType]) pills.push(typeLabel[trail.trailType]);

  if (trail.forestedTrail && trail.casualWalk) pills.push('Mixed Trail');
  else if (trail.forestedTrail) pills.push('Offroad Trails');
  else if (trail.casualWalk)    pills.push('Paved Trails');

  if (trail.casualWalk) pills.push('Casual Walk');
  if (meta?.extraPills) pills.push(...meta.extraPills);

  return pills;
}

/** The trail's photo, or null when it has none (empty or a placeholder path). */
export function trailImage(meta: TrailMeta | undefined): string | null {
  const url = meta?.imageUrl?.trim();
  if (!url || url.includes('placeholder')) return null;
  return url;
}
