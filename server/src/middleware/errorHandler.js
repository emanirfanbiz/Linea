export function notFound(_req, res) {
  res.status(404).json({ error: 'Not found' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  // Log only the error type and message, never request data.
  console.error(`[error] ${err?.name || 'Error'}: ${err?.message || 'unknown'}`);

  // Body-parser problems (bad JSON, too large) are the client's fault.
  const status = err?.status >= 400 && err?.status < 500 ? err.status : 500;
  const message = status === 500 ? 'Something went wrong' : 'Bad request';
  res.status(status).json({ error: message });
}