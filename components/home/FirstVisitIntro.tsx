/* eslint-disable @next/next/no-img-element -- drawn by CSS masks, and never loaded on later visits */

// Runs before the page paints, so the intro shows on someone's first visit
// only and never flashes on later ones. If storage is blocked it stays off. The
// mark comes off once the intro is over, so coming back to this page is quiet.
const FIRST_VISIT = `try{if(!localStorage.getItem('hikelah-seen')){localStorage.setItem('hikelah-seen','1');var d=document.documentElement.dataset;d.intro='1';setTimeout(function(){delete d.intro},7000)}}catch(e){}`;

/**
 * The first visit's opening: the island draws itself in its own paths, then a
 * circle closes onto the page. CSS only (app/home.css), about 2.5 seconds, off
 * for people who prefer less motion, and it never blocks a tap.
 */
export default function FirstVisitIntro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: FIRST_VISIT }} />
      <div className="home-veil" aria-hidden="true">
        <img className="home-isle" src="/api/paths/picture" alt="" width={1200} height={723} loading="lazy" />
        <img className="home-mark" src="/assets/img/hikelah-logo-cream.webp" alt="" width={662} height={214} loading="lazy" />
      </div>
    </>
  );
}
