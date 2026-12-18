'use strict';

importScripts('synth.js?rev=stillwater-dusk');

// Workers cannot construct AudioContexts. Render directly into transferable PCM arrays.
self.onmessage = ({data:sound}) => {
  const pcm = [];
  const context = {
    createBuffer(count, length, rate) {
      for (let i=0; i<count; i++) pcm.push(new Float32Array(length));
      return {length, sampleRate:rate, duration:length/rate, getChannelData:i => pcm[i]};
    }
  };
  const {sampleRate} = synthesize(context, sound);
  self.postMessage({sampleRate, pcm}, pcm.map(channel => channel.buffer));
};
