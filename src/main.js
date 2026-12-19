/**
 * Entry point: fills the page from src/data/*, wires up scrolling effects,
 * the dropdown menu and the hash router.
 *
 *   src/data/site.js      name, links, nav        src/lib/home.js    "Selected work"
 *   src/data/projects.js  projects                src/lib/pages.js   subpage templates
 *   src/data/pages.js     awards, resume          src/lib/plane.js   3D paper plane + path
 *   src/style.css         all styling             src/lib/sky.js     cover haze canvas
 */
import './style.css';
import { $, $$ } from './lib/dom.js';
import { site, nav } from './data/site.js';
import { mountIcons } from './lib/icons.js';
import { makeClouds } from './lib/sky.js';
import { renderFeatured } from './lib/home.js';
import { renderPage } from './lib/pages.js';
import { setupTileCycling } from './lib/media.js';
import { setupCarousels } from './lib/carousel.js';
import { setupContactForm } from './lib/contact.js';
import { now } from 'virtual:content';
import { initMail, reversedEmail } from './lib/mail.js';
import { initLightbox } from './lib/lightbox.js';
import { closeSearch, initSearch, openSearch, searchIsOpen } from './lib/search.js';
import { initSkyTime } from './lib/sky-time.js';
import { initDriftGull } from './lib/drift-gull.js';
import { initAnalytics, trackPage } from './lib/analytics.js';
import { createPlane } from './lib/plane.js';
import { initScrollbar } from './lib/scrollbar.js';

const state = { isHome: true };

/** Keep the last two words of every paragraph together, so no line ends with a single stranded word. */
function fixWidows(root) {
  root.querySelectorAll('p').forEach((p) => {
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let last = null;
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) last = walker.currentNode;
    if (last) last.nodeValue = last.nodeValue.replace(/\s+(\S+\s*)$/, '\u00a0$1');
  });
}

/* ---- fill the page from src/data/site.js ---- */
const linkHTML = (n) =>
  `<a href="${n.href}"${n.external ? ' target="_blank" rel="noopener"' : ''}>${n.label}</a>`;
$('#hero h1').innerHTML = site.nameLines.join('<br class="mb"> ');
// the subtitle can be one line of text, or a list of lines (each list item is shown on its own line)
$('#hero .sub').textContent = [].concat(site.subtitle).join('\n');
$('.nm').textContent = site.name;
// the address in the top bar is not plain text on the page: CSS draws it from this reversed copy (see mail.js)
$('.em').dataset.r = reversedEmail();
$('#about-intro p').textContent = $('#about').textContent = site.about;
$('#foot').textContent = site.footer;
// the "Now" link appears by itself when content/now.md exists (unless you already put it in `nav` in site.js)
const links =
  now && !nav.some((n) => n.href === '#/now')
    ? [...nav, { label: 'Now', href: '#/now', menu: true, footer: true }]
    : nav;
$('#menu').insertAdjacentHTML(
  'afterbegin',
  links
    .filter((n) => n.menu)
    .map(linkHTML)
    .join(''),
);
$('#endlinks').innerHTML = links
  .filter((n) => n.footer)
  .map((n) => `<li>${linkHTML(n)}</li>`)
  .join('');
mountIcons();
initMail(); // email links that keep the address out of the page (mail.js)
initLightbox(); // click a picture in a write-up or carousel to see it large
initSkyTime(); // the cover sky follows the time of day
initDriftGull(state); // a gull drifts across the cover now and then
initAnalytics(); // visit counts, only if analytics is set in site.js
renderFeatured(() => rebuild()); // rebuild = recalc the plane's path once images load
fixWidows(document);
initScrollbar(); // dotted line + paper plane scrollbar (mouse/trackpad only)
setTimeout(makeClouds, 60);

