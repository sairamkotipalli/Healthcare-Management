export const environment = {
  production: true,
  // Same origin: client/vercel.json forwards /api to the backend, which avoids CORS preflights
  apiUrl: '/api',
  // The hosted backend cannot hold a stream open (requests are cut at 300s), so poll instead
  notificationPollMs: 60000
};
