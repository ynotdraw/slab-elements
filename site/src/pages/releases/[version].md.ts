import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntry } from 'astro:content';
import { markdown } from '../../lib/get-started.ts';
import {
  sections as upgradeSections,
  title as upgradeTitle,
} from '../../lib/upgrade.ts';
import {
  announcements,
  isPublished,
  type Announcement,
  type Tldr,
} from '../../lib/releases.ts';

export const getStaticPaths = (() =>
  announcements.map((announcement) => ({
    params: { version: announcement.version },
    props: { announcement },
  }))) satisfies GetStaticPaths;

// A link from the site's root, pointed at its twin from this one, a folder
// down.
const fromHere = (text: string) =>
  markdown(text).replaceAll(/\]\((?!https?:)/g, '](../');

// A TL;DR's sections: the short version, a line per new component, and
// every fix with the components it's in.
const tldrSections = async (
  { highlights, version }: Announcement,
  {
    additions,
    checks,
    checksLede,
    fixes,
    fixesTitle = 'Accessibility, everywhere',
    points,
    spotlights = [],
    upgradeGuide = false,
  }: Tldr,
) => {
  const title = async (component: string) =>
    (await getEntry('components', component))?.data.title ?? component;

  return [
    ['## TL;DR', points.map((point) => `- ${point}`).join('\n')].join('\n\n'),
    highlights.length > 0 &&
      [
        '## New components',
        highlights
          .map(
            ({ component, text, title }) =>
              `- [${title}](../components/${component}.md): ${text}`,
          )
          .join('\n'),
      ].join('\n\n'),
    ...spotlights.map((spotlight) =>
      [
        `## ${spotlight.title}`,
        spotlight.lede,
        ...[spotlight.before, spotlight.after].map(
          ({ code, label, lang }) =>
            `${label}:\n\n\`\`\`${lang}\n${code}\n\`\`\``,
        ),
        ...spotlight.examples.map(({ code, example, text, title }) =>
          [
            `### ${title}`,
            text,
            code
              ? `\`\`\`${code.lang}\n${code.code}\n\`\`\``
              : example &&
                `\`\`\`html\n${example.replaceAll('slab-styled-', 'slab-')}\n\`\`\``,
          ]
            .filter(Boolean)
            .join('\n\n'),
        ),
        fromHere(`[${spotlight.more}](${spotlight.href})`),
      ].join('\n\n'),
    ),
    [
      highlights.length > 0 ? '## Also new' : '## New features',
      additions
        .map(
          ({ href, text, title }) =>
            `- ${fromHere(`[${title}](${href})`)}: ${text}`,
        )
        .join('\n'),
    ].join('\n\n'),
    fixes.length > 0 &&
      [
        `## ${fixesTitle}`,
        ...(await Promise.all(
          fixes.map(async (group) =>
            [
              `### ${group.title}`,
              (
                await Promise.all(
                  group.fixes.map(
                    async ({ components, text }) =>
                      `- ${text} In ${(await Promise.all(components.map(title))).join(', ')}.`,
                  ),
                )
              ).join('\n'),
            ].join('\n\n'),
          ),
        )),
      ].join('\n\n'),
    checks.length > 0 &&
      [
        '## Before you upgrade',
        ...(checksLede ? [checksLede] : []),
        ...checks.map(({ after, before, lang = 'css', text, title }) =>
          [
            `### ${title}`,
            text,
            `Before:\n\n\`\`\`${lang}\n${before}\n\`\`\``,
            `After:\n\n\`\`\`${lang}\n${after}\n\`\`\``,
          ].join('\n\n'),
        ),
      ].join('\n\n'),
    upgradeGuide &&
      [
        '## Before you upgrade',
        `${upgradeSections.length - 1} changes can break what you have. They're why this is a major release. [${upgradeTitle}](../upgrade.md) says what to change for each.`,
        upgradeSections
          .slice(1)
          .map(({ heading, id }) => `- [${heading}](../upgrade.md#${id})`)
          .join('\n'),
      ].join('\n\n'),
    ['## Upgrade', `\`\`\`sh\npnpm add slab-elements@${version}\n\`\`\``].join(
      '\n\n',
    ),
  ];
};

export const GET: APIRoute<{ announcement: Announcement }> = async ({
  props,
}) => {
  const {
    dedication,
    highlights,
    intro,
    notes = [],
    summary,
    tldr,
    version,
  } = props.announcement;
  const published = isPublished(version);

  if (tldr) {
    const text = [
      `# Slab ${version}`,
      `> ${summary}`,
      intro,
      !published &&
        `${version} isn't on npm yet. This is what's in it, from \`main\`, ahead of the release.`,
      dedication &&
        [
          `## In memory of [${dedication.name}](${dedication.href})`,
          `> ${dedication.text}\n>\n> — ${dedication.by}`,
          dedication.donation,
        ].join('\n\n'),
      ...(await tldrSections(props.announcement, tldr)),
    ]
      .filter(Boolean)
      .join('\n\n');

    return new Response(`${text}\n`, {
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
  }

  const sections = await Promise.all(
    highlights.map(async (highlight) => {
      const entry = await getEntry('components', highlight.component);

      if (!entry) {
        throw new Error(
          `There's no component page for "${highlight.component}".`,
        );
      }

      return [
        `## ${highlight.title}`,
        highlight.text,
        `\`\`\`html\n${(highlight.usage ?? entry.data.usage).trim()}\n\`\`\``,
        `[Read the ${highlight.title.replace(/ ranges$/, '')} docs](../components/${entry.id}.md)`,
      ].join('\n\n');
    }),
  );

  const text = [
    `# Slab ${version}`,
    `> ${summary}`,
    intro,
    !published &&
      `${version} isn't on npm yet. This is what's in it, from \`main\`, ahead of the release.`,
    ...sections,
    ...(await Promise.all(
      notes.map(async ({ component, text, title }) => {
        const entry = component && (await getEntry('components', component));

        return [
          `## ${title}`,
          fromHere(text),
          entry && `\`\`\`html\n${entry.data.usage.trim()}\n\`\`\``,
        ]
          .filter(Boolean)
          .join('\n\n');
      }),
    )),
    [
      '## Upgrade',
      `It's a patch release, with nothing to change in what you have.${published ? ` Every change is in [the release notes](../releases.md).` : ''}`,
      `\`\`\`sh\npnpm add slab-elements@${version}\n\`\`\``,
    ].join('\n\n'),
  ]
    .filter(Boolean)
    .join('\n\n');

  return new Response(`${text}\n`, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
