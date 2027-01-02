import React from 'react';
import {Composition} from 'remotion';
import {Story, FRAMES, FPS} from './Story';
export const RemotionRoot: React.FC = () => (<>
  <Composition id="Story" component={Story} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} />
  <Composition id="StoryClean" component={Story as any} durationInFrames={FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{clean: true}} />
</>);
