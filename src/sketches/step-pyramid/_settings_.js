import * as THREE from 'three';
export default {
    renderer: {
        cameraType: 'perspective', // 'perspective' or 'orthographic' or 'cube'
        cameraPosition: new THREE.Vector3(0, 5, 40),
        bgColor: null,
    
        orbitControls: false,
    },
// Post-processing effects (uncomment to enable)
    post: {
        bloom: {
            strength: .5,
            radius: 0.01,
            threshold: 0.0000001
        },
        afterimage: { damp: 0.0150 },
        rgbShift: { amount: 0.002 },
        // cmyShift: { amount: 0.05 },
        fxaa: { resolution: 256 },
        // glitch: { dtSize: 64 },
    },

    // Audio settings (uncomment to enable audio reactivity)
    audio: {
        bands: 8,
        smoothingTimeConstant: 0.2, // Lower values = less smoothing, more responsive (0.0 to 1.0)
    },
    
    // Animation settings
    // autoRotate: false,
    // autoRotateSpeed: 1.0,
    // animationSpeed: 1.0,
    
    // Custom parameters for your sketch
    parameters: {
        stepCount: 9,
        easingDuration: 0.15,    // Duration for smooth transitions (0.05-0.5s recommended)
        easingFunction: 'power1.out', // GSAP easing function (power1.out, power2.out, expo.out, etc.)
        pyramidRotationSpeed: 0.008,
        stepSpacing: .8,
        rotationDuration: 0.55,   // Duration for rotation cascade (higher = slower slinky)
        rotationEase: 'elastic.out(1, 0.5)', // Spring easing for slinky effect
        rotationWave: {
            bias: 0.5,        // Constant forward push; lower = reverses more often
            sinAmount: 4,   // Sine swell depth
            sinFreq: 0.07,    // Sine cycles per second
            noiseAmount: 2.5, // Random wobble depth (bias - sinAmount - noiseAmount < 0 allows reversals)
            noiseFreq: 0.15,  // Wobble speed
        },
        audioThreshold: 0,          // Threshold for audio reactivity (0.0 to 1.0)
    },
    
    bgColor: three_color_generator(5,5,5),
    // shpColor: three_color_generator(50,150,100),
    shpColor: three_color_generator(100,150,120), // Original subtle color
    // shpColor: three_color_generator(0,255,150), // Bright for testing

    rotationSpeed:0.008,
    rotationAngle: .25,
    sinFrequency: 1.04,
    edgeThickness: .1, // Much thinner edges
    steps: 9,
    height: 15,
    baseSize: 20,
    // baseLocation: -10,
    
    pyramidCount: 1,
    pyramidScale: 1,
    pyramidPositions: [0], //[-150,0,150]

    audioEnergyThreshold:70,
    pNoiseThreshold: .5,
};

function three_color_generator(r,g,b){
    let color = new THREE.Color(r/255,g/255,b/255);
    return color
}
