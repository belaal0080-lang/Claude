import React from 'react';
import {Composition} from 'remotion';
import {GigaAd} from './GigaAd';
import tl from './timeline.json';

export const RemotionRoot: React.FC = () => (
  <Composition id="GigaAd" component={GigaAd} durationInFrames={Math.round(tl.total * tl.fps)} fps={tl.fps}
    width={1080} height={1920} defaultProps={{withMusic: true}} />
);
