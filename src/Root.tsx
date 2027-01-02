import React from 'react';
import {Composition} from 'remotion';
import {RunStory, RS_FRAMES, RS_FPS} from './sea/RunStory';
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Run" component={RunStory} durationInFrames={RS_FRAMES} fps={RS_FPS} width={1080} height={1920} />
    <Composition id="RunClean" component={RunStory as any} durationInFrames={RS_FRAMES} fps={RS_FPS} width={1080} height={1920} defaultProps={{clean: true}} />
  </>
);
