import React from 'react';
import {Composition} from 'remotion';
import {SeaStory, SEA_FRAMES, SEA_FPS} from './sea/SeaStory';
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Sea" component={SeaStory} durationInFrames={SEA_FRAMES} fps={SEA_FPS} width={1080} height={1920} />
    <Composition id="SeaClean" component={SeaStory as any} durationInFrames={SEA_FRAMES} fps={SEA_FPS} width={1080} height={1920} defaultProps={{clean: true}} />
  </>
);
