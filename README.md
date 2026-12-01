# Smart Tomato Farm Dashboard

The current milestone is the responsive web dashboard based on the Figma frame. The mobile app is a later milestone.

## Run locally

```sh
npm install
npm run dev
```

## Deploy to GitHub Pages

The GitHub Actions workflow builds and deploys this site whenever you push to
the `master` branch. It also supports manual runs from the Actions tab. Vite
uses the Pages base path during the workflow build, so imported images and other
assets work from a project site's subpath.

1. Create a GitHub repository for this project.
2. In the repository, open **Settings → Pages** and set the build and deployment
   source to **GitHub Actions**.
3. Add the repository as a remote and push the `master` branch (replace the
   URL with your repository's URL):

   ```sh
   git remote add origin https://github.com/<OWNER>/<REPOSITORY>.git
   git add .
   git commit -m "Prepare GitHub Pages deployment"
   git push -u origin master
   ```

4. Open the repository's **Actions** tab and wait for **Deploy to GitHub Pages**
   to finish. The site URL is shown in the deployment job; project sites
   typically use `https://<OWNER>.github.io/<REPOSITORY>/`.

If your default branch is not `master`, update the branch in
`.github/workflows/deploy.yml` before pushing.

## Project structure

- `src/components/` contains the dashboard panels, navigation, metric tiles, and charts.
- `src/data/mockData.ts` is the single source for the sample sensor readings, alerts, chart points, and insights.
- `src/styles/tokens.css` defines the color palette, typography, radii, shadows, and layout dimensions.
- `src/assets/` contains the locally stored Figma imagery used by the dashboard.

## Editing and API integration

Update theme values in `src/styles/tokens.css` and dashboard sample values in `src/data/mockData.ts`. The UI currently reads mock data; when the IoT API is available, replace the mock-data exports with a typed API/data adapter while keeping the component props and view models stable.

The Figma design specifies Nimbus Sans. The stylesheet uses it when installed and falls back to Segoe UI or Arial.

## Scripts

- `npm run dev` starts the Vite development server.
- `npm run build` type-checks and creates the production build.
- `npm run lint` runs Oxlint.
