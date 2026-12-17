import { createAgent } from '@ui-sdk/react/agent'

if (!import.meta.env.DEV || import.meta.env.MODE !== 'test') {
  throw new Error('The library agent requires the Vite test server.')
}

export const agent = createAgent({
  allow({ label = '', action }) {
    if (label === 'Search videos') {
      return action === 'setValue' || action === 'clear'
    }
    return action === 'press' && /^(Filter by visibility|Sort videos), /.test(label)
  },
})
