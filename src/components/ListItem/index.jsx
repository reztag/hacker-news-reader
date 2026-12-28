import React, { memo } from 'react';
import PropTypes from 'prop-types';
import getSiteHostname from 'utils/getSiteHostname';
import getArticleLink, { HN_USER, HN_ITEM } from 'utils/getArticleLink';
import formatElapsedTime from 'utils/formatElapsedTime';
import { markStoryVisited } from 'utils/visitedStories';

import { Item, Title, Host, ExternalLink, Description, CommentLink } from './styles';

const ListItem = memo(({ by, kids = [], descendants, score, url, title, id, type, time, isVisited = false }) => {
  const site = getSiteHostname(url) || 'news.ycombinator.com';
  const link = getArticleLink({ url, id });
  const commentUrl = `${HN_ITEM}${id}`;
  const commentCount = typeof descendants === 'number' ? descendants : kids.length;

  return (
    <Item>
      <ExternalLink
        href={link}
        rel="nofollow noreferrer noopener"
        target="_blank"
        onClick={() => markStoryVisited(id)}
      >
        <Title $visited={isVisited}>
          {title} <Host>({site})</Host>
        </Title>
      </ExternalLink>
      <Description>
        {score} points by{' '}
        <CommentLink href={`${HN_USER}${by}`} rel="nofollow noreferrer noopener" target="_blank">
          {by}
        </CommentLink>{' '}
        <time dateTime={new Date(time * 1000).toISOString()}>{formatElapsedTime(time * 1000)} ago</time>{' | '}
        <CommentLink href={commentUrl} rel="nofollow noreferrer noopener" target="_blank">
          {commentCount} {commentCount === 1 ? 'Comment' : 'Comments'}
        </CommentLink>
      </Description>
    </Item>
  );
});

ListItem.displayName = 'ListItem';

ListItem.propTypes = {
  by: PropTypes.string.isRequired,
  kids: PropTypes.array,
  descendants: PropTypes.number,
  score: PropTypes.number.isRequired,
  url: PropTypes.string,
  title: PropTypes.string.isRequired,
  id: PropTypes.number.isRequired,
  type: PropTypes.string.isRequired,
  time: PropTypes.number.isRequired,
  isVisited: PropTypes.bool,
};

export default ListItem;
