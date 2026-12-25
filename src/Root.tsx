import React from 'react';
import {Composition} from 'remotion';
import {CaveStory, FRAMES, FPS} from './cave/CaveStory';
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Cave" component={CaveStory} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="CaveClean" component={CaveStory as any} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{clean: true}} />
  </>
);
