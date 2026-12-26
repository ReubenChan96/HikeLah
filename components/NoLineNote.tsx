/** For a trail we have no lines for (docs/routes.md, "Known gaps"), so a lone pin doesn't look broken. */
export default function NoLineNote({ className = '' }: { className?: string }) {
  return (
    <p className={className}>
      We don&apos;t have this trail&apos;s route on the map yet. The pin marks one point on it.
    </p>
  );
}
