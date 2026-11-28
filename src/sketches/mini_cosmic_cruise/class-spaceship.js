// import '../style.css'
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { createNoise2D } from 'simplex-noise';
import { MeshLineGeometry, MeshLineMaterial} from 'meshline'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import gsap from 'gsap';

const noise2D = createNoise2D();
const PI=3.14;

export class spaceshipClass {
  constructor(effectController) {

    this.object = new THREE.Object3D();
    this.objectOut = new THREE.Object3D();
    
    this.color = effectController.shipColor
    this.backgroundColor = effectController.backgroundColor
    this.rotation = new THREE.Vector3(0,PI/2,0)
    
    this.flying = 0;
    
    // Current and target rotation for spring physics
    this.currentRotation = { z: 0, y: 0 };
    this.targetRotation = { z: 0, y: 0 };
    this.previousDirection = new THREE.Vector3(0, 0, -1); // Forward direction

    this.lineMaterial = new MeshLineMaterial({ 
      color: this.color.getStyle(), 
      lineWidth: .55, 
      dashArray: 0, 
    //   transparent:true,
      dashRatio: 0,
      depthTest: true,
    });

    this.shipMaterial = new THREE.MeshBasicMaterial({
      color: this.backgroundColor,
      transparent: true,
      opacity: .2
    })
    
  }

  async init() {
    const loader = new OBJLoader();

    // load a resource
    var tempObject=[];

    this.object = await loader.loadAsync(
        // resource URL
        '/sketches/mini_cosmic_cruise/spaceship1.obj'
    );
    // debugger
    for (let i = 0; i < this.object.children.length; i+=2) {
      var tempObj = this.object.children[i].geometry
      tempObj.rotateX(this.rotation.x)
      tempObj.rotateY(this.rotation.y)
      tempObj.rotateZ(this.rotation.z)
      this.edges = new THREE.EdgesGeometry( tempObj , 30);
     

      // debugger;
      // this.objectOut.add(this.lineTemp)
      this.edgeLines = new THREE.Object3D();
      this.lineSegmentGenerator();
      // this.objectOut.add(this.edgesLine)

      this.objectOut.add( new THREE.Mesh(
          tempObj,
          this.shipMaterial
        )
      );
    }
    // debugger
  }

  lineSegmentGenerator() {
    const geometry = this.edges;
    const positionAttribute = geometry.attributes.position;
    const lineDistances = [];
    const _start = new THREE.Vector3();
    const _end = new THREE.Vector3();
    // debugger;
    for ( let i = 0; i < positionAttribute.count; i += 2 ) {
      _start.fromBufferAttribute( positionAttribute, i );
      _end.fromBufferAttribute( positionAttribute, i + 1 );

      let lineGeometry = new MeshLineGeometry()
      lineGeometry.setPoints([_start,_end])
      const mesh = new THREE.Mesh(lineGeometry, this.lineMaterial)
      this.objectOut.add(mesh)      // console.log(mesh)
    }
  }
 

  animate(position0,position1,position2) {
    // Calculate current direction vector (normalized)
    let currentDirection = new THREE.Vector3(
      position2.x - position1.x,
      position2.y - position1.y,
      position2.z - position1.z
    ).normalize();
    
    // Calculate turn rate using dot product and cross product
    let turnVector = new THREE.Vector3().crossVectors(this.previousDirection, currentDirection);
    
    // Use the Y component which is more reliable for banking (since we're on XZ plane mostly)
    let turnRate = turnVector.y;
    
    // Much more sensitive range for the small values from cross product
    let targetBankAngle = turnRate * 50; // Direct scaling - simpler and more responsive
    
    // Clamp to reasonable banking angles
    targetBankAngle = Math.max(-PI/3, Math.min(PI/3, targetBankAngle));
    
    // console.log('Turn Rate:', turnRate, 'Bank Angle:', targetBankAngle);
    
    let tempRand = this.mapRange(noise2D(1,this.flying), -1, 1, -15, 15);
   
    this.flying += .005;

    position0.x *= .8
    position0.y += 6 + tempRand
    position0.z *= 1.03

    position1.x *= .8
    position1.y += 6.5 + tempRand
    position1.z *= 1.02

    position2.x *= .8
    position2.y += 6.5 + tempRand
    position2.z *= 1.02

    this.objectOut.position.copy(position1)
    this.objectOut.lookAt(position2)
    this.objectOut.rotateY(PI)
    
    // Directly lerp to the target instead of using GSAP
    this.currentRotation.z += (targetBankAngle - this.currentRotation.z) * 0.1;
    
    // Apply the smoothed rotation
    this.objectOut.rotateZ(this.currentRotation.z);
    
    // Store current direction for next frame
    this.previousDirection.copy(currentDirection);
  }

  mapRange (value, a, b, c, d) {
      // first map value from (a..b) to (0..1)
      value = (value - a) / (b - a);
      // then map it from (0..1) to (c..d) and return it
      return c + value * (d - c);
  }
}



