import * as THREE from 'three';
import { createNoise4D } from 'simplex-noise';
import { gsap } from 'gsap';
// let boxColor0 = color_generator(0,255,75)//green
import * as functions from './functions-math'

const noise = createNoise4D();

let clock = new THREE.Clock();


const PI = 3.14159265359;

export class PyramidClass {
    constructor(effectController) {
        this.object = new THREE.Object3D()
        this.cubes = [];
        this.initCubePositions = [];
        this.targetPositions = []; // Store target Y positions for smooth GSAP transitions
        this.gaps = [];
        this.cubeTops = [];
        this.stepRotations = []; // Track current rotation of each step
        
        this.steps          = effectController.parameters.stepCount || 3       
        this.height         = effectController.height      
        this.baseSize       = effectController.baseSize    
        this.baseLocation   = effectController.height/-2 // Start centered around y=0, adjust as needed
        // Derive from total height when the settings don't specify a step height.
        this.stepHeight     = effectController.stepHeight ?? this.height / this.steps

        this.edgeThickness = effectController.edgeThickness

        this.shpColor       = effectController.shpColor
        this.bgColor       = effectController.bgColor
        this.setup()
    }

    setup() {
        for (let i = 0; i < this.steps; i++) {
          let size = mapRange(i, 0, this.steps, this.baseSize, this.stepHeight)
          // this.cubes[i] = box(size,this.stepHeight,size)
          let dimension = new THREE.Vector3(size,this.stepHeight,size)
          let zPosition = this.baseLocation+this.stepHeight*i
          
          this.initCubePositions[i] = zPosition
          this.cubes[i] = [];
          this.stepRotations[i] = { rotation: 0 }; // Initialize rotation tracking object for GSAP
          // this.initCubeTops[i] = this.baseLocation-this.stepHeight*i
          this.boxGenerator(dimension, zPosition)
        }

    }

    boxGenerator(dim,pos) {
        // let box = new THREE.Object3D()
        let geometry = new THREE.BoxGeometry(dim.x, dim.y, dim.z,1)
        
    
        let edges = this.edgeGenerator(geometry)
        edges.position.y = pos;

        let faces = this.faceGenerator(geometry)
        faces.position.y = pos;
        this.object.add(edges)
        this.object.add(faces)
        // debugger;
    }

    edgeGenerator(geometry) {
        let edges = new THREE.Object3D()
        let geometry_edge = new THREE.EdgesGeometry(geometry,90)
        // MeshLineMaterial doesn't work for some reason, use MeshBasicMaterial
        let line_material = new THREE.MeshBasicMaterial({ 
            color: this.shpColor
        })

        let vertices = ToVertices(geometry_edge)

        let init_line = 0
        let line_count = geometry_edge.attributes.position.count-1
        // debugger
        for (let index = init_line; index < (init_line+line_count); index++) {

            let v1 = vertices[index]
            let v2 = vertices[index+1]

            // debugger;
            let c1 = 0
            if(v1.x == v2.x) {
                c1 = 1
            } else {
                c1 = 0
            }

            let c2 = 0
            if(v1.y == v2.y) {
                c2 = 1
            } else {
                c2 = 0
            }

            let c3 = 0
            if(v1.z == v2.z) {
                c3 = 1
            } else {
                c3 = 0
            }

            let check = c1+c2+c3;
            // console.log("line: ", index, "check: ", check)
            if (check == 2) {
                let line_tube_geometry = new THREE.TubeGeometry(
                    new THREE.LineCurve3(v1,v2),
                    // geometry_edge.attributes.position.array,
                    1000,// path segments
                    this.edgeThickness,// THICKNESS
                    8, //Roundness of Tube
                    false //closed
                );



                let line = new THREE.Mesh(line_tube_geometry,line_material)


                
                edges.add(line)
            }
        }
        return edges
    }

    faceGenerator(geometry) {
        let material = new THREE.MeshBasicMaterial({
            color: this.bgColor,
            transparent: true,
            opacity: .2 // Restore opaque faces
        })
        let sides = new THREE.Mesh(geometry,material)
        let scale = .98;
        sides.scale.set(scale,scale,scale)
        return sides
    }
    
