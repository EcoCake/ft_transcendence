const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:']);

//link posts render user input straight into an <a href>, so a javascript:
//or data: URI would execute in the clicking user's session
//only allow http(s) links through
export const isSafeUrl = (value: string): boolean => {
  try {
    return SAFE_URL_PROTOCOLS.has(new URL(value.trim()).protocol);
  } catch {
    return false;
  }
};
