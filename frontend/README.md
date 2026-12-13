This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

Deploy the frontend and FastAPI backend as separate Vercel projects from this
repository:

1. Create a Vercel project with the root directory set to `frontend`. Vercel
   detects and builds the Next.js app automatically.
2. Create another project from the same repository with the root directory set
   to `backend`. Vercel detects `main.py` as the FastAPI app and installs
   dependencies from `backend/requirements.txt`.
3. In the frontend project's environment variables, set
   `NEXT_PUBLIC_API_URL` to the backend deployment's origin, for example
   `https://your-backend.vercel.app` (no trailing slash), then redeploy the
   frontend.

The two `services` entries and service-target rewrite in a root `vercel.json`
aren't a supported way to deploy both projects. Configure each project's root
directory in Vercel instead.
