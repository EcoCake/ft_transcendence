//auth settings that come from backend/.env, read and checked once here so the rest of the code
//can just import them. throwing at import means the backend refuses to boot with bad config
//instead of starting up and failing on the first login

//without this jwtService would sign with an undefined secret and the 2fa temp secret
//would literally be "undefined-2fa", which anyone could guess
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is missing, set it in backend/.env');
}

//how long a login lasts, in SECONDS. one number for both the jwt expiresIn and the cookie maxAge
//so the cookie and the token inside it can never expire at different times
export const SESSION_TTL_SECONDS = Number(process.env.JWT_EXPIRES_IN ?? 86400); //default 1 day

if (!Number.isInteger(SESSION_TTL_SECONDS) || SESSION_TTL_SECONDS <= 0) {
  throw new Error(
    'JWT_EXPIRES_IN must be a whole number of seconds, eg 86400 for 1 day',
  );
}
