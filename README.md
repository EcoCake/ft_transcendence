*This project has been created as part of the 42 curriculum by amezoe, sionow.*

# tumblr_name_placeholder

## Description

**tumblr_name_placeholder** is a Tumblr-inspired social blogging platform built as our ft_transcendence project. The goal is a complete, secure, real-time web application: users publish short posts of different kinds, follow each other, react to posts, and chat privately, and everything they see updates live without reloading the page.

### Key features

- **Accounts and security**: sign up with email and password or with GitHub (OAuth 2.0), optional two-factor authentication (TOTP with a QR code), JWT stored in an HttpOnly cookie, rate limiting on sensitive routes.
- **Posts**: four post types (text, photo, link, quote) with up to 5 hashtags.
- **Social interactions**: likes, reblogs, comments, follows, followers/following lists and public profile pages with avatar, banner and bio.
- **Real time**: new posts, likes, reblogs, comments, follows, profile changes and online status are pushed to every open tab over WebSockets.
- **Private chat**: direct messages with message requests from people you don't follow back, read receipts and an unread counter.
- **Notifications**: live notification bell and a notifications page for likes, reblogs, comments and follows, and for moderation actions (post or comment removed, profile edited, role changed).
- **Moderation**: user / moderator / admin roles, an admin page to edit, promote or delete accounts, and user blocking.
- **Search**: search posts by tags and search for users.
- **Languages**: English, German and Russian.

## Instructions

### Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Docker Engine | 24+ | with the **Docker Compose v2** plugin (`docker compose`) |
| GNU Make | any | optional, wraps the compose commands |
| A modern browser | latest Chrome, Firefox or Safari | all three tested |
| GitHub OAuth App | – | optional, only needed for "Log in with GitHub" |

Ports **80** and **443** must be free on the host. Everything else (Node.js 20, PostgreSQL 15, Caddy 2) runs inside containers, so nothing else needs to be installed.

### 1. Configure the environment

Two `.env` files are needed. Neither is committed: copy the examples and fill them in.

**Root `.env`** (database credentials, read by `docker-compose.yml`):

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `DB_USER` | PostgreSQL user |
| `DB_PASSWORD` | PostgreSQL password |
| `DB_NAME` | database name |

**`backend/.env`** (backend secrets):

```bash
cp backend/.env.example backend/.env
```

| Variable | Description |
|---|---|
| `JWT_SECRET` | long random string used to sign login tokens |
| `JWT_EXPIRES_IN` | how long a login lasts, in seconds |
| `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | the admin account created on first start |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | from your GitHub OAuth App |
| `GITHUB_CALLBACK_URL` | `https://localhost/api/auth/github/callback` |

To get GitHub credentials, create an OAuth App under *GitHub → Settings → Developer settings → OAuth Apps*. Set the homepage to `https://localhost` and the callback URL to the one above.

### 2. Run

```bash
docker compose up --build   # first run, or after changing dependencies
make                        # later runs
```

Then open **https://localhost**. Caddy uses a self-signed certificate for local HTTPS, so the browser shows a warning the first time: accept it to continue. You can log in with the admin account from `backend/.env`, or register a new account.

### 3. Stop and clean up

| Command | Effect |
|---|---|
| `make clean` | stops and removes the containers (data is kept) |
| `make fclean` | also deletes the volumes (database, uploads) **and runs `docker system prune -af --volumes`, which removes all unused Docker images and volumes on the machine, not only this project's** |
| `make re` | `fclean` then `up` |
| `make test-api` | runs the API smoke-test script (containers must be running) |

## Team Information

| Member | Role(s) | Responsibilities |
|---|---|---|
| amezoe | Product Owner, Frontend Lead, Developer | Defines what the product should look like and which features matter most for users. Owns the frontend architecture (React app, components, design system, state hooks) and the real-time client, and checks that features work end to end from the user's side. |
| sionow | Project Manager, Tech Lead, Backend Lead, Developer | Organizes the work and keeps track of progress and priorities. Makes the main technical decisions (stack, API and database design, security), owns the backend architecture (NestJS modules, database, authentication) and reviews pull requests before merging. |

