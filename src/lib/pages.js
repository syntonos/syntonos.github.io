/**
 * Subpage templates: category pages, project pages, awards and resume.
 * `renderPage(routeParts, params)` returns the HTML string for the current route
 * (`params` = the bit after ? in the address, e.g. #/hardware?tag=KiCad gives { tag: 'KiCad' }).
 */
import { site } from '../data/site.js';
import { categories, projects, aboutEntries, scoreLabels } from '../data/projects.js';
import { awards, resume } from '../data/pages.js';
import { asset } from './dom.js';
import { coverOf, galleryOf, imagesOf, imgTag, tileBg } from './media.js';
import { carouselHTML } from './carousel.js';
import { projectBody, renderMarkdown } from './markdown.js';
import { projectLinks, linkHTML } from './links.js';
import { mailLink } from './mail.js';
import { now } from 'virtual:content';

// ---------- small helpers ----------
const EXTERNAL = 'target="_blank" rel="noopener"';
const inCategory = (key) => (key === 'about-me' ? aboutEntries : projects.filter((p) => p.category === key));
const backLink = (href, text) => `<a class="back" href="${href}">← ${text}</a>`;
/** "Not found": a paper plane that flew off course, with a way home. */
const notFound = () => `
  <h1 class="pt">Lost?</h1>
  <p class="lead">404 Not Found.</p>
  <svg class="lost" viewBox="0 0 520 170" aria-hidden="true">
    <path class="lost-path" d="M10 140 C 120 140, 140 40, 250 60 S 400 150, 470 70" />
    <g class="lost-plane" transform="translate(470 70) rotate(-49)">
      <polygon points="26,0 -30,-17 -10,0" fill="#ffffff" />
      <polygon points="26,0 -10,0 -30,17" fill="#c4c4cb" />
    </g>
  </svg>
  <p><a class="ul" href="#/">Take me back home.</a></p>`;

