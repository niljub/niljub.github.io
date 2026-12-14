# niljub.github.io

Personal portfolio and project status page served by GitHub Pages from the root of `main`. There is no build step. From the repository root, run `python -m http.server 8000` and open `http://localhost:8000` to preview it.

`index.html` contains the terminal-style service table, the dated GitHub snapshot with 48-month text sparklines, and the collapsible status legend. `styles.css` handles the phosphor-green palette in both color schemes, and `status.js` refreshes the rows from the public GitHub REST API. The 15-minute session cache also prevents repeated requests after a failure. The page works from the HTML snapshot with JavaScript off or the API unavailable.

## Custom domain

When the current app on `niljub.dev` is ready to move, use **Settings → Pages → Custom domain** to add `niljub.dev`, then update the apex DNS records per [GitHub’s instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site#configuring-an-apex-domain). Leave the domain and DNS settings as they are until the current app has moved.