## Project Management

- **Task distribution**: amezoe mainly worked on the frontend and the real-time (WebSocket) layer, and sionow mainly on the backend. Both of us regularly worked on each other's side when a feature needed it.
- **Meetings**: occasional meetings to discuss progress, the direction of the project and open questions, and to catch up on each other's work.
- **Tools**: GitHub for the code, with feature branches merged through pull requests.
- **Communication**: Discord.

## Technical Stack

### Frontend

- **React 19** with **TypeScript**: component-based UI.
- **Vite**: dev server and build tool.
- **React Router 7**: client-side routing.
- **Tailwind CSS**: styling, plus our own reusable UI components.
- **Framer Motion**: animations.
- **socket.io-client**: real-time events.
- **i18next / react-i18next**: translations (en, de, ru).

### Backend

- **NestJS 11** with **TypeScript**: modular REST API and WebSocket gateway.
- **TypeORM**: ORM, with entities defined in TypeScript.
- **Socket.IO**: real-time events and chat.
- **@nestjs/jwt**, **bcryptjs**, **cookie-parser**: authentication with hashed passwords and a JWT in an HttpOnly cookie.
- **otplib** and **qrcode**: TOTP two-factor authentication.
- **class-validator** / **class-transformer**: validating every request body and query.
- **@nestjs/throttler**: rate limiting.
- **Multer**: file uploads (photo posts, avatars, banners; images only, max 5 MB).

### Database

- **PostgreSQL 15**: a relational database fits our data, which is made of relations (users follow users, like posts, write comments, send messages). Foreign keys with `ON DELETE CASCADE` keep the data consistent when a post or account is deleted. It is also the most common database used with NestJS and TypeORM.

### Infrastructure

- **Docker Compose**: one command starts the four services (postgres, backend, frontend, caddy).
- **Caddy 2**: reverse proxy and automatic local HTTPS. It is the only public entry point: `/api/*` goes to the backend, everything else to the frontend. The backend and frontend expose no ports of their own, so all traffic, WebSockets included, is HTTPS/WSS.

### Why this stack

React + NestJS + PostgreSQL is one of the most widely used modern web stacks, which means good documentation and a large community. Using **TypeScript on both sides** lets us share the same language and types between frontend and backend. NestJS's module system keeps each feature (posts, chat, follows…) in its own folder. TypeORM turns the database tables into TypeScript classes, and Socket.IO plugs directly into NestJS for real-time features.

## Database Schema

```mermaid
erDiagram
    USER ||--o{ POST : writes
    USER ||--o{ COMMENT : writes
    USER ||--o{ LIKE : gives
    USER ||--o{ REBLOG : makes
    USER ||--o{ FOLLOW : "follows (follower)"
    USER ||--o{ FOLLOW : "is followed (followed)"
    USER ||--o{ BLOCK : "blocks (blocker)"
    USER ||--o{ BLOCK : "is blocked (blocked)"
    USER ||--o{ CONVERSATION : "starts / receives"
    USER ||--o{ MESSAGE : sends
    USER ||--o{ NOTIFICATION : "receives / triggers"
    POST ||--o{ COMMENT : has
    POST ||--o{ LIKE : has
    POST ||--o{ REBLOG : has
    POST |o--o{ NOTIFICATION : about
    CONVERSATION ||--o{ MESSAGE : contains
```

All primary keys are UUIDs. Every foreign key uses `ON DELETE CASCADE`, so deleting a user or a post removes everything attached to it.

