import type { Post, PostAuthor, PostType } from '../types/post';

const FILLER_AUTHORS: PostAuthor[] = [
  { id: 'gen_nova', name: 'Nova', username: 'novawave', isOnline: true },
  { id: 'gen_kai', name: 'Kai', username: 'kaidoodles', isOnline: false },
  { id: 'gen_rue', name: 'Rue', username: 'ruebloom', isOnline: true },
  { id: 'gen_mochi', name: 'Mochi', username: 'mochimood', isOnline: false },
];

const FILLER_TEXTS = [
  'currently obsessed with this playlist, on loop since 2am',
  'reorganized my whole room and now i feel like a new person',
  'does anyone else talk to their plants or is that just me',
  'thinking about getting bangs again. bad idea?',
  'the sky looked unreal on my walk home today',
  'finally finished that book i started in january',
  'coffee shop hopping all weekend, no regrets',
];

const FILLER_TAGS = ['#mood', '#aesthetic', '#latenight', '#vibes', '#throwback', '#cozy', '#dreamy', '#ootd'];

const FILLER_QUOTES: { quote: string; attribution: string }[] = [
  { quote: 'Not all those who wander are lost.', attribution: 'J.R.R. Tolkien' },
  { quote: 'In the middle of difficulty lies opportunity.', attribution: 'Albert Einstein' },
  { quote: 'The best way out is always through.', attribution: 'Robert Frost' },
  { quote: 'You are your best thing.', attribution: 'Toni Morrison' },
];

const FILLER_LINKS: { url: string; caption: string }[] = [
  { url: 'https://en.wikipedia.org/wiki/Special:Random', caption: 'fell down a wiki hole again' },
  { url: 'https://www.are.na', caption: 'this moodboard site is so good' },
  { url: 'https://www.gutenberg.org', caption: 'free books, no notes' },
];

//counter appended to the id so two filler posts generated in the same
//millisecond (easy to hit in a fast scroll loop) never collide
let genCounter = 0;

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

//shuffle then slice instead of picking one at a time so tags cant repeat
const pickTags = (): string[] => {
  const shuffled = [...FILLER_TAGS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.floor(Math.random() * 3) + 1);
};

export const generateFillerPost = (): Post => {
  genCounter += 1;
  const id = `gen_${Date.now()}_${genCounter}`;
  const type: PostType = pick(['text', 'photo', 'link', 'quote']);

  const base = {
    id,
    author: pick(FILLER_AUTHORS),
    tags: pickTags(),
    createdAt: 'A while ago',
    likesCount: Math.floor(Math.random() * 40),
    isLiked: false,
    reblogsCount: Math.floor(Math.random() * 10),
    comments: [],
    type,
  };

  switch (type) {
    case 'photo':
      return {
        ...base,
        content: pick(FILLER_TEXTS),
        imageUrl: `https://picsum.photos/seed/${id}/600/400`,
      };
    case 'quote': {
      const { quote, attribution } = pick(FILLER_QUOTES);
      return { ...base, content: quote, quoteAttribution: attribution };
    }
    case 'link': {
      const { url, caption } = pick(FILLER_LINKS);
      return { ...base, content: caption, linkUrl: url };
    }
    default:
      return { ...base, content: pick(FILLER_TEXTS) };
  }
};

export const generateFillerPosts = (count: number): Post[] =>
  Array.from({ length: count }, generateFillerPost);