/* ---- plane + scroll effects ---- */
// If the plane ever fails to start, the rest of the site must still work (menu, pages, scrollbar...)
let plane = { build() {}, update() {} };
try {
  plane = createPlane(state);
} catch (err) {
  console.error('Paper plane failed to start:', err);
}
function tick() {
  const y = scrollY,
    vh = innerHeight;
  $('#top').classList.toggle('on', !state.isHome || y > vh * 0.8);
  if (state.isAbout) return plane.update();
  if (!state.isHome) return;
  $('#cA').style.transform = `translate3d(0,${y * 0.16}px,0)`;
  $('#cB').style.transform = `translate3d(0,${y * 0.4}px,0) scale(-1.35,1.35)`;
  plane.update();
}
const rebuild = () => {
  plane.build();
  tick();
};
let f;
addEventListener(
  'scroll',
  () => {
    cancelAnimationFrame(f);
    f = requestAnimationFrame(tick);
  },
  { passive: true },
);
addEventListener('resize', rebuild);
addEventListener('load', rebuild);
document.fonts && document.fonts.ready.then(rebuild);

/* ---- menu ---- */
const burger = $('#burger'),
  menu = $('#menu');
function toggleMenu(open) {
  const v = open ?? !menu.classList.contains('on');
  if (v) closeSearch(); // the menu and the search never show together
  menu.classList.toggle('on', v);
  burger.classList.toggle('x', v);
  burger.setAttribute('aria-expanded', v);
  document.body.style.overflow = v ? 'hidden' : '';
}
burger.onclick = () => toggleMenu();
initSearch({ onOpen: () => toggleMenu(false) });
$('#searchBtn').addEventListener('click', () => (searchIsOpen() ? closeSearch() : openSearch()));
$$('#menu a').forEach((a) => a.addEventListener('click', () => toggleMenu(false)));
addEventListener('keydown', (e) => e.key === 'Escape' && toggleMenu(false));
$('.dn').onclick = (e) => {
  e.preventDefault();
  $('#wh').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
$('.nm').onclick = () => {
  if (state.isHome) scrollTo(0, 0);
};

/* ---- hash router: #/  #/hardware  #/hardware/some-slug  #/awards  #/resume ---- */
function route() {
  // the address looks like  #/hardware/vamp   or   #/hardware?tag=KiCad  (the part after ? is optional)
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const p = path.split('/').filter(Boolean);
  const params = Object.fromEntries(new URLSearchParams(query));
  state.isHome = !p[0];
  state.isAbout = p[0] === 'about-me' && !p[1];
  const landing = state.isHome || state.isAbout;
  document.body.classList.toggle('is-home', state.isHome);
  $('#home').classList.toggle('is-about', state.isAbout);
  $('#about-intro').hidden = $('#about-entries').hidden = !state.isAbout;
  $('#selected').hidden = state.isAbout;
  $('#home').style.display = landing ? '' : 'none';
  const pg = $('#page');
  pg.style.display = landing ? 'none' : '';
  if (state.isAbout) {
    document.title = 'About Me | ' + site.name;
    scrollTo(0, 0);
  } else if (!landing) {
    pg.innerHTML = renderPage(p, params);
    pg.classList.toggle('is-contact', p[0] === 'contact'); // contact page: fit one screen
    setupTileCycling(pg);
    setupCarousels(pg);
    setupContactForm(pg);
    fixWidows(pg);
    scrollTo(0, 0);
    document.title = ($('.pt', pg)?.textContent || '') + ' | ' + site.name;
  } else document.title = site.name;
  toggleMenu(false);
  // soft page transition: the page that is now showing fades in (see .enter in style.css)
  const arriving = landing ? $('#home') : pg;
  arriving.classList.remove('enter');
  void arriving.offsetWidth; // lets the animation start again
  arriving.classList.add('enter');
  landing ? rebuild() : tick();
  updateScrollLock();
  trackPage(); // counts the page, if analytics is on
}
/** The contact page is meant to fit one screen: lock scrolling while it fits, allow it only if it overflows. */
function updateScrollLock() {
  const onContact = !state.isHome && !state.isAbout && $('#page').classList.contains('is-contact');
  // measure #page itself (not the document), so the result does not depend on the lock we apply
  const fits = $('#page').scrollHeight <= innerHeight + 1;
  document.documentElement.classList.toggle('no-scroll', onContact && fits);
}
new ResizeObserver(updateScrollLock).observe($('#page')); // content height changed (messages, fonts, resize)
addEventListener('resize', updateScrollLock);

addEventListener('hashchange', route);
route();
updateScrollLock();
