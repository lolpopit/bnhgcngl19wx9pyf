import React from 'react';
import {Composition, Still} from 'remotion';
import {Main} from './Main';
import {ThumbArt} from './ThumbArt';
import TL from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TL.frames} fps={TL.fps} width={1920} height={1080} />
    <Still id="ThumbArt" component={ThumbArt} width={1920} height={1080} />
  </>
);
