# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.12.1 create --template minimal --types ts --no-add-ons --no-install apps/www
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

After `pnpm install` at the workspace root, start a development server:

```sh
pnpm nx serve @quantm.io/www
```

## Building

To create a production version of your app:

```sh
pnpm nx build @quantm.io/www
```

The package declares no npm scripts; the Nx targets in `project.json` are `build`, `serve`, `check`, `lint` and `format`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
