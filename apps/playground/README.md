# Forma store playground

[Watch the recorded walkthrough](../../assets/demos/product.gif) or run `pnpm dev` from the repository root and open the local URL printed by Vite. Each tab has its own fictional catalog, profile and table preferences. **Reset demo** clears those changes and the assistant settings. The invitation dialog is a preview and sends no email.

## Exercise the guides

- Select **Create a product**, open **Products**, then **New product**. Enter a name, press Tab, set a positive price, press Tab again and save. Use the **Orders** navigation link during the second step to test recovery. Reload on the second step to test session persistence.
- Select **Find an order**, open **Orders**, enter `1048` and press Tab. Open the order to see its details. Escape closes the dialog.
- Select **Filter products**, open **Products**, then choose **Furniture**. Search for `chair` to combine both filters.
- Select **Update your profile** to edit the local display name. **Change preferences** adjusts the table row spacing in this tab.
- Select **Open invite dialog**, then **Invite**. The modal is marked with `data-agent-ignore`.

## Customize the assistant

Choose **Customize**. Switch between the four characters and preview a state on the launcher. Set **Language** to `fa` for Persian task names and guidance. The store itself stays in English. Theme changes apply to the assistant. **Copy installation code** copies SDK initialization settings. Register the workflows separately with the selectors in [flows.ts](src/flows.ts).

The optional server switch connects chat to `/api/agent`. Vite proxies this path to the local agent on port 5080. Use fictional data only. The server decides which provider answers. The guided task buttons always start local workflows.

Static hosting requires fallback to `index.html` for deep links, including `/products/new`. Configure a same-origin reverse proxy for server mode.
