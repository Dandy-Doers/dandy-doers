//adds the logged in user's ID to a storage key
export function getUserKey(key, token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { userId } = JSON.parse(atob(payload));
    return userId ? `${key}:${userId}` : key;
  } catch {
    return key;
  }
}
