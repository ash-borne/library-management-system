// Turns an error reply from the API into a message for the user
export function apiErrorMessage(status, body) {
  if (status === 429) return 'Too many attempts. Please wait a minute and try again.';
  if (Array.isArray(body?.message)) return body.message.join('. ');
  if (typeof body?.message === 'string') return body.message;
  return `Something went wrong (error ${status}). Please try again.`;
}
