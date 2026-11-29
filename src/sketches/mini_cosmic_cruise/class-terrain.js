// import './style.css'
import * as THREE from 'three';
// import { MeshLineGeometry, MeshLineMaterial} from 'meshline'
import { createNoise2D } from 'simplex-noise';
const noise2D = createNoise2D();
const PI=3.14;

export class terrainClass {
    constructor(effectController) {
      
      this.planeX = effectController.planeX
      this.planeY = effectController.planeY
      this.xDetail = effectController.xDetail
      this.yDetail = effectController.yDetail
      this.textureSize = effectController.textureSize
      this.gridSize = effectController.gridSize
      this.color = effectController.color
      this.backgroundColor = effectController.backgroundColor
      this.heightScaler = effectController.heightScaler;
      // One shared conversion between noise-space travel and terrain UV travel.
      this.noiseSampleStep = 0.03;
      this.noiseSpanY = (this.yDetail - 1) * this.noiseSampleStep;
      this.heightMapData = new Float32Array(this.xDetail * this.yDetail);
      this.heightMapTexture = new THREE.DataTexture(
        this.heightMapData,
        this.xDetail,
        this.yDetail,
        THREE.RedFormat,
        THREE.FloatType
      );

      this.position0 = new THREE.Vector3();
      this.position1 = new THREE.Vector3();
      this.position2 = new THREE.Vector3();
      
      this.heightMapTexture.minFilter = THREE.LinearFilter;
      this.heightMapTexture.magFilter = THREE.LinearFilter;
      this.heightMapTexture.generateMipmaps = false;
      this.heightMapTexture.needsUpdate = true;

      this.gridTexture = new THREE.CanvasTexture(this.generateGridTexture());
      this.gridTexture.minFilter = THREE.LinearFilter;
      this.gridTexture.magFilter = THREE.LinearFilter;
      this.gridTexture.wrapS = THREE.RepeatWrapping;
      this.gridTexture.wrapT = THREE.RepeatWrapping;
      this.gridTexture.anisotropy = 8;
      this.gridTexture.needsUpdate = true;

      this.shipValleyPosition = .25
      // Define the custom vertex shader for the terrain
      this.vertexShader = `
        uniform sampler2D heightMap;
        uniform vec2 heightMapSize;
        uniform float heightScaler;
        varying vec2 vUv;
        
        void main() {
          vUv = uv;
          // Map the plane endpoints to the first and last texel centers.
          vec2 heightUv = (vUv * (heightMapSize - 1.0) + 0.5) / heightMapSize;
          vec4 heightColor = texture2D(heightMap, heightUv);
          float height = heightColor.r * heightScaler; // Scale the height value as needed
          vec3 displacedPosition = position + vec3(0.0, 0.0, height);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displacedPosition, 1.0);
        }`;

      // Define the custom fragment shader for the terrain
      this.fragmentShader = `
        uniform sampler2D uTexture;
        uniform vec2 uvOffset;
        varying vec2 vUv;

        float parabola( float x, float k ){
          return pow( 4.0*x*(1.0-x), k );
        }
        
        float cubicPulse( float c, float w, float x ){
            x = abs(x - c);
            if( x>w ) return 0.0;
            x /= w;
            return 1.0 - x*x*(3.0-2.0*x);
        }

        void main() {
          // Offset UV coordinates to scroll the grid
          vec2 scrollingUV = vUv + uvOffset;
          vec4 textureColor = texture2D(uTexture,scrollingUV);
          // float alphaS = parabola(vUv.x,2.0);
          float alphaS = cubicPulse(0.50,0.5368,vUv.x);
          gl_FragColor = vec4(textureColor.rgb,alphaS);
          // gl_FragColor = vec4(textureColor.rgb, 1.0) + .1;
          // gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); // Set the fragment color
        }`;

      this.objectContainer = new THREE.Object3D();
      this.init()
    }