| Table | Key fields | Notes |
|---|---|---|
| **user** | `id` uuid, `username` unique, `email` unique, `password` (bcrypt hash, null for GitHub accounts), `githubId` unique nullable, `role` enum (user / mod / admin), `displayName`, `bio` text, `avatarUrl`, `bannerUrl`, `isOnline` bool, `twoFactorEnabled` bool, `twoFactorSecret`, `createdAt` | |
| **post** | `id`, `author` → user, `content` varchar(500), `tags` (comma-separated, max 5), `type` enum (text / photo / link / quote), `imageUrl`, `linkUrl`, `quoteAttribution`, `createdAt` | |
| **comment** | `id`, `author` → user, `post` → post, `content` varchar(200), `createdAt` | |
| **like** | `id`, `user` → user, `post` → post, `createdAt` | unique (user, post) |
| **reblog** | `id`, `user` → user, `post` → post, `createdAt` | unique (user, post) |
| **follow** | `id`, `follower` → user, `followed` → user, `createdAt` | unique (follower, followed) |
| **block** | `id`, `blocker` → user, `blocked` → user, `createdAt` | unique (blocker, blocked) |
| **conversation** | `id`, `pairKey` unique, `initiator` → user, `recipient` → user, `status` enum (request / accepted / declined), `lastMessageAt` timestamptz, `createdAt` | one conversation per pair of users |
| **message** | `id`, `conversation` → conversation, `sender` → user, `content` varchar, `createdAt` timestamptz, `readAt` timestamptz nullable | index (conversation, createdAt) |
| **notification** | `id`, `recipient` → user, `actor` → user, `type` enum (like / reblog / follow / comment /post_removed / comment_removed / profile_edited / role_changed), `post` → post nullable, `isRead` bool, `createdAt` | index (recipient, createdAt) |

## Features List

