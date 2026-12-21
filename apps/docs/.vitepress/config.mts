import { defineConfig } from 'vitepress'
export default defineConfig({
  title: 'Agentify',
  description: 'Give visitors a guide inside your product',
  head: [['link', { rel: 'icon', href: '/icon.svg' }]],
  themeConfig: {
    logo: '/icon.svg',
    search: { provider: 'local' },
    nav: [
      { text: 'Quick start', link: '/start' },
      { text: 'API', link: '/sdk' },
    ],
    sidebar: [
      {
        text: 'Build a guide',
        items: [
          { text: 'Quick start', link: '/start' },
          { text: 'SDK and events', link: '/sdk' },
          { text: 'Characters', link: '/characters' },
          { text: 'HTML, React and .NET', link: '/examples' },
        ],
      },
      {
        text: 'Connect your site',
        items: [
          { text: 'Scanner and manifests', link: '/cli' },
          { text: 'Providers, Docker and HTTP', link: '/server' },
          { text: 'Developer console', link: '/console' },
          { text: 'Safety and accessibility', link: '/safety' },
          { text: 'Architecture and contributing', link: '/architecture' },
        ],
      },
    ],
  },
})
