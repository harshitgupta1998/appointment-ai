Frontend (Next.js)

This is a minimal Next.js scaffold. It expects the backend API to be reachable at the same origin under /api (you can proxy requests to the Go backend in development).

To run locally:

1. cd frontend
2. npm install
3. npm run dev

You may run the Go backend on port 3333 and setup a proxy in `next.config.js` or run both and configure CORS.
