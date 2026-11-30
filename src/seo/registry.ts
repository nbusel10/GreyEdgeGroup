/**
 * Authoritative public routes. Sitemap, prerender, llms.txt, and build
 * validation all read this module. Slugs come from the content collections,
 * not from a text search of the source files.
 */
import { story } from '../content/about'
import { serviceGroups } from '../content/advantage'
import { insights } from '../content/insights'
import { projects } from '../content/projects'
import { org } from '../content/site'
import { team } from '../content/team'

export const SITE_URL = 'https://greyedgegroup.com'

export interface PublicRoute {
  path: string
  priority: string
  kind: 'page' | 'project' | 'insight' | 'team'
}

const staticRoutes: PublicRoute[] = [
  { path: '/', priority: '1.0', kind: 'page' },
  { path: '/approach', priority: '0.9', kind: 'page' },
  { path: '/projects', priority: '0.9', kind: 'page' },
  { path: '/geothermal-101', priority: '0.9', kind: 'page' },
  { path: '/about', priority: '0.8', kind: 'page' },
  { path: '/insights', priority: '0.7', kind: 'page' },
  { path: '/contact', priority: '0.8', kind: 'page' },
  { path: '/privacy', priority: '0.3', kind: 'page' },
  { path: '/accessibility', priority: '0.3', kind: 'page' },
]

/** Long-form articles only. Redirect-only insight cards are not routes. */
export const longformInsights = insights.filter((insight) => (insight.body?.length ?? 0) > 0)

export function indexableRoutes(): PublicRoute[] {
  return [
    ...staticRoutes,
    ...projects.map(
      (project): PublicRoute => ({
        path: `/projects/${project.slug}`,
        priority: '0.7',
        kind: 'project',
      }),
    ),
    ...longformInsights.map(
      (insight): PublicRoute => ({
        path: `/insights/${insight.slug}`,
        priority: '0.6',
        kind: 'insight',
      }),
    ),
    ...team.map(
      (member): PublicRoute => ({
        path: `/team/${member.slug}`,
        priority: '0.5',
        kind: 'team',
      }),
    ),
  ]
}

export function absoluteUrl(path: string) {
  if (path === '/') return `${SITE_URL}/`
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

/** Concise llms.txt. Points at pages. It does not repeat their body copy. */
export function llmsText() {
  const lines = [
    `# ${org.name}`,
    '',
    `> ${org.tagline}. ${org.description}`,
    '',
    `${org.name} was founded in ${story.year}. The firm plans, designs, and delivers thermal energy networks for developers, campuses, and communities. Published services are feasibility, retro-commissioning, ambient temperature loop design, geosystem commissioning, and ongoing technical partnership.`,
    '',
    '## Primary pages',
    '',
    `- [Home](${absoluteUrl('/')})`,
    `- [Approach](${absoluteUrl('/approach')})`,
    `- [Projects](${absoluteUrl('/projects')})`,
    `- [Thermal Energy Networks 101](${absoluteUrl('/geothermal-101')})`,
    `- [About](${absoluteUrl('/about')})`,
    `- [Insights](${absoluteUrl('/insights')})`,
    `- [Start Planning](${absoluteUrl('/contact')})`,
    '',
    '## Services',
    '',
    ...serviceGroups.map(
      (group) => `- ${group.title}: ${group.items.join('; ')} (${absoluteUrl('/approach')}#services)`,
    ),
    '',
    '## Projects',
    '',
    ...projects.map((project) => `- [${project.name}](${absoluteUrl(`/projects/${project.slug}`)}): ${project.summary}`),
    '',
    '## Insights',
    '',
    ...longformInsights.map(
      (insight) => `- [${insight.title}](${absoluteUrl(`/insights/${insight.slug}`)}): ${insight.summary}`,
    ),
    '',
  ]
  return lines.join('\n')
}
