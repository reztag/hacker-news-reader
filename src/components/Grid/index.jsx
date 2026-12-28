import React from 'react';
import PropTypes from 'prop-types';
import GridItem from 'components/GridItem';

import { GridWrapper } from './styles';

const Grid = ({ stories, widePreviews = false, visitedIds }) => (
  <GridWrapper $wide={widePreviews}>
    {stories.map(story => (
      <GridItem
        key={story.id}
        {...story}
        widePreview={widePreviews}
        isVisited={visitedIds?.has(story.id) ?? false}
      />
    ))}
  </GridWrapper>
);

Grid.propTypes = {
  widePreviews: PropTypes.bool,
  visitedIds: PropTypes.instanceOf(Set),
  stories: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
    }),
  ).isRequired,
};

export default Grid;
