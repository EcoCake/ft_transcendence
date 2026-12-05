# notes to self

A real-time social blogging platform (Tumblr-style) built with **NestJS, PostgreSQL, Socket.IO and React**, fully containerized behind a Caddy HTTPS reverse proxy.

Users publish posts, follow each other, like, reblog and comment, and chat privately. Every change is pushed live to all open tabs without a reload.

https://github.com/user-attachments/assets/54b203ac-dd8d-41a3-97d4-00dfa83cd7ea

![Feed](docs/screenshots/feed.png)

<p>
  <img src="docs/screenshots/admin.png" width="49%" alt="Admin panel">
  <img src="docs/screenshots/chat.png" width="49%" alt="Private chat">
</p>

**Stack:** NestJS · TypeScript · PostgreSQL · TypeORM · Socket.IO · React · Tailwind CSS · Docker Compose · Caddy

## Features

- **Accounts:** email/password, GitHub OAuth 2.0, optional TOTP two-factor authentication
- **Posts:** text, photo, link and quote posts with tags; likes, reblogs, comments
- **Social:** follows, public profiles, live online status, notifications
- **Private chat:** direct messages with read receipts and unread counters
- **Privacy:** message requests from people you don't follow back, and blocking that stops all interaction across the platform
- **Moderation:** user / moderator / admin roles, admin panel to manage accounts and remove content
- **Search:** posts by tags (sortable, paginated) and users by name
- **Languages:** English, German, Russian

## Backend highlights

- **Role-based access control**: a custom `RolesGuard` with a `@Roles()` decorator protects the admin and moderation routes. The main admin account (seeded from environment variables) can't be edited, demoted or deleted by other admins.
- **Session security**: the JWT is stored in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie, so page scripts can't read it (against XSS token theft) and other sites can't send it along (against CSRF). Passwords are salted and hashed with bcrypt.
- **Layered rate limiting**: a global limit of 100 requests/min per IP, plus stricter per-route limits: 5/min on register, login and 2FA, 10/min on posts and comments, 40 per 10 s on chat messages.
- **No spoofable client IPs**: Caddy is the only public entry point. The backend and database expose no ports, and the backend trusts exactly one proxy hop, so a client can't fake `X-Forwarded-For` to get around the rate limits.
- **Safe API responses**: a global `ValidationPipe` with whitelisting on every body and query. `ClassSerializerInterceptor` and `@Exclude()` keep password hashes and 2FA secrets out of every response.
- **Blocking enforced on the server**: one shared check runs in the chat, likes, comments, reblogs and follows services and returns 403, so blocking can't be bypassed by calling the API directly.
- **Cursor-based pagination**: for the feed, chat history and notifications, so posts arriving live don't shift pages or cause duplicates.
- **Consistent relational data**: UUID keys, unique constraints (one like per user per post, one conversation per pair) and `ON DELETE CASCADE` on every foreign key.

## Frontend highlights

- **Optimistic updates**: likes, reblogs, follows and unread badges change instantly and are rolled back if the API refuses. The socket echo of your own action is matched by id, so nothing is counted twice.
- **Reliable real-time client**: after a network drop or a backend restart, the client reconnects and refetches the feed, chat and notifications, so no event is lost.
- **Presence and read receipts**: online status is tracked per open tab, and messages are only marked as read when the chat is actually visible.
- **Design system**: 15 reusable components (Button, Input, Modal, Toast, Dropdown…) on a shared Tailwind palette and typography.
- **State in feature hooks**: `useFeed`, `useChatState`, `useNotifications`, `useProfile` and others keep data fetching and live updates out of the components.
- **Internationalization**: every page, including server error messages, is translated into English, German and Russian.

## Architecture

```mermaid
flowchart LR
    B[Browser] -- HTTPS / WSS --> C[Caddy]
    C -- "/api/*" --> API[NestJS backend]
    C -- everything else --> F[React frontend]
    API --> DB[(PostgreSQL)]
```

### Database

```mermaid
erDiagram
    USER ||--o{ POST : writes
    USER ||--o{ COMMENT : writes
    USER ||--o{ LIKE : gives
    USER ||--o{ REBLOG : makes
    USER ||--o{ FOLLOW : follows
    USER ||--o{ BLOCK : blocks
    USER ||--o{ CONVERSATION : "takes part in"
    USER ||--o{ MESSAGE : sends
    USER ||--o{ NOTIFICATION : receives
    POST ||--o{ COMMENT : has
    POST ||--o{ LIKE : has
    POST ||--o{ REBLOG : has
    CONVERSATION ||--o{ MESSAGE : contains
```

## Quick start

Requires Docker with Compose v2. Caddy listens on ports 80 and 443 of your machine.

```bash
cp .env.example .env                  # database credentials
cp backend/.env.example backend/.env  # JWT secret, admin account, GitHub OAuth
docker compose up --build
```

Open **https://localhost** and accept the self-signed certificate warning. Log in with the admin account from `backend/.env`, or register a new account.

To stop:

```bash
docker compose down      # stop and remove the containers, keep the data
docker compose down -v   # also delete the database and uploaded files
```

## Team

Built by a team of two at 42:

- **[sionow](https://github.com/Naeriz)**: mainly backend and security: authentication (JWT cookies, GitHub OAuth, 2FA), the roles system and admin API, the follows, likes, reblogs and comments services with server-side blocking, rate limiting and validation, file uploads and pagination. Plus parts of the frontend.
- **[amezoe](https://github.com/EcoCake)**: mainly frontend and real time: the React app and design system, the Socket.IO gateway and real-time client, the chat with message requests and read receipts, the notification system, and the admin and moderation interface. Plus parts of the backend.

## Known limitations

- Changing your own display name or bio isn't pushed live to other users.
- Blocking someone doesn't remove existing follows between the two accounts.
- Local HTTPS uses a self-signed certificate.

---

*Built at [42](https://42.fr) as the ft_transcendence project. The README submitted for evaluation, with modules, points and justifications, is kept at the [`42_evaluation` tag](https://github.com/EcoCake/ft_transcendence/tree/42_evaluation).*
