import { redirect } from 'next/navigation';

// The map and the trail list are one page now: /explore.
export default function MapPage() {
  redirect('/explore');
}
