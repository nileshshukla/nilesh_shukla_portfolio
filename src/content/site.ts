/**
 * Site-wide profile content. Edit this file to change the name, headline,
 * focus areas or contact links shown across the site.
 */
export interface FocusArea {
  title: string;
  description: string;
  keywords: string[];
}

export const site = {
  name: 'Nilesh Shukla',
  role: 'Staff Data Engineer',
  headline: 'Data platforms, distributed systems, and data architecture that scale.',
  intro:
    'I design and build the systems that move, model, and serve data reliably. This portfolio walks through problems I have worked on, each with an interactive demonstration on synthetic data and notes on how I would engineer it today.',
  links: {
    github: 'https://github.com/nileshshukla',
    email: 'nilesh.webmaster@gmail.com',
    /** Add your LinkedIn profile URL to show it in the header and contact section. */
    linkedin: '' as string,
  },
  focusAreas: [
    {
      title: 'Data platforms',
      description:
        'Warehouse and lakehouse foundations, modelling layers, orchestration, and the developer experience that lets teams ship trustworthy data quickly.',
      keywords: ['Modelling', 'Orchestration', 'Data quality', 'Governance'],
    },
    {
      title: 'Distributed systems',
      description:
        'Batch and streaming pipelines that partition work sensibly, recover from failure, and stay idempotent when they are retried or replayed.',
      keywords: ['Partitioning', 'Idempotency', 'Backfills', 'Streaming'],
    },
    {
      title: 'Scalable data architecture',
      description:
        'Designs that make the expensive path rare: indexing, incremental processing, clear contracts between producers and consumers, and observable failure modes.',
      keywords: ['Contracts', 'Incremental', 'Indexing', 'Observability'],
    },
  ] satisfies FocusArea[],
};
