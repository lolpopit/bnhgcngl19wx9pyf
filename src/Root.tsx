import React from 'react';
import {Composition} from 'remotion';
import {ModelStory, FRAMES, FPS} from './model/ModelStory';
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Model" component={ModelStory} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="ModelClean" component={ModelStory as any} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{clean: true}} />
  </>
);
