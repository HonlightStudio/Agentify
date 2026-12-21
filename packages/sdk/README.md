# Agentify SDK

The optional developer console runs with the self-hosted agent. In the source workspace run `pnpm console` and configure the SDK endpoint to reach that agent through your application proxy. Never pass the console access key to the SDK. Local-only flows do not appear in server reports.

Use the local tarball before registry publication. Load the ESM entry or serve dist/agentify.min.js on your site.

```ts
import { Agentify } from '@agentify/sdk'
const assistant = Agentify.init({ language: 'en', mascot: 'mimo' })
assistant.registerFlow({id:'help', title:'Get help', steps:[
  {target:'[data-agent="help"]', message:'Select Help.', waitFor:'click'}
]})
assistant.open()
```

By default, the SDK runs locally. Setting endpoint enables remote processing of messages and UI metadata. Exclude private regions with data-agent-ignore and review your privacy policy. Always enforce tool permissions in the host.
