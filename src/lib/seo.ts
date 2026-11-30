/**
 * Document-head copy for indexable routes.
 * Visible page headings stay in the page components.
 */

export const SITE_URL = 'https://greyedgegroup.com'
export const ORG_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

export interface Crumb {
  name: string
  path: string
}

export interface FaqEntry {
  q: string
  a: string
}

interface StaticMeta {
  title: string
  description: string
  crumbs?: Crumb[]
}

/** Short brand suffix when the full title still fits a typical search result. */
export function withShortBrand(title: string) {
  const next = `${title} | GreyEdge`
  return next.length <= 60 ? next : title
}

function firstSentence(text: string) {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  const match = cleaned.match(/^[\s\S]*?[.!?](?=\s|$)/)
  return match ? match[0] : cleaned
}

export const pageMeta = {
  home: {
    title: 'Thermal Energy Network Design & Consulting | The GreyEdge Group',
    description:
      'Thermal utility master planners specializing in thermal energy networks (TENs), district geothermal, and campus-scale heating and cooling systems.',
  },
  approach: {
    title: 'Thermal Energy Network Engineering & Master Planning | GreyEdge',
    description:
      'Feasibility, design, and delivery for thermal energy networks, district geothermal, and central plants. One accountable partner, at any phase.',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Approach', path: '/approach' },
    ],
  },
  projects: {
    title: 'Thermal Energy Network & District Geothermal Projects | GreyEdge',
    description:
      'Campus, district, and community thermal energy network projects, including Colorado Mesa University, Weber State, Aspen, and Vail.',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Projects', path: '/projects' },
    ],
  },
  geothermal101: {
    title: 'Thermal Energy Networks 101: Geothermal & Ambient Loops | GreyEdge',
    description:
      'How thermal energy networks, district geothermal, and ambient temperature loops provide campus and community heating and cooling.',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Thermal Energy Networks 101', path: '/geothermal-101' },
    ],
  },
  about: {
    title: 'Geothermal & Thermal Energy Network Consultants | GreyEdge',
    description:
      'Engineers, modelers, and hydrogeologists planning thermal energy networks and district geothermal systems. Founded in 2016.',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'About', path: '/about' },
    ],
  },
  insights: {
    title: 'Thermal Energy Network Insights & Technical Guides | GreyEdge',
    description:
      'Guides and case studies on thermal energy networks, ambient temperature loops, campus geothermal, and district energy.',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Insights', path: '/insights' },
    ],
  },
  contact: {
    title: 'Start a Thermal Energy Network Feasibility Study | GreyEdge',
    description:
      'Talk with thermal utility master planners about a site, a feasibility study, district geothermal, or central plant planning.',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Contact', path: '/contact' },
    ],
  },
  privacy: {
    title: 'Privacy Policy — The GreyEdge Group',
    description:
      'How The GreyEdge Group collects, uses, and protects information when you visit our website or contact us.',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: '/privacy' },
    ],
  },
  accessibility: {
    title: 'Accessibility — The GreyEdge Group',
    description:
      'The GreyEdge Group builds greyedgegroup.com to WCAG 2.2 Level AA and welcomes reports of access barriers.',
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Accessibility', path: '/accessibility' },
    ],
  },
  notFound: {
    title: 'Page not found — The GreyEdge Group',
    description:
      'That page is not on The GreyEdge Group site. Head back to the homepage or browse projects and insights.',
  },
} satisfies Record<string, StaticMeta>

/**
 * System phrase already used in that project's description.
 * Hayden is a single-building geothermal HVAC project, not a thermal energy network.
 */
const PROJECT_SYSTEM: Record<string, string> = {
  aspen: 'Thermal Energy Network',
  vail: 'Ambient Temperature Loop',
  'steamboat-springs': 'Thermal Energy Network',
  '32-zed-zero-energy-district': 'Thermal Energy Network',
  breckenridge: 'Ambient Temperature Loop',
  'colorado-mesa': 'Thermal Energy Network',
  'crested-butte': 'Thermal Energy Network',
  'park-city': 'Thermal Energy Network',
  telluride: 'Thermal Energy Network',
  'pitkin-county': 'Ambient Temperature Loop',
  'winter-park': 'Thermal Energy Network',
  'mountain-village': 'Ambient Temperature Loop',
  lexington: 'Thermal Energy Network',
  fraser: 'Geothermal Heating District',
  hayden: 'Geothermal HVAC',
  'weber-state-university': 'Thermal Energy Network',
}

export function projectMeta(project: {
  name: string
  slug: string
  summary: string
  location?: string
}) {
  const system = PROJECT_SYSTEM[project.slug]
  return {
    title: system ? `${project.name}: ${system} | GreyEdge` : `${project.name} | GreyEdge`,
    description: project.summary,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Projects', path: '/projects' },
      { name: project.name, path: `/projects/${project.slug}` },
    ],
    creativeWork: {
      name: project.name,
      description: project.summary,
      location: project.location,
      /** Published system label. Hayden stays geothermal HVAC, not a thermal energy network. */
      about: system,
    },
  }
}