    animate(effectController) {
        // colorMode(HSB, 360, 1, 1);;
        // background(bgColor)
        let minFreq = 10;
        let maxFreq = 3500;
        // let stepFreq = this.getLogFrequencyBins(minFreq, maxFreq, this.steps-1, 10);
        // debugger
        let height = 0;
        let index = 0;
        
        let audioEnergies = Array.isArray(effectController.audioBins) 
            ? effectController.audioBins.map(bin => bin > effectController.parameters.audioThreshold ? bin : 0)
            : effectController.audioBins;
        for (let i = 0; i < this.steps; i++) {

            // let scale = functions.map2(effectController.sinData[i],0,10,1.0,1.2,6,1 )
            // let scale = functions.map2(effectController.sinData[i],0,10,1.0,1.2,6,1 )
            // let energyThreshold = functions.map2(i, 0, this.steps-1, 200, 150, 6, 1)
            let scaleRange = functions.map2(i,0, this.steps-1, 
                1.2, 2.5,
                
                1,2)
            // let scale = functions.map2(effectController.audioBins[i],0,energyThreshold,1.0,scaleRange,1,2)
            // let scale = functions.map2(effectController.audioBins[i],0,energyThreshold,1.0,scaleRange,1,2)
            let scale = 1
            // console.log("i: ", i, " scale: ", scale)
            // console.log(effectController.audioBins[i])
            // height = RunSum(effectController.sinData,i)
            
            // height = functions.mapRange(audioRunSum(effectController.audioBins,i), 0, 1, 0, 250)
            // console.log("audio: ", effectController.audioBins[i])
            // height = audioRunSum(effectController.audioBins,i) * 25
            const stepSpace = effectController.parameters.stepSpacing;
            let height = RunSum(audioEnergies,i) * 5
            // console.log("i: ", i, " height: ", height)
            // console.log(height)
            // Calculate target position
            const targetY = this.initCubePositions[i] + (height * stepSpace);
            
            // Smooth transition using GSAP
            const easingDuration = effectController.parameters.easingDuration || 0.15;
            const easingFunction = effectController.parameters.easingFunction || 'power1.out';
            
            // Tween edges (index) and faces (index+1) to target position
            gsap.to(this.object.children[index].position, {
                y: targetY,
                duration: easingDuration,
                ease: easingFunction,
                overwrite: true // Replace any in-progress tweens
            });
            
            gsap.to(this.object.children[index+1].position, {
                y: targetY,
                duration: easingDuration,
                ease: easingFunction,
                overwrite: true
            });
            
            // Scale changes remain direct (not cumulative, so less jittery)
            this.object.children[index].scale.x = scale
            this.object.children[index+1].scale.x = scale

            this.object.children[index].scale.z = scale
            this.object.children[index+1].scale.z = scale

            // Cascading rotation: base accumulates speed, each step follows the one below
            if (i === 0) {
                // Base step: speed follows a noisy sine — swells, slows, and
                // occasionally dips negative to reverse direction.
                const wave = effectController.parameters.rotationWave;
                const t = (effectController.time ?? 0) / 1000;
                let speedFactor = 1;
                if (wave) {
                    speedFactor = wave.bias
                        + wave.sinAmount * Math.sin(t * wave.sinFreq * 2 * PI)
                        + wave.noiseAmount * noise(0.37, t * wave.noiseFreq, 0, 0);
                }
                this.stepRotations[i].rotation += effectController.parameters.pyramidRotationSpeed * speedFactor;
            } else {
                // Higher steps: follow the rotation of the step below (slinky effect)
                const targetRotation = this.stepRotations[i - 1].rotation;
                gsap.to(this.stepRotations[i], {
                    rotation: targetRotation,
                    duration: effectController.parameters.rotationDuration || 0.8,
                    ease: effectController.parameters.rotationEase || 'elastic.out(1, 0.5)',
                    overwrite: true
                });
            }
            
            // Apply the current rotation to both edges and faces
            this.object.children[index].rotation.y = this.stepRotations[i].rotation;
            this.object.children[index+1].rotation.y = this.stepRotations[i].rotation;

            index = index + 2;
            // debugger;
        }
            // debugger;
    }
}

export function RunSum(array,x) {
    let sum = 0
    for(let i = 0; i < x; i++) {
        sum = sum + array[i]
    }
    return sum
}

export function audioRunSum(array,x) {
    let sum = 0
    for(let i = 0; i < x; i++) {
        sum = sum + functions.map2(array[i],0,(220-(i*1.4)),0,25,6,2)
    }
    return sum
}

export function ToVertices(geometry) {
  const positions = geometry.attributes.position;
  const vertices = [];
  for (let index = 0; index < positions.count; index++) {
    vertices.push(
      new THREE.Vector3(
        positions.getX(index),
        positions.getY(index),
        positions.getZ(index)
      )
    );
  }
  return vertices;
}

export function random2(min, max){
    return Math.random()*(max-min)+min
}

export function mapRange (value, a, b, c, d) {
    // first map value from (a..b) to (0..1)
    value = (value - a) / (b - a);
    // then map it from (0..1) to (c..d) and return it
    return c + value * (d - c);
}

export function three_color_generator(r,g,b){
    let color = new THREE.Color(r/255,g/255,b/255);
    return color
}

export function glsl_color_generator(r,g,b){
    let color = [r/255,g/255,b/255];
    return color
}
