//wipes the dev database + uploads and fills it with a small mock community for evals / demos:
//users with avatars/banners/bios, quote + cat photo posts, follows, likes, comments, reblogs, dms and the notifications they cause
//run it inside the backend container (thats where DATABASE_URL and node_modules live):
//  docker exec notestoself_backend node scripts/seed.js     (or: make seed)
//tables are emptied, not dropped, so the schema typeorm synced stays as is
const { Client } = require('pg');
const bcrypt = require('bcryptjs');
const { readdir, rm, copyFile, mkdir } = require('fs/promises');
const { join } = require('path');
const { randomUUID } = require('crypto');

const PASSWORD = 'meowmeow123'; //same for every seeded account, login is by email
const UPLOADS_DIR = join(process.cwd(), 'uploads'); //same path + url prefix as multer.config
const UPLOADS_URL_PREFIX = '/api/uploads/';
const IMAGES_DIR = join(__dirname, 'seed-images'); //photo credits in seed-images/CREDITS.md
const READ_AFTER_MINUTES = 180; //notifications older than this start out read, newer ones unread

//every time below is "minutes ago", so the data always looks fresh no matter when the seed runs

const users = [
  { username: 'mochi', displayName: 'Mochi', role: 'admin', avatar: 'avatar-efremov.jpg', banner: 'banner-window.jpg',
    bio: 'Admin here. Ping me about bugs, bans or anything that looks off. Two rescue cats, both named after snacks.' },
  { username: 'biscuit', displayName: 'Biscuit', role: 'mod', avatar: 'avatar-snow.jpg', banner: 'calico.jpg',
    bio: 'Moderator. I read the reports so you do not have to. Travels a lot, photographs every cat on the way.' },
  { username: 'luna', displayName: 'Luna', role: 'user', avatar: 'avatar-november.jpg', banner: 'banner-park.jpg',
    bio: 'Collecting quotes and photos of every cat I meet. Based in Lyon.' },
  { username: 'pickle', displayName: 'Pickle', role: 'user', avatar: 'avatar-sphynx.jpg', banner: 'banner-lizard.jpg',
    bio: 'Software student. Mostly here for the quotes, occasionally the kittens.' },
  { username: 'whiskers', displayName: 'Whiskers', role: 'user', avatar: 'avatar-black-tabby.jpg', banner: 'banner-straw.jpg',
    bio: 'Photography hobbyist. Phone camera, lots of patience, lying on the floor a lot.' },
  { username: 'shadow', displayName: 'Shadow', role: 'user', avatar: 'avatar-senior.jpg', banner: 'banner-snow.jpg',
    bio: 'Night owl, coffee drinker, owner of one very loud senior cat.' },
];

//quote posts: content is the quote, quoteAttribution who said it. photo posts: image is a file in seed-images/
const posts = [
  { key: 'bengal', author: 'luna', ago: 5, type: 'photo', image: 'kitten-bengal.jpg', content: 'New neighbour.', tags: ['#kitten', '#cute'] },
  { key: 'kay', author: 'pickle', ago: 20, type: 'quote', content: 'The best way to predict the future is to invent it.', quoteAttribution: 'Alan Kay', tags: ['#quotes', '#tech'] },
  { key: 'sleeping', author: 'whiskers', ago: 38, type: 'photo', image: 'sleeping-on-back.jpg', content: 'Sunday mood.', tags: ['#sleepy', '#cute'] },
  { key: 'mandela', author: 'shadow', ago: 60, type: 'quote', content: 'It always seems impossible until it is done.', quoteAttribution: 'Nelson Mandela', tags: ['#quotes', '#motivation'] },
  { key: 'tabby', author: 'mochi', ago: 95, type: 'photo', image: 'tabby-blue-eyes.jpg', content: '', tags: ['#tabby', '#cute'] },
  { key: 'dijkstra', author: 'biscuit', ago: 130, type: 'quote', content: 'Simplicity is prerequisite for reliability.', quoteAttribution: 'Edsger W. Dijkstra', tags: ['#quotes', '#tech'] },
  { key: 'oddeyed', author: 'luna', ago: 200, type: 'photo', image: 'odd-eyed.jpg', content: 'One blue, one gold.', tags: ['#cute', '#eyes'] },
  { key: 'franklin', author: 'pickle', ago: 280, type: 'quote', content: 'Well done is better than well said.', quoteAttribution: 'Benjamin Franklin', tags: ['#quotes'] },
  { key: 'sixweeks', author: 'whiskers', ago: 400, type: 'photo', image: 'kitten-six-weeks.jpg', content: 'Six weeks old.', tags: ['#kitten', '#cute'] },
  { key: 'einstein', author: 'shadow', ago: 560, type: 'quote', content: 'In the middle of difficulty lies opportunity.', quoteAttribution: 'Albert Einstein', tags: ['#quotes', '#motivation'] },
  { key: 'calico', author: 'biscuit', ago: 800, type: 'photo', image: 'calico.jpg', content: 'Spotted on holiday.', tags: ['#calico', '#travel'] },
  { key: 'torvalds', author: 'mochi', ago: 1440, type: 'quote', content: 'Talk is cheap. Show me the code.', quoteAttribution: 'Linus Torvalds', tags: ['#quotes', '#tech'] },
];

