import {
  BufferAttribute,
  Color,
  LineBasicMaterial,
  LineSegments,
  TorusKnotGeometry,
  WireframeGeometry,
} from 'three';
import { mapRange } from '../../../shared/3x-utils/lib/functions.js';
import { PyramidClass } from './class-pyramid.js'
import { createNoise2D } from 'simplex-noise';
import settings from './_settings_.js';

const noise2D = createNoise2D();

export class StepPyramid {
    constructor(env) {
        // Merge external parameters with defaults, external takes precedence
        // effectController.parameters = {
        //     ...effectController.parameters,
        //     ...(externalEffectController.parameters || {})
        // };
        
        // Store reference to effectController for external access (needed for MIDI)
        this.effectController = settings;
        
        this.env = env;
        // this.env = new RendererUtil(effectController);
        // this.env.camera.lookAt(0,effectController.height/2,0)
        // Initialize your scene objects here
        this.setupScene();
    }
    
    setupScene() {
        this.pyramids = []

        for (let i = 0; i < this.effectController.pyramidCount; i++) {
            let pyramid = new PyramidClass( this.effectController )
            // pyramid.object.position.x = this.effectController.pyramidPositions[i]
            pyramid.object.scale.set(this.effectController.pyramidScale,this.effectController.pyramidScale,this.effectController.pyramidScale)

            this.pyramids.push(pyramid)
            this.env.addScene(pyramid.object)
        }

        // renderer.addScene(mainOsc.getObject())

        let context, audioUtil // for AudioUtil
        let time = 0;
    }

    animate(effectController) {
        this.effectController.audioUtil = effectController.audioUtil;
        this.effectController.time = effectController.time;
        this.effectController.framecount = effectController.time / 16.67; // ~frames at 60fps
        this.effectController.parameters = {
            ...this.effectController.parameters,
            ...(effectController.parameters || {})
        };
        // this.   effectController.framecount = this.env.postprocessing.composer.renderer.info.render.frame / 100;
        // this.env.camera.lookAt(0,effectController.height/2,0)

        // ========== AUDIO DATA ACCESS ==========
        // Option 1: Web Audio API (built-in browser audio analysis)
        // Feed the pyramid from audioUtil band data (0-255), normalized to 0-1.
        if (this.effectController.audioUtil?._bandData) {
            this.effectController.audioBins = this.effectController.audioUtil._bandData.map(band => band / 255);
        }

        // Before the mic is granted (or if denied), fall back to silence.
        if (!Array.isArray(this.effectController.audioBins)) {
            this.effectController.audioBins = new Array(this.effectController.steps).fill(0);
        }
        
        // Option 2: Python Audio Analyzer (enhanced processing via WebSocket)
        // Get reference to Python audio client (shared from main.js)
        // this.pythonAudio = this.pythonAudio || (externalEffectController && externalEffectController.pythonAudioClient);
        // // 
        // if (this.pythonAudio && this.pythonAudio.isAvailable()) {
        //     // Define your audio analysis request
        //     const analyses = [
        //         {
        //             analysis: 'spectrum',          // Type: 'spectrum', 'onset', 'beat', etc.
        //             source: 'rangeBands',          // 'rangeBands', 'mel', 'bark'
        //             minHz: 20,                     // Frequency range start
        //             maxHz: 2000,                   // Frequency range end
        //             bandCount: effectController.steps - 1,                 // Number of frequency bands
        //             temporalSmoothing: 0.6,        // Smoothing (0.0 = none, 1.0 = heavy)
        //             normalization: 'adaptive',     // 'adaptive', 'fixed', 'none'
        //             sensitivity: 0.9             // Gain multiplier
        //         }
        //     ];
            
        //     // Request analysis from Python server
        //     this.pythonAudio.requestAnalyses(analyses);
            
        //     // Get results (array of normalized values 0.0-1.0)
        //     const spectrumData = this.pythonAudio.getLatestResult(0, analyses);
        //     // Use the spectrum data
        //     if (spectrumData && spectrumData.length > 0) {
        //         this.effectController.audioBins = spectrumData
        //     }
        // }
        
        // effectController.audioEnergy = audioUtil.getAudioEnergy()
        // effectController.sinData = getSinData(effectController)
        // console.log(audioEnergy)
        // let allAudioData = audioUtil._frequencyData
        // allAudioData = allAudioData/100
        // effectController.pNoise = noise2D(1,effectController.framecount/20)

        for (let i = 0; i < this.effectController.pyramidCount; i++) {
            this.pyramids[i].animate(this.effectController)
        }

        // renderer.triggerGlitch(audioEnergy)
        let noiseValue = noise2D(1,this.effectController.framecount/15)
        let noiseThreshold = 0.6
        
        let afterImage = (noiseValue - noiseThreshold*.25)
        // this.env.postprocessing.AfterimageUpdate(afterImage)
        
        let rgbShift = (noiseValue - noiseThreshold*.25)*.008;
        // rgbShift = functions.clampRange(rgbShift, noiseThreshold,1)
        // rgbShift = functions.map2(rgbShift,noiseThreshold,1,0,.05,6,0)
        // this.env.postprocessing.RGBShiftUpdate(rgbShift)
    }
    cleanup() {
        this.object.removeFromParent();
        this.object.geometry.dispose();
        this.object.material.dispose();
    }
    
}

function getSinData(effectController) {
    let outData = [];
    let increment = .1
    let pos = 0

    for (let i = 0; i < effectController.steps; i++) {
        outData[i] = (Math.sin(pos*10+(effectController.framecount/effectController.sinFrequency))+1) * 10
        // outData[i] = (Math.sin(pos*100+(framecount*5.0)))
        pos = pos + increment
    }

    return outData
}
