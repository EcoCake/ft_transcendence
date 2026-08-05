import React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../ui/Modal';
import { PostComposer } from './PostComposer';
import type { PostAuthor, PostType, CreatePostHandler } from '../../types/post';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  postType: PostType;
  currentUser: PostAuthor;
  onPostCreate: CreatePostHandler;
}

const DEFAULT_TITLES: Record<PostType, string> = {
  text: 'New text post',
  photo: 'New photo post',
  link: 'New link post',
  quote: 'New quote post',
};

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  onClose,
  postType,
  currentUser,
  onPostCreate,
}) => {
  const { t } = useTranslation();

  const handlePostCreate: CreatePostHandler = (
    content,
    tags,
    imageUrl,
    type,
    extra
  ) => {
    onPostCreate(content, tags, imageUrl, type, extra);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t(`composer.title.${postType}`, DEFAULT_TITLES[postType])}
    >
      <PostComposer
        key={postType}
        currentUser={currentUser}
        onPostCreate={handlePostCreate}
        postType={postType}
        bare
      />
    </Modal>
  );
};
