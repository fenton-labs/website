import * as THREE from 'three';

export default {
  renderer: {
          // renderer: 'WebGPURenderer',
          cameraType: 'perspective',
          cameraPosition: new THREE.Vector3(0,1000,0),
          // cameraLight: 50,
          bgColor: null, 
          orbitControls: false,
  },
  post: {
        bloom: {
            strength: .075,
            radius: .05,
            threshold: 0.0005
        },
        rgbDelay: {
            intensity: 1.25,
        }
  },
  count: 1900,
  seed: 28,
  indigo: '#796bd3',
  cyan: '#ace9e4',
};
