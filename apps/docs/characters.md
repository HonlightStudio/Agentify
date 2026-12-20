# Character gallery

![Mimo, Mochi, Boo and Orbit](/gallery.png)

Choose **Customize** in the playground. Pick a character, adjust the size and colors and try pointing in each direction. Copy the generated initialization code. The gallery previews the launcher itself.

```ts
import { Agentify } from '@agentify/sdk'
const a = Agentify.init({mascot: {
  preset:'mimo', name:'Alex', color:'#8B92F8', accentColor:'#73D69A',
  size:64, position:'bottom-left', animations:true, followTarget:true
}})
a.setState('pointing-right')
```

Sizes are 24–160 CSS pixels. Default position is bottom-right. `mascot: false` displays a text launcher. An options object can use `image: '/friend.png'` or `assets: {idle:'/rest.svg', thinking:'/think.svg'}`. Provide the idle fallback. Assets are loaded by the browser. Serve them locally. To replace the entire visual, supply a trusted `render(state)` function returning Preact children. Avoid injecting HTML or attaching listeners outside the component.

The exported `states` tuple covers idle, hover, greeting, listening, thinking, speaking, guiding, pointing-left, pointing-right, pointing-up, pointing-down, waiting, success, confused, error and sleeping. Use a 100 × 100 viewBox and preserve eye and limb groups. Test every pose at 40 and 64 pixels, with reduced motion and a high contrast theme. The launcher owns the accessible name. Keep decorative SVG hidden from assistive technology. Only contribute original work with permission to distribute it under MIT.