  init() {
    this.valleyCurve = new THREE.CatmullRomCurve3(
      [],
      false,
      "chordal",
      .01)
    this.valleyGenerator(0)
    // this.valleyHelperInit()

    // Define the width and height of the plane
    this.planeGeometry = new THREE.PlaneGeometry(
      this.planeX, 
      this.planeY, 
      this.xDetail, 
      this.yDetail
    ); 

    this.shaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: this.gridTexture }, // Set the uniform to the texture
        heightScaler: { value: this.heightScaler },
        heightMapSize: { value: new THREE.Vector2(this.xDetail, this.yDetail) },
        uvOffset: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: this.vertexShader,
      fragmentShader: this.fragmentShader,
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.NormalBlending,
    });

    this.planeMesh = new THREE.Mesh(this.planeGeometry, this.shaderMaterial); // Create the mesh object
    this.planeMesh.rotation.x = -PI/2;
    this.planeMesh.position.y = -50

    this.terrainGenerator(0)
    this.shaderMaterial.uniforms.heightMap = { 
      value: this.heightMapTexture
    };

    this.objectContainer.add(this.planeMesh)
  }

  generateGridTexture() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.textureSize;
    this.canvas.height = this.textureSize;

    this.context = this.canvas.getContext('2d');
    this.context.fillStyle = "rgba(0, 0, 0, 0)"//this.backgroundColor.getStyle();
    this.context.fillRect(0, 0, this.textureSize, this.textureSize);

    let gridWeight = 3;
    // Fit a whole number of cells into the texture so its repeat seam is
    // indistinguishable from any other grid line (2096 / 58 is not integral).
    const cellCount = Math.max(1, Math.round(this.textureSize / this.gridSize));
    const cellSize = this.textureSize / cellCount;
    this.context.fillStyle = this.color.getStyle();
    for (let i = 0; i <= cellCount; i++) {
      const position = i * cellSize - gridWeight * 0.5;
      this.context.fillRect(position, 0, gridWeight, this.textureSize);
      this.context.fillRect(0, position, this.textureSize, gridWeight);
    }
    return this.canvas;
  }
  
  terrainGenerator (flightTime) {
    // Generate or modify the height map data as needed
    // var yoff = 0;
    var cPos = new THREE.Vector3()
    var valleyYPosition = new THREE.Vector3()
    
    for (var y = 0; y < this.yDetail; y++) {
      const yoff = flightTime + y * this.noiseSampleStep;
      var xoff = 0;
      var yPosition = y/(this.yDetail - 1)
      valleyYPosition = this.valleyCurve.getPoint(yPosition)
      // valleyYPosition.y -= this.yDetail/2
      // valleyYPosition.x -= this.xDetail/2
    //   console.log(valleyYPosition)
      // terrain[x] = [];
      
      for (var x = 0; x < this.xDetail; x++) {
        var globalX = (x*(this.planeX/(this.xDetail - 1)) - (this.planeX/2))
        var globalY = (y*(this.planeY/(this.yDetail - 1)) - (this.planeY/2))

        cPos.set(globalX,globalY,0)
        // console.log(cPos)
        // console.log(valleyYPosition)
        // if (x == 0) {debugger}
        var dist = cPos.distanceTo(valleyYPosition);
        // var valleyScaler = this.mapRange(dist,0,this.planeX/2,0,2.5)
        // var valleyScaler = this.mapRange(dist,0,this.planeX/2,0,this.valleyWidth)
        var valleyScaler = this.mapRange(dist,0,this.planeX/2,0,5)
        
        let terrainNoiseScaler = this.terrainBumpiness * 0.8
        let noiseValue = noise2D(xoff * terrainNoiseScaler, yoff )
        let valleyInfluence = this.clampValue(1/this.valleyWidth*Math.pow(valleyScaler,2), 0, this.maxHeight)
        
        const index = y * this.xDetail + x;
        this.heightMapData[index] = 
          this.mapRange(noiseValue, -1, 1, 0, 5) * 
          valleyInfluence;
        //   valleyScaler;
        // this.heightMapData[index] = Math.pow(valleyScaler,2)
        
        // debugger;
        xoff += this.noiseSampleStep;
      }
      // debugger;
    }
  }

//   valleyHelperInit() {
//     // debugger;
//     this.valleyGeometry = new MeshLineGeometry();
//     this.valleyGeometry.setPoints(this.valleyCurve.getPoints(50))
//     // this.valleyGeometry.needsUpdate = true;
//     this.valleyCurveLineMaterial = new MeshLineMaterial({ 
//         color: this.color, 
//         lineWidth: .4, 
//         dashArray: 0, 
//         transparent:true,
//         dashRatio: 0
//     });

//     this.mesh = new THREE.Mesh(this.valleyGeometry, this.valleyCurveLineMaterial);
//     this.mesh.rotation.x = -PI/2;
//     this.objectContainer.add(this.mesh.clone())
//   }

  valleyGenerator(flightTime) {
    this.points = [];
    let length = this.yDetail * .4
    let increment = .12
    let offset = flightTime
    let valleyRange = this.planeX/4;
    for (var i = 0; i < length; i+=increment) {
        const y = this.mapRange(i, 0, length, -this.planeY/2, this.planeY/2) 
        const x = noise2D(offset,1) * valleyRange
        const z = 0;
        this.points.push(new THREE.Vector3(x,y,z));
        offset += .002;
        // debugger;
    }

 
    this.valleyCurve.points = this.points.flat();
    // debugger;
  }

  getValleyCameraPosition() {
    // let position = this.valleyCurve.getPoint(.01)
    let position = this.valleyCurve.getPoint( this.shipValleyPosition - 0.055 )
    this.position0.x = position.x;
    this.position0.y = position.z;
    this.position0.z = -position.y;
    return this.position0
  }

  getValleyShipPosition() {
    let position = this.valleyCurve.getPoint( this.shipValleyPosition )
    this.position1.x = position.x;
    this.position1.y = position.z+5;
    this.position1.z = -position.y;
    return this.position1
  }

  getValleyLookatPosition() {
    let position = this.valleyCurve.getPoint( this.shipValleyPosition + 0.055 )
    this.position2.x = position.x;
    this.position2.y = position.z;
    this.position2.z = -position.y;
    return this.position2
  }

  getValleyEndTangent() {
    let rotation = this.valleyCurve.getTangent(this.shipValleyPosition * 2)
    let angle = rotation.angleTo(new THREE.Vector3(0,-.5,0))
    return angle
  }

  animate(effectController, flightTime) {
    this.heightMapTexture.needsUpdate = true;
    this.valleyGenerator(flightTime)
    // this.valleyGeometry.setPoints(
      // this.valleyCurve.getPoints(50))
    
    this.valleyWidth = effectController.parameters.valleyWidth
    this.maxHeight = effectController.parameters.maxHeight
    this.terrainBumpiness = effectController.parameters.terrainBumpiness
    
    this.terrainGenerator(flightTime)
    this.shaderMaterial.uniforms.heightMap.value = this.heightMapTexture;
    
    // noiseY = uv.y * noiseSpanY + flightTime, so the grid must sample
    // uv.y + flightTime / noiseSpanY to travel with the noise features.
    this.shaderMaterial.uniforms.uvOffset.value.y = (flightTime / this.noiseSpanY) % 1;
  }

  mapRange (value, a, b, c, d) {
      // first map value from (a..b) to (0..1)
      value = (value - a) / (b - a);
      // then map it from (0..1) to (c..d) and return it
      return c + value * (d - c);
  }

  clampValue(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

}



