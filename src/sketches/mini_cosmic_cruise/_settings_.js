import * as THREE from 'three';
const PI=3.14;

var effectController = {
    renderer: {
        // renderer: 'WebGPURenderer',
        cameraType: 'perspective',
        cameraPosition: new THREE.Vector3(0,0,10),
        // cameraLight: 50,
        bgColor: three_color_generator(.002,.002,.002),
        // ambientLight: 5
    },
    autoRotate: true,
    autoRotateSpeed: 2,

    post: {
        bloom: {
            strength: .1,
            radius: .1,
            threshold: 0.01
        },
        rgbDelay: {
            intensity: 1.25,
        },
        // afterimage: {
        //     damp: .150
        // },
        // rgbShift: {
        //     amount: .002
        // },
        // cmyShift: {
        //     amount: .005
        // },
        // fxaa: {
        //     resolution: 256
        // },
        // glitch: {
        //     dtSize: 64
        // },
        // crt: {
        //     // curvature: [6,9],
        //     curvature: [6,6],
        //     // curvature: [4.5,4.5],
        //     // screenResolution: [150, 150],
        //     // screenResolution: [100, 100],
        //     screenResolution: [80, 80],
        //     // screenResolution: [1500, 1500],
        //     scanLineOpacity: [1.5, 1.5],

        // },
        // dot: {
        //     center: new THREE.Vector2(0.5, 0.5),
        //     angle: 1.57,
        //     scale: 1.0
        // }
    },

    audio: {
        bands: 300,
    },

    parameters: {
        valleyWidth: 2.5,
        maxHeight: 5,
        terrainBumpiness: .50,
        crtScreenSize: 1.08,
        gridSize: 50,
        flyingSpeed: .25,
        twinkleAmount: 1.5
    },

    midiParameters: {
        // Map MIDI controller knobs to parameters
        // Format: knobNumber: { name: 'parameterName', range: [min, max], step: 0.01 }
        1: { name: 'valleyWidth', range: [1, 10], step: 0.01 },
        2: { name: 'maxHeight', range: [1, 10], step: 0.1 },
        3: { name: 'terrainBumpiness', range: [0.5, 1.5], step: 0.0005 },
        // 4: { name: 'crtScreenSize', range: [0.8, 1.80], step: 0.01 }
        4: { name: 'flyingSpeed', range: [0.1, 0.5], step: 0.005 }
    },
    
    planeX: 1800,
    planeY: 2800,
    xDetail: 256, // Number of vertices along the x-axis
    yDetail: 256, // Number of vertices along the y-axis
    flyingSpeed: .0025,
    // textureSize: 3000,
    // gridSize: 50,
    textureSize: 2096,
    gridSize: 58, 
    heightScaler: 30,
    color: new THREE.Color(66/255, 245/255, 182/255),
    shipColor: new THREE.Color("rgb(245,73,139)"),
    backgroundColor: new THREE.Color(.1,.1,.1),

    starField: true,
    mapViewer: false,
    showTerrain: true,

    starfieldPosition: new THREE.Vector3(0, 0, -100000),
    starRange: 2000000,
    starSizeScale: 1

}

function three_color_generator(r,g,b){
    let color = new THREE.Color(r/255,g/255,b/255);
    return color
}

export default effectController