//[follower, followed, ago]. luna/whiskers, luna/pickle and mochi/biscuit are mutual, so their dms are normal chats.
//shadow and pickle dont follow each other, so shadows dm to pickle lands in pickles requests box
const follows = [
  ['luna', 'whiskers', 1500], ['whiskers', 'luna', 1495],
  ['luna', 'pickle', 1490], ['pickle', 'luna', 1480],
  ['mochi', 'biscuit', 1600], ['biscuit', 'mochi', 1600],
  ['luna', 'mochi', 1470], ['pickle', 'mochi', 1460], ['whiskers', 'mochi', 1455],
  ['biscuit', 'luna', 1450], ['shadow', 'luna', 1300], ['shadow', 'whiskers', 1290],
  ['whiskers', 'biscuit', 1000], ['whiskers', 'shadow', 700],
];

//[user, post key, ago]
const likes = [
  ['whiskers', 'bengal', 3], ['pickle', 'bengal', 2], ['mochi', 'bengal', 1],
  ['luna', 'kay', 15], ['shadow', 'kay', 10], ['mochi', 'kay', 8],
  ['luna', 'sleeping', 30], ['pickle', 'sleeping', 25], ['biscuit', 'sleeping', 20], ['shadow', 'sleeping', 12],
  ['luna', 'mandela', 50], ['whiskers', 'mandela', 45],
  ['luna', 'tabby', 80], ['biscuit', 'tabby', 70], ['whiskers', 'tabby', 60], ['pickle', 'tabby', 40],
  ['pickle', 'dijkstra', 120], ['mochi', 'dijkstra', 100],
  ['whiskers', 'oddeyed', 190], ['pickle', 'oddeyed', 150], ['shadow', 'oddeyed', 120], ['mochi', 'oddeyed', 90],
  ['luna', 'franklin', 270],
  ['luna', 'sixweeks', 390], ['mochi', 'sixweeks', 300], ['biscuit', 'sixweeks', 250], ['shadow', 'sixweeks', 200], ['pickle', 'sixweeks', 100],
  ['pickle', 'einstein', 500],
  ['luna', 'calico', 780], ['whiskers', 'calico', 700], ['mochi', 'calico', 600],
  ['biscuit', 'torvalds', 1400], ['pickle', 'torvalds', 1000], ['luna', 'torvalds', 900],
];

//[user, post key, ago]
const reblogs = [
  ['luna', 'sixweeks', 380], ['pickle', 'sleeping', 22], ['whiskers', 'oddeyed', 180], ['shadow', 'kay', 9],
  ['biscuit', 'torvalds', 1390], ['mochi', 'calico', 590], ['luna', 'tabby', 75],
];

//[user, post key, ago, text] max 200 chars, same as the comment column
const comments = [
  ['whiskers', 'bengal', 3, 'Those ears!'],
  ['luna', 'bengal', 2, 'Right? Spotted it from my balcony this morning.'],
  ['pickle', 'sleeping', 30, 'This is exactly how I spend Sundays too.'],
  ['shadow', 'sleeping', 10, 'Mine sleeps like this on the radiator.'],
  ['luna', 'tabby', 85, 'Those eyes are unreal.'],
  ['mochi', 'tabby', 70, 'Thanks! She is a lot less calm in person.'],
  ['pickle', 'dijkstra', 110, 'Saving this one for my next code review.'],
  ['whiskers', 'oddeyed', 185, 'Heterochromia always looks so cool.'],
  ['pickle', 'oddeyed', 140, 'Is that natural light? The colours are great.'],
  ['luna', 'oddeyed', 130, 'Yes, window light around noon.'],
  ['mochi', 'sixweeks', 300, 'So tiny. How old is it now?'],
  ['whiskers', 'sixweeks', 290, 'About five months, and twice the size.'],
  ['luna', 'calico', 760, 'Where was this?'],
  ['biscuit', 'calico', 740, 'Assisi, Italy. There are cats on every corner there.'],
  ['pickle', 'torvalds', 1000, 'Pinning this above my desk.'],
];

