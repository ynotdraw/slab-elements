import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import * as accessibility from '../lib/accessibility.ts';
import * as animation from '../lib/animation.ts';
import { comparisons } from '../lib/compare.ts';
import { anchor, api, type ApiKind } from '../lib/elements.ts';
import * as getStarted from '../lib/get-started.ts';
import * as llms from '../lib/llms.ts';
import { releases } from '../lib/releases.ts';
import { showcases } from '../lib/showcases.ts';
import * as starterKit from '../lib/starter-kit.ts';
import * as serverRendering from '../lib/server-rendering.ts';
import * as testing from '../lib/testing.ts';
import * as upgrade from '../lib/upgrade.ts';

// What the site's search looks through: every component, every section of
// the guides, every release, the other pages, and each attribute, property,
// method, event, slot, part and state in the components' API tables. It's fetched the first time the search is
// opened, so no page carries it. `href` is from the site's root.
export interface SearchEntry {
  // A row of a component's API, which is shown only once something's typed,
  // rather than a page or a section of one.
  api?: boolean;

  href: string;

  // Where it is, shown beside the title: a component's group or a guide's
  // name.
  kind: string;

  // More to match on than the title, never shown.
  text: string;

  title: string;
}

// Text without the Markdown that's in it: `code`, **bold** and [links](path).
const plain = (text = '') =>
  text.replaceAll(/`|\*\*/g, '').replaceAll(/\[([^\]]+)\]\([^)]*\)/g, '$1');

// Each row of each element's API tables on a component's page, named as it's
// written, like `label`, `showModal()` or `:state(open)`, beside its element.
const apiEntries = (
  page: string,
  title: string,
  tag: string,
): SearchEntry[] => {
  const { attributes, events, methods, parts, properties, slots, states } =
    api(tag);

  const rows: {
    description?: string;
    kind: ApiKind;
    name: string;
    title: string;
  }[] = [
    ...attributes.map(({ description, name }) => ({
      description,
      kind: 'attribute' as const,
      name,
      title: name,
    })),
    ...properties.map(({ description, name }) => ({
      description,
      kind: 'property' as const,
      name,
      title: name,
    })),
    ...methods.map(({ description, signature }) => ({
      description,
      kind: 'method' as const,
      name: signature,
      title: `${signature.replace(/\(.*$/, '')}()`,
    })),
    ...events.map(({ description, name }) => ({
      description,
      kind: 'event' as const,
      name,
      title: name,
    })),
    ...slots
      .filter(({ name }) => name !== '(default)')
      .map(({ description, name }) => ({
        description,
        kind: 'slot' as const,
        name,
        title: name,
      })),
    ...parts.map(({ description, name }) => ({
      description,
      kind: 'part' as const,
      name,
      title: name,
    })),
    ...states.map(({ description, name }) => ({
      description,
      kind: 'state' as const,
      name,
      title: `:state(${name})`,
    })),
  ];

  return rows.map((row) => ({
    api: true,
    href: `components/${page}/#${anchor(tag, row.kind, row.name)}`,
    kind: `${tag} ${row.kind}`,
    text: plain(`${title} ${row.description}`),
    title: row.title,
  }));
};

export const GET: APIRoute = async () => {
  const components = (await getCollection('components')).toSorted((a, b) =>
    a.data.title.localeCompare(b.data.title),
  );

  const guides = [
    { guide: getStarted, path: 'get-started/' },
    { guide: upgrade, path: 'upgrade/' },
    { guide: starterKit, path: 'starter-kit/' },
    { guide: animation, path: 'animation/' },
    { guide: serverRendering, path: 'server-rendering/' },
    { guide: testing, path: 'testing/' },
    { guide: accessibility, path: 'accessibility/' },
    { guide: llms, path: 'llms/' },
    ...comparisons.map((guide) => ({ guide, path: `compare/${guide.slug}/` })),
  ];

  // A release with a page of its own links to it, and the rest to their place
  // in the list of releases. Each matches on everything that changed in it.
  const versions = releases().map(({ announcement, markdown, version }) => ({
    entry: {
      href: announcement ? `releases/${version}/` : `releases/#v${version}`,
      kind: 'Release',
      text: plain(
        [
          announcement?.summary,
          announcement?.intro,
          ...(announcement?.tldr?.points ?? []),
          ...markdown,
        ].join(' '),
      ),
      title: `Slab ${version}`,
    },
    announcement,
    version,
  }));

  // What's new on a release's page. A release walked through a component at a
  // time has a section for each highlight and note. A TL;DR has one for each
  // spotlight, and its highlights and additions are tiles in a section each.
  const releaseSections = versions.flatMap(({ announcement, version }) => {
    if (!announcement) {
      return [];
    }

    const { highlights, notes = [], tldr } = announcement;

    const sections = tldr
      ? [
          ...highlights.map(({ text, title }) => ({
            id: 'components',
            text,
            title,
          })),
          ...(tldr.spotlights ?? []).map(({ id, lede, title }) => ({
            id,
            text: lede,
            title,
          })),
          ...tldr.additions.map(({ text, title }) => ({
            id: 'also',
            text,
            title,
          })),
        ]
      : [
          ...highlights.map(({ component, text, title }) => ({
            id: component,
            text,
            title,
          })),
          ...notes,
        ];

    return sections.map(({ id, text, title }) => ({
      href: `releases/${version}/#${id}`,
      kind: `Slab ${version}`,
      text: plain(text),
      title,
    }));
  });

  const entries: SearchEntry[] = [
    ...components.map(({ data, id }) => ({
      href: `components/${id}/`,
      kind: data.group,
      text: plain([...data.tags, data.element, data.summary].join(' ')),
      title: data.title,
    })),
    ...guides.map(({ guide, path }) => ({
      href: path,
      kind: 'Guide',
      text: plain(guide.summary),
      title: guide.title,
    })),
    {
      href: 'components/',
      kind: 'Page',
      text: 'Every element, grouped',
      title: 'Components',
    },
    {
      href: 'showcase/',
      kind: 'Page',
      text: showcases.map(({ title }) => title).join(' '),
      title: 'Showcase',
    },
    {
      href: 'releases/',
      kind: 'Page',
      text: 'Every version and what changed in it. Changelog',
      title: 'Releases',
    },
    ...guides.flatMap(({ guide, path }) =>
      guide.sections.map(({ coda, heading, id, points = [], text }) => ({
        href: `${path}#${id}`,
        kind: guide.title,
        text: plain(
          [
            text,
            ...points.flatMap((point) => [point.title, point.text]),
            coda ?? '',
          ].join(' '),
        ),
        title: heading,
      })),
    ),
    ...versions.map(({ entry }) => entry),
    ...releaseSections,
    ...components.flatMap(({ data, id }) =>
      data.tags.flatMap((tag) => apiEntries(id, data.title, tag)),
    ),
  ];

  return new Response(JSON.stringify(entries), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