const STATUS_LABEL = { idea: 'Idea', 'in progress': 'In progress', paused: 'Paused', finished: 'Finished' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** '2026-03-14' -> 'Mar 14, 2026', '2026-03' -> 'Mar 2026', '2026' -> '2026' */
const niceDate = (s) => {
  const [y, m, d] = String(s).split('-');
  return [m && MONTHS[+m - 1], d && `${+d},`, y].filter(Boolean).join(' ');
};
/** [['Role', '2024'], ...] -> divider rows */
const rows = (list) => list.map(([a, b]) => `<div class="row"><span>${a}</span><i>${b}</i></div>`).join('');

/** [{ name, description }, ...] -> name with a short description below */
const items = (list) =>
  list.map(({ name, description }) => `<div class="item"><b>${name}</b><p>${description}</p></div>`).join('');

/** One project tile (used on category pages and in "Next up"). */
function tile(p, style = '') {
  const angle = 120 + inCategory(p.category).indexOf(p) * 25; // varies the gradient per tile
  const imgs = coverOf(p); // the project's `cover` if it has one, otherwise its home-page images
  // every picture is stacked in the tile; setupTileCycling() (media.js) fades through them on hover
  const pics = imgs
    .map((im, j) => imgTag(im.src, im.alt, { cls: j ? '' : 'on', sizes: '(max-width: 760px) 50vw, 300px' }))
    .join('');
  const ti = imgs.length
    ? `<div class="ti has-img">${pics}</div>`
    : `<div class="ti" style="${tileBg(p, angle)}"></div>`;
  return `<a class="tile" href="#/${p.category}/${p.slug}" style="${style}">
    ${ti}
    <b>${p.title}</b><small>${[categories[p.category].title, p.year].filter(Boolean).join(', ')}${
      p.status && p.status !== 'finished' ? ` · ${STATUS_LABEL[p.status].toLowerCase()}` : ''
    }</small></a>`;
}

/**
 * `scores` can be a list of { label, value, note } (custom per project), or the short
 * form { fun, usability, subjective, objective } which uses the default labels.
 */
function scoreItems(p) {
  if (Array.isArray(p.scores)) return p.scores;
  return scoreLabels.map(([key, label, note]) => ({
    label,
    value: p.scores[key],
    note: p.scoreNotes?.[key] || note,
  }));
}

// ---------- category page (#/hardware) ----------
/** "2x1" -> { w: 2, h: 1 } (columns x rows). Width 1-4, height 1-3. Returns null if the project has no `size`. */
function tileSize(p) {
  const m = /^\s*(\d)\s*[x×]\s*(\d)\s*$/i.exec(p.size || '');
  return m ? { w: Math.min(4, Math.max(1, +m[1])), h: Math.min(3, Math.max(1, +m[2])) } : null;
}

/**
 * The row of filter links under the category title: "All" plus every tag used in the category
 * (a project's `tags`, or its `skills` if it has no tags). The chosen tag is kept in the address (?tag=KiCad).
 */
function tagBar(key, list, active) {
  const counts = new Map(); // lowercase tag -> { label, count }
  list.forEach((p) =>
    (p.tags || []).forEach((t) => {
      const e = counts.get(t.toLowerCase()) || { label: t, count: 0 };
      e.count++;
      counts.set(t.toLowerCase(), e);
    }),
  );
  if (list.length < 2 || !counts.size) return '';
  const tags = [...counts.entries()].sort(
    (a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label),
  );
  const link = (href, label, on) => `<a class="${on ? 'on' : ''}" href="${href}">${label}</a>`;
  return `<nav class="tags" aria-label="Filter by skill">${link(`#/${key}`, 'All', !active)}${tags
    .map(([k, e]) => link(`#/${key}?tag=${encodeURIComponent(e.label)}`, e.label, k === active))
    .join('')}</nav>`;
}

function categoryPage(key, params = {}) {
  const { title, blurb } = categories[key];
  const all = inCategory(key);
  const active = (params.tag || '').toLowerCase();
  const items = active ? all.filter((p) => (p.tags || []).some((t) => t.toLowerCase() === active)) : all;
  let html = `<h1 class="pt">${title}</h1><p class="lead">${blurb}</p>${tagBar(key, all, active)}`;
  if (!all.length) return html + '<p class="body">Projects coming soon.</p>';
  if (!items.length) return html + '<p class="body">Nothing here with that tag.</p>';
  // If any project in this category has a `size`, tiles use exactly the sizes you chose (projects
  // without one are 1x1) and the grid packs them together. Otherwise the automatic layout below is used.
  if (items.some((p) => p.size)) {
    const tiles = items.map((p) => {
      const { w, h } = tileSize(p) || { w: 1, h: 1 };
      return tile(p, `--w:${w};--h:${h};--wm:${Math.min(w, 2)}`); // --wm = width on phones (2 columns)
    });
    return html + `<div class="mod">${tiles.join('')}</div>`;
  }
  // Tiles are laid out in blocks of 4. The CSS classes v0/v1/v2 pick the arrangement
  // (2x2 + tall + 2 small / wide + 2 small + 2x2 / ...) and repeat every 3 blocks.
  for (let b = 0; b * 4 < items.length; b++) {
    html += `<div class="blk v${b % 3}">${items
      .slice(b * 4, b * 4 + 4)
      .map((p) => tile(p))
      .join('')}</div>`;
  }
  return html;
}

// ---------- project page (#/hardware/some-slug) ----------
function projectNavigation(p, siblings) {
  // Previous / next project in this category's order
  const at = siblings.indexOf(p);
  const prev = siblings[at - 1];
  const after = siblings[at + 1];
  const stepLink = (q, label) =>
    q ? `<small>${label}</small><a class="ul" href="#/${q.category}/${q.slug}">${q.title}</a>` : '';
  const prevNext =
    siblings.length > 1
      ? `<div class="pn"><div>${stepLink(prev, 'Previous')}</div><div class="r">${stepLink(after, 'Next')}</div></div>`
      : '';

  // "Next up": only portfolio projects, even when reading an About Me entry
  const next = projects
    .filter((q) => q !== p)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  return `
    ${prevNext}
    <h2 class="h3" style="margin-top:84px">Next up</h2>
    <div class="sug">${next.map((q) => tile(q)).join('')}</div>`;
}

function projectPage(categoryKey, slug) {
  const siblings = inCategory(categoryKey);
  const p = siblings.find((q) => q.slug === slug);
  if (!p) return notFound();

  if (categoryKey === 'about-me') {
    const images = p.gallery.length ? galleryOf(p) : imagesOf(p);
    const text = `<div class="pj-text about-text">
      ${p.summary ? `<p class="lead">${p.summary}</p>` : ''}
      ${p.body ? `<div class="md">${renderMarkdown(p.body, p)}</div>` : ''}
    </div>`;
    return `${backLink('#/about-me', 'About Me')}
      <h1 class="pt about-title">${p.title}</h1>
      ${images.length ? `<div class="pj-split">${text}${carouselHTML(images)}</div>` : text}
      ${projectNavigation(p, siblings)}`;
  }

  // The X/10 boxes (only if the project has `scores`). Each project defines its own
  // labels, values and hover notes (see projects.js).
  const scoreBoxes = p.scores
    ? `<div class="sc">${scoreItems(p)
        .map(
          ({ label, value, note }) => `
        <div class="box" tabindex="0" onclick="this.classList.toggle('open')">
          <div class="l">${label}</div>
          <div class="n">${value}<span>/10</span></div>
          ${note ? `<div class="d">${note}</div>` : ''}
        </div>`,
        )
        .join('')}</div>`
    : '';

  // skills separated by dots, with generous space around each dot (see .sk in style.css)
  const skills = p.skills?.length
    ? `<p class="sk">${p.skills.map((s) => `<span>${s}</span>`).join('<i class="dot" aria-hidden="true">·</i>')}</p>`
    : '';

  // All of the project's links (wiki, GitHub, and any in `links`): as many as you like
  const allLinks = projectLinks(p);
  const links = allLinks.length
    ? `<div class="lk${allLinks.length <= 3 ? ' few' : ''}">${allLinks.map(linkHTML).join('')}</div>`
    : '';

  // Description on the left and an image carousel on the right, if the project has a `gallery`
  const body = `<div class="md">${renderMarkdown(projectBody(p), p)}</div>`;
  const gallery = galleryOf(p);
  // The description, skills and links form one text column, so skills and links sit right under the
  // description (with a little space) no matter how tall the carousel is.
  const text = `<div class="pj-text">${body}${skills}${links}</div>`;
  const content = gallery.length ? `<div class="pj-split">${text}${carouselHTML(gallery)}</div>` : text;

  return `
    ${backLink('#/' + categoryKey, categories[categoryKey].title)}
    <h1 class="pt">${p.title}</h1>
    <p class="meta">${[
      [categories[categoryKey].title, p.year].filter(Boolean).join(', '),
      p.status && STATUS_LABEL[p.status],
      p.updated && `Updated ${niceDate(p.updated)}`,
    ]
      .filter(Boolean)
      .join(' · ')}</p>
    ${scoreBoxes}
    ${content}
    ${projectNavigation(p, siblings)}`;
}

// ---------- awards (#/awards) ----------
function awardsPage() {
  return `<h1 class="pt">Awards</h1>${awards
    .map(
      (a) =>
        `<div class="aw"><span>${a.name}</span><span>${a.description}</span><span>${a.year}</span></div>`,
    )
    .join('')}`;
}

// ---------- resume (#/resume) ----------
function resumePage() {
  const r = resume;
  // one or two download buttons: `pdfs` in src/data/pages.js (the older single `pdf` field also works)
  const files = r.pdfs?.length ? r.pdfs : [{ label: 'Download PDF', file: r.pdf }];
  const downloads = files
    .map((f) => {
      const attrs = f.file ? `href="${asset(f.file)}" download` : 'href="#/resume"';
      return `<a class="rz dl" ${attrs} aria-label="${f.label}"><span>${f.label}</span><svg viewBox="0 0 24 24"><path d="M12 4v13"/><path d="M6 12l6 6 6-6"/></svg></a>`;
    })
    .join('');
  return `
    <h1 class="pt">Resume</h1>
    <p class="lead">${r.intro}</p>
    <div class="dl-row">${downloads}</div>
    <p class="body" style="margin:0 0 40px">Contact me through
      ${mailLink('email')},
      <a class="ul" href="${site.links.Instagram}" ${EXTERNAL}>instagram</a>, or
      <a class="ul" href="${site.links.LinkedIn}" ${EXTERNAL}>linkedin</a>.</p>
    <p class="h3">Experience</p>${rows(r.experience)}
    <p class="h3">Education</p>${rows(r.education)}
    <p class="h3">Skills</p><p class="body">${r.skills}</p>
    <div class="two" style="margin-top:28px">
      <div><h2 class="h3">Activities</h2>${items(r.activities)}</div>
      <div><h2 class="h3">Side quests</h2>${items(r.sideQuests)}</div>
    </div>`;
}

// ---------- contact (#/contact) ----------
function contactPage() {
  // Two columns: left = description + direct links, right = the form fields, and the Send button centered
  // underneath both. The page is sized to fit one screen (it only scrolls if the window is too short).
  return `
    <div class="contact-wrap">
    <h1 class="pt">Contact</h1>
    <div class="cp">
      <div class="cp-info">
        <p class="lead">${site.contact.description}</p>
        <p class="body">Contact me directly through
          ${mailLink('email')},
          <a class="ul" href="${site.links.Instagram}" ${EXTERNAL}>instagram</a>, or
          <a class="ul" href="${site.links.LinkedIn}" ${EXTERNAL}>linkedin</a>.</p>
      </div>
      <form class="cf" id="contact-form" novalidate>
      <label>Name
        <input name="name" type="text" autocomplete="name" />
        <em class="err"></em>
      </label>
      <label>Email
        <input name="email" type="email" autocomplete="email" inputmode="email" />
        <em class="err"></em>
      </label>
      <label>Message
        <textarea name="message" rows="4"></textarea>
        <em class="err"></em>
      </label>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" />
    </form>
      <div class="cp-send">
        <button class="rz" type="submit" form="contact-form"><span>Send</span></button>
        <p class="cf-status" role="status"></p>
      </div>
    </div>
    </div>`;
}

// ---------- now (#/now) ----------
// Written in content/now.md: what you are doing at the moment. The menu link appears when that file exists.
function nowPage() {
  if (!now) return notFound();
  const updated = now.updated ? `<p class="meta">Updated ${niceDate(now.updated)}</p>` : '';
  return `<h1 class="pt">${now.title}</h1>${updated}<div class="md">${renderMarkdown(now.body, { category: 'now', slug: '' })}</div>`;
}

// ---------- router entry ----------
/** @param {string[]} parts route parts, e.g. ['hardware', 'bench-power-supply'] */
export function renderPage(parts, params = {}) {
  const [first, second] = parts;
  if (categories[first]) return second ? projectPage(first, second) : categoryPage(first, params);
  if (first === 'awards') return awardsPage();
  if (first === 'resume') return resumePage();
  if (first === 'contact') return contactPage();
  if (first === 'now') return nowPage();
  return notFound();
}
