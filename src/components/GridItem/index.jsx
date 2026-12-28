import React, { useEffect, useRef, useState, memo } from 'react';
import PropTypes from 'prop-types';
import getSiteHostname from 'utils/getSiteHostname';
import getArticleLink, { HN_ITEM } from 'utils/getArticleLink';
import { markStoryVisited } from 'utils/visitedStories';
import linkPreviewApi from 'services/linkPreviewApi';

import {
  Item,
  Card,
  ExternalLink,
  ImageLink,
  TitleLink,
  Image,
  Content,
  Title,
  Source,
  Footer,
  CommentButton,
  CommentCount,
  CommentIcon,
} from './styles';

// Use a locally bundled copy of the original Miro fallback image so the thumbnail does not depend on remote hosts.
const FALLBACK_THUMBNAIL = `${import.meta.env.BASE_URL}fallback-thumbnail.png`;
const X_THUMBNAIL = `${import.meta.env.BASE_URL}x-thumbnail.png`;

const isXPreviewHostname = hostname =>
  hostname === 'x.com' ||
  hostname === 'twitter.com' ||
  hostname.endsWith('.x.com') ||
  hostname.endsWith('.twitter.com');

const GridItem = memo(({ url, title, id, kids = [], descendants, useEmojiIcon = false, widePreview = false, isVisited = false }) => {
  const site = getSiteHostname(url) || 'news.ycombinator.com';
  const link = getArticleLink({ url, id });
  const commentUrl = `${HN_ITEM}${id}`;
  const commentCount = typeof descendants === 'number' ? descendants : kids.length;
  const isXLink = isXPreviewHostname(site);
  const fallbackImageSrc = isXLink
    ? X_THUMBNAIL
    : FALLBACK_THUMBNAIL;
  const handleMarkVisited = () => markStoryVisited(id);
  const openArticle = () => {
    handleMarkVisited();
    window.open(link, '_blank', 'noopener,noreferrer');
  };
  const itemRef = useRef(null);
  const [shouldLoadPreview, setShouldLoadPreview] = useState(
    () => typeof IntersectionObserver === 'undefined',
  );
  const [imageSrc, setImageSrc] = useState(fallbackImageSrc);
  const [loadedImage, setLoadedImage] = useState(null);
  const imageFit = loadedImage?.src === imageSrc ? loadedImage.fit : 'contain';

  const fitWidePreview = ({ currentTarget: { naturalWidth, naturalHeight } }) => {
    const ratio = naturalWidth / naturalHeight;
    let fit = 'contain';
    if (naturalWidth <= 256 && naturalHeight <= 256) {
      fit = 'compact';
    } else if (naturalWidth >= 320 && ratio >= 1.6 && ratio <= 2) {
      fit = 'cover';
    }
    setLoadedImage({ src: imageSrc, fit });
  };

  useEffect(() => {
    if (isXLink || shouldLoadPreview || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const element = itemRef.current;
    if (!element) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setShouldLoadPreview(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px' },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [isXLink, shouldLoadPreview]);

  useEffect(() => {
    let isMounted = true;
    setImageSrc(fallbackImageSrc);

    if (isXLink || !shouldLoadPreview) {
      return () => {
        isMounted = false;
      };
    }

    const getPreview = widePreview ? linkPreviewApi.getSocialPreviewImage : linkPreviewApi.getPreviewImage;
    getPreview(link).then(previewImageUrl => {
      if (isMounted && previewImageUrl) {
        setImageSrc(previewImageUrl);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [fallbackImageSrc, isXLink, link, shouldLoadPreview, widePreview]);

  return (
    <Item ref={itemRef}>
      <ExternalLink
        role="link"
        tabIndex={0}
        aria-label={`Open ${title}`}
        onClick={openArticle}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openArticle();
          }
        }}
      >
        <Card>
          <ImageLink 
            $wide={widePreview}
            href={link} 
            tabIndex={-1} 
            onClick={e => {
              e.stopPropagation();
              handleMarkVisited();
            }} 
            target="_blank" 
            rel="noopener noreferrer"
          >
            <Image
              $wide={widePreview}
              $fit={imageSrc === fallbackImageSrc ? 'cover' : imageFit}
              $muted={imageSrc === FALLBACK_THUMBNAIL}
              $visited={isVisited}
              src={imageSrc}
              alt={`${site} thumbnail`}
              loading="lazy"
              onLoad={widePreview && imageSrc !== fallbackImageSrc ? fitWidePreview : undefined}
              onError={() => {
                if (imageSrc !== fallbackImageSrc) {
                  setImageSrc(fallbackImageSrc);
                }
              }}
            />
          </ImageLink>
          <Content>
            <Title $visited={isVisited}>
              <TitleLink 
                href={link} 
                tabIndex={-1} 
                onClick={e => {
                  e.stopPropagation();
                  handleMarkVisited();
                }} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                {title}
              </TitleLink>
            </Title>
            <Footer>
              <Source>{`// ${site}`}</Source>
              <CommentButton
                as="a"
                href={commentUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open Hacker News comments"
                aria-label="Open Hacker News comments"
                onClick={event => {
                  event.stopPropagation();
                }}
              >
                {useEmojiIcon ? (
                  <span aria-hidden="true">{'\u{1F4AC}'}</span>
                ) : (
                  <CommentIcon viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M6 7.5h12M6 12h9m-9 4.5h6M5.5 4.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4 3v-3h-2a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </CommentIcon>
                )}
                <CommentCount>{commentCount}</CommentCount>
              </CommentButton>
            </Footer>
          </Content>
        </Card>
      </ExternalLink>
    </Item>
  );
});

GridItem.displayName = 'GridItem';

GridItem.propTypes = {
  url: PropTypes.string,
  title: PropTypes.string.isRequired,
  id: PropTypes.number.isRequired,
  kids: PropTypes.array,
  descendants: PropTypes.number,
  useEmojiIcon: PropTypes.bool,
  widePreview: PropTypes.bool,
  isVisited: PropTypes.bool,
};

export default GridItem;