export function insightMeta(insight: { title: string; summary: string; slug: string }) {
  return {
    title: withShortBrand(insight.title),
    description: insight.summary,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'Insights', path: '/insights' },
      { name: insight.title, path: `/insights/${insight.slug}` },
    ],
    article: {
      headline: insight.title,
      description: insight.summary,
    },
  }
}

export function teamMeta(member: {
  name: string
  role: string
  slug: string
  bio: string[]
  credentials?: string | null
  email?: string | null
  phone?: string | null
  website?: string | null
  linkedin?: string | null
}) {
  const sentence = firstSentence(member.bio[0] ?? '')
  const sameAs = [member.linkedin, member.website].filter((url): url is string => Boolean(url))
  return {
    title: `${member.name}, ${member.role} | The GreyEdge Group`,
    description: sentence || `${member.name}, ${member.role}.`,
    crumbs: [
      { name: 'Home', path: '/' },
      { name: 'About', path: '/about' },
      { name: member.name, path: `/team/${member.slug}` },
    ],
    person: {
      name: member.name,
      jobTitle: member.role,
      description: sentence || undefined,
      email: member.email || undefined,
      telephone: member.phone || undefined,
      credentials: member.credentials || undefined,
      sameAs,
    },
  }
}

export function absoluteUrl(path: string) {
  if (path === '/') return `${SITE_URL}/`
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export interface PersonMeta {
  name: string
  jobTitle: string
  description?: string
  email?: string
  telephone?: string
  credentials?: string
  sameAs: string[]
}

export interface CreativeWorkMeta {
  name: string
  description: string
  location?: string
  about?: string
}

export function pageJsonLd({
  title,
  description,
  path,
  crumbs,
  image,
  article,
  faqs,
  person,
  creativeWork,
}: {
  title: string
  description?: string
  path: string
  crumbs?: Crumb[]
  image?: string
  article?: { headline: string; description?: string }
  faqs?: FaqEntry[]
  person?: PersonMeta
  creativeWork?: CreativeWorkMeta
}) {
  const url = absoluteUrl(path)
  const graph: Record<string, unknown>[] = []

  const webPage: Record<string, unknown> = {
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: title,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORG_ID },
  }
  if (description) webPage.description = description

  if (crumbs && crumbs.length > 1) {
    webPage.breadcrumb = { '@id': `${url}#breadcrumb` }
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: absoluteUrl(crumb.path),
      })),
    })
  }

  if (article) {
    webPage.mainEntity = { '@id': `${url}#article` }
    const articleNode: Record<string, unknown> = {
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: article.headline,
      description: article.description,
      mainEntityOfPage: { '@id': `${url}#webpage` },
      author: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
    }
    if (image) articleNode.image = image
    graph.push(articleNode)
  }

  if (person) {
    webPage.mainEntity = { '@id': `${url}#person` }
    const personNode: Record<string, unknown> = {
      '@type': 'Person',
      '@id': `${url}#person`,
      name: person.name,
      jobTitle: person.jobTitle,
      url,
      worksFor: { '@id': ORG_ID },
    }
    if (person.description) personNode.description = person.description
    if (person.email) personNode.email = person.email
    if (person.telephone) personNode.telephone = person.telephone
    if (image) personNode.image = image
    if (person.sameAs.length > 0) personNode.sameAs = person.sameAs
    if (person.credentials) {
      personNode.hasCredential = person.credentials.split(',').map((name) => ({
        '@type': 'EducationalOccupationalCredential',
        name: name.trim(),
      }))
    }
    graph.push(personNode)
  }

  if (creativeWork) {
    webPage.mainEntity = { '@id': `${url}#work` }
    const work: Record<string, unknown> = {
      '@type': 'CreativeWork',
      '@id': `${url}#work`,
      name: creativeWork.name,
      description: creativeWork.description,
      url,
      creator: { '@id': ORG_ID },
    }
    if (creativeWork.location) {
      work.locationCreated = { '@type': 'Place', name: creativeWork.location }
    }
    if (creativeWork.about) work.about = { '@type': 'Thing', name: creativeWork.about }
    if (image) work.image = image
    graph.push(work)
  }

  const visibleFaqs = faqs?.filter((faq) => faq.q && faq.a)
  if (visibleFaqs && visibleFaqs.length > 0) {
    webPage.mainEntity = { '@id': `${url}#faq` }
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: visibleFaqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    })
  }

  graph.unshift(webPage)
  return { '@context': 'https://schema.org', '@graph': graph }
}