//first sender is the initiator. messages are read a minute after they arrive unless marked unread
const conversations = [
  { between: ['luna', 'whiskers'], messages: [
    ['luna', 370, 'Hey, loved the six weeks photo. What camera do you use?'],
    ['whiskers', 360, 'Thanks! Just my phone. The trick is getting down to their level.'],
    ['luna', 355, 'Makes sense. I keep shooting from above and they all look like potatoes.'],
    ['whiskers', 350, 'Ha, try lying on the floor. Worth the weird looks.'],
    ['luna', 4, 'Tried it this morning, check my latest post.', 'unread'],
  ] },
  { between: ['mochi', 'biscuit'], messages: [
    ['mochi', 600, 'Can you keep an eye on the reports queue tonight? I am out until tomorrow.'],
    ['biscuit', 590, 'Sure, I will check it a couple of times.'],
    ['biscuit', 120, 'Quiet night, nothing in the queue.'],
    ['mochi', 100, 'Perfect, thanks.'],
  ] },
  { between: ['pickle', 'luna'], messages: [
    ['pickle', 260, 'Where do you find all these quotes?'],
    ['luna', 250, 'Mostly old books and a couple of newsletters. I can send you my list.'],
    ['pickle', 245, 'Yes please!'],
    ['luna', 15, 'Here it is: The Marginalian archive and Quote Investigator are my favourites.', 'unread'],
  ] },
  { between: ['shadow', 'pickle'], messages: [
    ['shadow', 50, 'Hi! Saw your Franklin quote. Do you post quotes anywhere else too?', 'unread'],
  ] },
];