| Feature | Description | Member(s) |
|---|---|---|
| Registration and login | email + password, bcrypt hashing, JWT in an HttpOnly cookie | sionow (backend), amezoe (frontend) |
| GitHub login | OAuth 2.0, creates the account on first login | sionow |
| Two-factor authentication | TOTP setup with a QR code, asked at login once enabled | sionow |
| Profiles | public profile page, display name, bio, avatar and banner upload | sionow (backend), amezoe (frontend) |
| Posts | text, photo, link and quote posts with hashtags | amezoe, sionow |
| Photo uploads | images only, 5 MB max, files deleted again if the post is rejected | sionow (uploads), amezoe (cleanup on rejection) |
| Likes, reblogs, comments | with live counters | sionow (backend), amezoe (frontend) |
| Follows | follow / unfollow, remove someone from your followers, followers and following lists | sionow (backend), amezoe (frontend) |
| Real-time updates | Socket.IO gateway, live feed, counters, profile changes | amezoe (gateway and client), sionow (more live events) |
| Online status | presence tracked per open tab | amezoe |
| Private chat | DMs, message requests, read receipts, unread badge. Declining a request is silent: the sender keeps seeing "pending" and is never told | amezoe |
| Notifications | live bell and notifications page, paginated; likes, reblogs, comments and follows (removed again once action undone); moderation notifications | amezoe, sionow (mod notif) |
| Roles and admin | user / mod / admin roles, edit, promote and delete users. The main admin account (from `backend/.env`) cannot be edited, demoted or deleted by other admins | sionow (roles, guard, admin API, main admin protection), amezoe (admin page, moderation tools) |
| Blocking | blocks chat, likes, comments, reblogs and new follows in both directions, enforced by the backend (403) and not only hidden in the UI | amezoe (blocking, chat), sionow (likes, comments, reblogs, follows) |
| Search | posts by tags (a post must have every searched tag), users by name; tag results sortable by newest, oldest or most liked, loaded 20 at a time with "Load more results" | amezoe (search), sionow (sorting, pagination) |
| Feed pagination | the feed loads 20 posts at a time with a "Load more" button (cursor-based, so new posts arriving live don't cause duplicates); profiles load all of that user's posts and reblogs | sionow |
| Internationalization | English, German, Russian | amezoe (setup), both (translations) |
| Rate limiting | global limit of 100 requests per minute, plus stricter limits on register, login and 2FA (5 per minute), posts and comments (10 per minute) and chat messages (40 per 10 seconds) | sionow |
| Privacy policy / terms pages | legal pages linked from the app, translated into all 3 languages | amezoe |

## Modules

### Claimed modules

| # | Module (subject wording) | Category | Type | Pts | How it is implemented | Member(s) |
|---|---|---|---|---|---|---|
| 1 | Use a framework for the frontend | Web | Major | 2 | React with TypeScript | amezoe (lead), sionow |
| 2 | Use a framework for the backend | Web | Major | 2 | NestJS with TypeScript | sionow (lead), amezoe |
| 3 | Implement real-time features using WebSockets or similar technology | Web | Major | 2 | Socket.IO gateway authenticated by the JWT cookie, with per-user rooms. Live posts, counters, follows, presence, chat and notifications; clients refetch what they missed after a reconnect | amezoe (lead), sionow |
| 4 | Allow users to interact with other users | Web | Major | 2 | chat: private messages; profiles: public profile pages; friends: follow / unfollow, remove someone from your followers, followers and following lists | amezoe (chat), sionow (follows) |
| 5 | Standard user management and authentication | User Management | Major | 2 | profile editing, avatar upload with a default avatar, follows with live online status, profile pages | sionow (backend), amezoe (frontend, presence) |
| 6 | Advanced permissions system | User Management | Major | 2 | user / mod / admin roles checked by a `RolesGuard`; admin page to view, edit and delete users and change roles; views and actions depend on the role and update live when it changes; the main admin account is protected from other admins | sionow (backend), amezoe (admin page, moderation UI) |
| 7 | Use an ORM for the database | Web | Minor | 1 | TypeORM entities and repositories | sionow, amezoe |
| 8 | Support for multiple languages (at least 3 languages) | Accessibility and i18n | Minor | 1 | i18next with English, German and Russian and a language switcher in settings, on the login page and on the policy pages | amezoe (setup), both (translations) |
| 9 | Implement remote authentication with OAuth 2.0 | User Management | Minor | 1 | GitHub OAuth | sionow |
| 10 | Implement a complete 2FA system for the users | User Management | Minor | 1 | TOTP (otplib) with QR code setup, asked at login once enabled | sionow |
| 11 | Custom-made design system with reusable components | Web | Minor | 1 | 14 shared UI components (Button, Input, Modal, Toast, Avatar, Dropdown…), brand color palette in the Tailwind config, typography (Space Grotesk for headings, Hack / JetBrains Mono and Plus Jakarta Sans for text), icon set | amezoe (lead), sionow |
| 12 | Implement advanced search functionality with filters, sorting, and pagination | Web | Minor | 1 | filters: search posts by tags or users by name; sorting: newest, oldest or most liked (done in SQL); pagination: 20 results per page with offset paging and "Load more results" | amezoe (search), sionow (sorting, pagination) |
| 13 | Support for additional browsers | Accessibility and i18n | Minor | 1 | every feature tested on the latest Chrome, Firefox and Safari with the same UI; no browser-specific limitations found (see Known Limitations) | amezoe (Chrome, Safari), sionow (Firefox) |
| 14 | A complete notification system for all creation, update, and deletion actions | Web | Minor | 1 | stored in the database and pushed live over the socket (bell with unread badge, paginated notifications page). Other users' actions on your content notify you: likes, reblogs, comments, follows, and moderation (post or comment removed, profile edited, role changed), removed again once action undone. Your own actions get direct feedback in the UI (toasts, live counters) | amezoe (system, bell, page), sionow (moderation notifications) |
| 15 | Module of choice: privacy and consent controls | Modules of choice | Minor | 1 | message requests: DMs from people you don't follow mutually wait in a separate Requests tab until you accept, decline or reply; platform-wide blocking enforced by the backend in both directions. Details and justification below | amezoe (message requests, blocking, chat), sionow (blocking for likes, comments, reblogs, follows) |

**Total claimed**: 6 Majors × 2 + 9 Minors × 1 = **21 points**. The minimum is 14 and at most 5 bonus points count, so 19 points count.

### Justification of the module choices

We chose modules that a social blogging platform actually needs, so that each one adds something users notice rather than being added only for points.

| # | Module | Why we chose it |
|---|---|---|
| 1 | Frontend framework (React) | A feed, profiles, chat windows and an admin page share a lot of UI. React's components and hooks let us build each piece once and reuse it, and keep the live state (posts, counters, presence) in one place. |
| 2 | Backend framework (NestJS) | Our backend has many features (auth, posts, chat, follows, blocks, admin). NestJS gives each one its own module with a clear structure, and has built-in guards, validation and WebSocket support that we needed anyway. |
| 3 | Real-time features | A social feed and a chat feel broken if you have to reload to see new posts, likes or messages. WebSockets push every change to all open tabs as it happens. |
| 4 | User interaction | Interacting with other people is the point of a social platform: following them, visiting their profile and messaging them. |
| 5 | Standard user management | Every user needs an account they control: a profile with avatar, banner and bio, and secure login. Online status shows who is around to talk to. |
| 6 | Advanced permissions | Public content needs moderation. Moderators can remove posts and comments, and admins manage accounts and roles, while normal users only control their own content. |
| 7 | ORM (TypeORM) | Our data is highly relational (users, posts, likes, follows, messages). TypeORM keeps the tables as TypeScript classes, so the database and the code use the same types, and the cascade rules keep data consistent when something is deleted. |
| 8 | Multiple languages | Our team and our users speak different languages. Offering English, German and Russian makes the platform usable for more people. |
| 9 | OAuth 2.0 (GitHub) | Most of our users already have a GitHub account. Logging in with it is faster than creating a new password, and we never have to store a password for those accounts. |
| 10 | Two-factor authentication | Accounts hold private messages and personal data. A second factor protects them even if a password leaks. |
| 11 | Design system | With many pages built by two people, shared components (buttons, inputs, modals, toasts) keep the look consistent and avoid writing the same UI twice. |
| 12 | Advanced search | Once there are many posts, users need to find content: filtering by tags or users, sorting by newest, oldest or most liked, and loading results page by page so large result sets stay fast. |
| 13 | Additional browsers | Our users don't all use the same browser. Testing every feature on Chrome, Firefox and Safari makes sure nobody gets a broken or different-looking app. |
| 14 | Notification system | On a social platform most things happen while you're not looking: someone likes or comments on your post, follows you, or a moderator removes your content. Notifications tell you what changed and who did it, live and still there after a reload. |
| 15 | Privacy and consent controls | See the next section. |

### Module of choice: privacy and consent controls (Minor)

**What it is.** Two features that decide who can reach you:

- **Message requests.** A DM from someone you don't follow mutually doesn't land in your inbox. It waits in a separate **Requests** tab. You can accept it, reply (which also accepts it) or decline it. Until you accept, the sender doesn't see read receipts, so they can't tell whether you opened it. Declining is silent: the sender keeps seeing "pending", and their new messages never reach you. If you start following each other later, the conversation moves to the inbox by itself.
- **Platform-wide blocking.** Blocking someone stops all interaction in both directions: messages, likes, comments, reblogs and new follows. The backend enforces it in every one of those services (403), so it can't be bypassed by calling the API directly. Open chat windows on both sides lock or unlock live when someone blocks or unblocks.

**Why we chose it.** On a public social platform, anyone can find you through search. Without these controls, any stranger could fill your inbox and keep interacting with your posts. Letting users decide who reaches them is a basic expectation of social apps today, and it makes the platform safer to use.

**Technical challenges.**

- **A silent decline.** Messages in a declined conversation are only sent over the socket to their sender, and declined conversations are filtered out of the recipient's lists in the database query. The recipient never sees them, and the sender gets no signal that they were declined.
- **Hidden read receipts.** `readAt` is only returned once a conversation is accepted, so opening a request reveals nothing.
- **A race between "send" and "accept".** If the recipient replies while also clicking Accept, saving the whole conversation could write an old status back. We update only the changed columns, so the status can't flip back to "request".
- **Moving requests to the inbox.** When two people become mutual followers, their open requests become normal conversations. One query checks all conversations of an inbox at once, not one query per conversation.
- **Enforcement in every service.** One shared check, `isBlockedEitherWay`, runs in the chat, likes, comments, reblogs and follows services. Blocking twice from two tabs is not an error (`orIgnore`), and the block state for a whole inbox is loaded in one query.

**How it adds value.** The User interaction module only requires a basic chat. This module adds consent on top of it: users choose who can message them and who can interact with them at all, and the rules hold on the server, not only in the UI.

**Why it is a Minor module and not a listed one.** The listed "Advanced chat features" module includes blocking inside the chat, but it can't be claimed without a game, and we don't claim it. Our module is about consent across the whole platform, and message requests are not part of any listed module.

## Individual Contributions

### amezoe

- **Main areas**: frontend, the real-time layer and the chat.
- **Frontend**: app setup (React, Tailwind, Framer Motion, i18next), the design system (`components/ui`), layout and navbar, feed, profile, settings, admin and notifications pages, and the main state hooks (`useFeed`, `useChatState`, `useNotifications`, `useProfile`, `useAdminUsers`, `useModeration`).
- **Real time**: the Socket.IO gateway (`realtime.gateway`), online presence, live likes and counters.
- **Backend**: the chat (conversations, message requests, read receipts), notifications, blocking, tag search, the posts service (first version) and the cleanup of uploaded files on rejected posts.
- **Challenges**: concept + creation/management websockets

### sionow

- **Main areas**: backend and security.
- **Authentication**: register / login with bcrypt and JWT cookies, GitHub OAuth, 2FA (TOTP + QR code), admin account seeding.
- **Backend features**: users, follows, likes, reblogs and comments services; the roles and permissions system (`RolesGuard`, admin API, protection of the main admin account); file uploads (photo posts, avatars, banners); blocking for likes, comments, reblogs and follows; removing followers; notifications for moderation actions; feed pagination; search sorting and pagination.
- **Security**: rate limiting, request validation, keeping sensitive fields out of API responses.
- **Frontend**: login page, settings and profile parts, the live events for the admin page, upload checks before sending (type and size), and translated error messages.
- **Challenges**: circular imports (avoided by creating separate service and else keeping one directional) and interaction flow

## Known Limitations

- If an admin deletes an account, an open chat window with that user stays visible until the page is reloaded (sending a message there is refused).
- Changing your own display name or bio is not pushed live to other users (an admin's edits are).
- Blocking someone does not remove existing follows between the two accounts, and their posts still appear in the feed (all interaction with them is refused).
- Local HTTPS uses a self-signed certificate, so the browser shows a warning on the first visit.
- We found no browser-specific issues: the app was tested on the latest Chrome, Firefox and Safari.

## Resources

### Documentation

- [React](https://react.dev/) · [Vite](https://vite.dev/) · [React Router](https://reactrouter.com/) · [Tailwind CSS](https://tailwindcss.com/docs)
- [NestJS](https://docs.nestjs.com/) (especially the Guards, Gateways and Validation chapters)
- [TypeORM](https://typeorm.io/) · [PostgreSQL](https://www.postgresql.org/docs/15/)
- [Socket.IO](https://socket.io/docs/v4/) · [MDN – WebSockets API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
- [i18next](https://www.i18next.com/) · [react-i18next](https://react.i18next.com/)
- [GitHub – Authorizing OAuth Apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- [RFC 6238 – TOTP](https://datatracker.ietf.org/doc/html/rfc6238) · [JWT introduction](https://jwt.io/introduction)
- [Docker Compose](https://docs.docker.com/compose/) · [Caddy](https://caddyserver.com/docs/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) (authentication, password storage, file upload)

### Use of AI

We used AI assistants as a learning and support tool, mainly to:

- **explain concepts** we had not used before (for example NestJS modules and dependency injection, React hooks, WebSockets, JWT and OAuth flows);
- **explain and fix syntax** errors, especially in TypeScript, which was new to us;
- **translation checks** double-check our translation;
- **code review** to point out bad practices and suggest library functions;
- **Documentation** structuring the README.
