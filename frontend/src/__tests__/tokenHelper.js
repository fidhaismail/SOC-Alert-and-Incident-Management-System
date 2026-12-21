function base64Url(value) {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function makeToken(payload, { expired = false } = {}) {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = {
    user_id: 1,
    role: 'Analyst',
    exp: expired ? Math.floor(Date.now() / 1000) - 60 : Math.floor(Date.now() / 1000) + 3600,
    ...payload,
  };
  const encodedBody = base64Url(JSON.stringify(body));
  return `${header}.${encodedBody}.test-signature`;
}
