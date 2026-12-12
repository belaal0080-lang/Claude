import React from 'react';
import {Composition} from 'remotion';
import {GigaAd} from './GigaAd';
import {ReelB} from './ReelB';
import {ReelC} from './ReelC';
import tl from './timeline.json';
import tlB from './timeline_B.json';
import tlC from './timeline_C.json';

const comp = (t: {total: number; fps: number}) => ({durationInFrames: Math.round(t.total * t.fps), fps: t.fps, width: 1080, height: 1920, defaultProps: {withMusic: true}});
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="GigaAd" component={GigaAd} {...comp(tl)} />
    <Composition id="ReelB" component={ReelB} {...comp(tlB)} />
    <Composition id="ReelC" component={ReelC} {...comp(tlC)} />
  </>
);
