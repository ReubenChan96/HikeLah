// Tailwind classes for difficulty badges. Kept in components/ so Tailwind
// sees the class names.
export const DIFFICULTY_BADGE: Record<string, string> = {
  easy: 'bg-green-100 text-green-800',
  moderate: 'bg-orange-100 text-orange-800',
  hard: 'bg-red-100 text-red-800',
};

export function difficultyBadge(difficulty: string | null): string {
  return DIFFICULTY_BADGE[difficulty?.toLowerCase() ?? ''] ?? 'bg-gray-100 text-gray-700';
}
