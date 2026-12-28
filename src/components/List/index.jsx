import React from 'react';
import PropTypes from 'prop-types';
import ListItem from 'components/ListItem/index.jsx';

import { ListWrapper } from './styles';

const List = ({ stories, visitedIds }) => (
  <ListWrapper>
    {stories.map(story => (
      <ListItem key={story.id} {...story} isVisited={visitedIds?.has(story.id) ?? false} />
    ))}
  </ListWrapper>
);

List.propTypes = {
  stories: PropTypes.array.isRequired,
  visitedIds: PropTypes.instanceOf(Set),
};

export default List;