const at = (minutesAgo) => new Date(Date.now() - minutesAgo * 60_000);

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing, run this inside the backend container');
  }
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();

  //uploads written in this run, so a failed transaction doesnt leave orphan files behind
  const copied = [];
  let removed = 0;
  const counts = {};

  //copies a seed image into uploads under a multer style name, returns the url the app stores
  const upload = async (image) => {
    const fileName = `${randomUUID()}.jpg`; //same naming as multer so deleteUpload accepts it
    await copyFile(join(IMAGES_DIR, image), join(UPLOADS_DIR, fileName));
    copied.push(fileName);
    return UPLOADS_URL_PREFIX + fileName;
  };

  try {
    await db.query('BEGIN');

    //every table typeorm created, so a new module's table gets wiped too without editing this list
    const { rows } = await db.query(`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`);
    if (rows.length) {
      const names = rows.map((r) => `"${r.tablename}"`).join(', ');
      await db.query(`TRUNCATE ${names} RESTART IDENTITY CASCADE`);
    }

    //old files belong to rows that were just truncated. list them now, delete only after commit
    const oldFiles = await readdir(UPLOADS_DIR).catch(() => []);
    await mkdir(UPLOADS_DIR, { recursive: true });

    const hash = await bcrypt.hash(PASSWORD, 10);
    const userIds = {};
    for (const u of users) {
      const res = await db.query(
        `INSERT INTO "user" (username, email, password, role, "displayName", bio, "avatarUrl", "bannerUrl", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9) RETURNING id`,
        [u.username, `${u.username}@meow.example`, hash, u.role, u.displayName, u.bio,
          await upload(u.avatar), await upload(u.banner), at(2000)],
      );
      userIds[u.username] = res.rows[0].id;
    }

    const postById = {};
    for (const p of posts) {
      const imageUrl = p.image ? await upload(p.image) : null;
      const res = await db.query(
        `INSERT INTO post ("authorId", content, tags, type, "imageUrl", "quoteAttribution", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $7) RETURNING id`,
        [userIds[p.author], p.content, p.tags.join(','), p.type, imageUrl, p.quoteAttribution ?? null, at(p.ago)],
      );
      postById[p.key] = { ...p, id: res.rows[0].id };
    }

    //looks up the post and refuses interactions dated before the post exists, a typo in the data above should fail loudly
    const postFor = (key, ago, what) => {
      const post = postById[key];
      if (!post) throw new Error(`${what}: unknown post "${key}"`);
      if (ago >= post.ago) throw new Error(`${what} on "${key}" at ${ago} min ago is older than the post (${post.ago})`);
      return post;
    };

    //same rules as NotificationsService: nothing for acting on your own stuff,
    //and at most one unread comment notification per actor + post
    const notifications = [];
    const notify = (recipient, actor, type, post, ago) => {
      if (recipient === actor) return;
      const isRead = ago > READ_AFTER_MINUTES;
      if (type === 'comment' && !isRead &&
        notifications.some((n) => n.type === 'comment' && !n.isRead && n.actor === actor && n.post === post)) return;
      notifications.push({ recipient, actor, type, post, ago, isRead });
    };

    for (const [follower, followed, ago] of follows) {
      await db.query(
        `INSERT INTO follow ("followerId", "followedId", "createdAt") VALUES ($1, $2, $3)`,
        [userIds[follower], userIds[followed], at(ago)],
      );
      notify(followed, follower, 'follow', null, ago);
    }

    for (const [user, key, ago] of likes) {
      const post = postFor(key, ago, `like by ${user}`);
      await db.query(
        `INSERT INTO "like" ("userId", "postId", "createdAt") VALUES ($1, $2, $3)`,
        [userIds[user], post.id, at(ago)],
      );
      notify(post.author, user, 'like', key, ago);
    }

    for (const [user, key, ago] of reblogs) {
      const post = postFor(key, ago, `reblog by ${user}`);
      await db.query(
        `INSERT INTO reblog ("userId", "postId", "createdAt") VALUES ($1, $2, $3)`,
        [userIds[user], post.id, at(ago)],
      );
      notify(post.author, user, 'reblog', key, ago);
    }

    for (const [user, key, ago, text] of comments) {
      const post = postFor(key, ago, `comment by ${user}`);
      await db.query(
        `INSERT INTO comment ("authorId", "postId", content, "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $4)`,
        [userIds[user], post.id, text, at(ago)],
      );
      notify(post.author, user, 'comment', key, ago);
    }

    for (const n of notifications) {
      await db.query(
        `INSERT INTO notification ("recipientId", "actorId", type, "postId", "isRead", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [userIds[n.recipient], userIds[n.actor], n.type, n.post ? postById[n.post].id : null, n.isRead, at(n.ago)],
      );
    }

    const followSet = new Set(follows.map(([a, b]) => `${a}>${b}`));
    let messageCount = 0;
    for (const c of conversations) {
      const [a, b] = c.between;
      const initiator = c.messages[0][0];
      const recipient = initiator === a ? b : a;
      //same rule as ChatService: mutual follows chat normally, anyone else starts as a request
      const mutual = followSet.has(`${a}>${b}`) && followSet.has(`${b}>${a}`);
      const first = c.messages[0][1];
      const last = c.messages[c.messages.length - 1][1];
      const res = await db.query(
        `INSERT INTO conversation ("pairKey", "initiatorId", "recipientId", status, "lastMessageAt", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [[userIds[a], userIds[b]].sort().join(':'), userIds[initiator], userIds[recipient],
          mutual ? 'accepted' : 'request', at(last), at(first)],
      );
      for (const [sender, ago, text, unread] of c.messages) {
        await db.query(
          `INSERT INTO message ("conversationId", "senderId", content, "createdAt", "readAt") VALUES ($1, $2, $3, $4, $5)`,
          [res.rows[0].id, userIds[sender], text, at(ago), unread ? null : at(ago - 1)],
        );
        messageCount++;
      }
    }

    await db.query('COMMIT');

    Object.assign(counts, {
      users: users.length, posts: posts.length, follows: follows.length, likes: likes.length,
      reblogs: reblogs.length, comments: comments.length, notifications: notifications.length,
      conversations: conversations.length, messages: messageCount,
    });

    await Promise.all(oldFiles.map((f) => rm(join(UPLOADS_DIR, f), { recursive: true, force: true })));
    removed = oldFiles.length;
  } catch (err) {
    await db.query('ROLLBACK');
    await Promise.all(copied.map((f) => rm(join(UPLOADS_DIR, f), { force: true })));
    throw err;
  } finally {
    await db.end();
  }

  console.log('seeded', Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', '));
  console.log(`removed ${removed} old uploads`);
  console.log(`log in with <username>@meow.example / ${PASSWORD}`);
  for (const u of users) console.log(`  ${u.role.padEnd(5)}  ${u.username}@meow.example`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
