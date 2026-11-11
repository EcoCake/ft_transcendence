import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { PostCard } from '../components/feed/PostCard';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import type { useFeed } from '../hooks/useFeed';

type FeedState = ReturnType<typeof useFeed>;
type FetchStatus = 'idle' | 'missing' | 'error';

//one post on its own page (/post/:postId), where notifications for likes/reblogs/comments land.
//no own fetching/socket code: it reads the post out of the shared feed state (MainLayout) like the
//profile page does, so likes, comments and deletes are live here for free. if the post isnt in the
//feed list (paginated feed later, or its brand new) ensurePost fetches that one and adds it
const PostView: React.FC<{ postId: string; feed: FeedState }> = ({ postId, feed }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { allPosts, isLoading, ensurePost } = feed;
  const post = allPosts.find((p) => p.id === postId);

  const [status, setStatus] = useState<FetchStatus>('idle');
  const [attempt, setAttempt] = useState(0); //bumped by "try again"
  //which attempt already asked, so strictmodes double effect and rerenders dont fetch twice
  const askedFor = useRef<number | null>(null);

  //not in the list once the feed is loaded -> ask for just this post. also runs when the post
  //vanishes while were looking at it (someone deleted it live), then the answer is 'missing'
  useEffect(() => {
    if (isLoading || post || askedFor.current === attempt) return;
    askedFor.current = attempt;
    void ensurePost(postId).then((result) => {
      if (result !== 'found') setStatus(result);
    });
  }, [isLoading, post, attempt, ensurePost, postId]);

  //only leave once the backend really deleted it, on failure the feed error toast shows and we stay
  const handleDelete = async (id: string) => {
    if (await feed.deletePost(id)) navigate('/feed', { replace: true });
  };

  //tag search lives on the feed, so a tag click here goes there with that tag filled in
  const handleTagClick = (tag: string) => {
    feed.handleTagClick(tag);
    navigate('/feed');
  };

  let content: React.ReactNode;
  if (post) {
    content = (
      <PostCard
        post={post}
        currentUser={feed.currentUser}
        onDeletePost={(id) => void handleDelete(id)}
        onToggleLike={feed.toggleLike}
        onLoadComments={feed.loadComments}
        onAddComment={feed.addComment}
        onDeleteComment={feed.deleteComment}
        onReblogPost={feed.reblogPost}
        onTagClick={handleTagClick}
        defaultShowComments
      />
    );
  } else if (status === 'missing') {
    content = (
      <Card className="p-8 text-center space-y-1">
        <p className="text-sm font-bold text-brand-text">{t('postPage.missingTitle', 'This post is gone')}</p>
        <p className="text-xs sm:text-sm text-brand-muted break-words">
          {t('postPage.missingBody', 'It was deleted or never existed.')}
        </p>
      </Card>
    );
  } else if (status === 'error') {
    content = (
      <Card className="p-8 text-center space-y-4">
        <p className="text-xs sm:text-sm text-brand-muted break-words">
          {t('postPage.loadError', "Couldn't load this post.")}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 whitespace-nowrap"
          onClick={() => {
            setStatus('idle');
            setAttempt((n) => n + 1);
          }}
        >
          {t('postPage.retry', 'Try again')}
        </Button>
      </Card>
    );
  } else {
    content = (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto w-full space-y-4 py-2">
      <Link
        to="/feed"
        className="inline-block text-xs font-bold text-brand-muted hover:text-brand-text transition-colors"
      >
        ← {t('postPage.back', 'Back to feed')}
      </Link>
      {content}
    </div>
  );
};

export const PostPage: React.FC = () => {
  const { postId = '' } = useParams<{ postId: string }>();
  const feed = useOutletContext<FeedState>();
  //keyed so going from one post to another (notification while on a post page) starts clean
  return <PostView key={postId} postId={postId} feed={feed} />;
};
