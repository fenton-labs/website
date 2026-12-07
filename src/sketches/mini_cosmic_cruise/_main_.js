// import './style.css';
import * as THREE from 'three';
import effectController from './_settings_';
import Stats from 'three/addons/libs/stats.module.js';
import { RendererUtil } from  '../../../shared/3x-utils/lib/util-renderer.js';

import { terrainClass } from './class-terrain.js'; 
// import { spaceshipClass } from './class-spaceship.js';
import { MapViewer } from './class-map-viewer.js';
import { starfieldClass } from './class-starfield.js';

export class miniCosmicCruise {
    constructor( env ) {
        // if (effectControllerInput) effectController = effectControllerInput;
        this.effectController = effectController;
        // Initialize centralized flight time
        this.flightTime = 0;
        this.starfieldTime = 0;
        this.lastStarfieldTime = performance.now();
        this.flyingSpeed = effectController.parameters.flyingSpeed/100;
        
        // this.env = new RendererUtil(effectController, { renderer });
        this.env = env;
        
        this.terrain = new terrainClass(effectController)
        // this.scene.add(this.terrain.objectContainer); // Add the plane to the scene
        
        if(this.effectController.showTerrain) this.env.addScene(this.terrain.objectContainer);
        
        // console.log(this.env.postprocessing.composer.renderer.getRenderTarget())
        // debugger
        // Initialize map viewer with terrain data
        // this.mapViewer = new MapViewer({
        //     planeX: effectController.planeX,
        //     planeY: effectController.planeY,
        //     heightMapTexture: this.terrain.heightMapTexture,
        //     borderColor: effectController.color,
        //     parentContainer: this.env.postprocessing.composer.renderer.domElement.parentElement
        // });
        
        let pos0 = this.terrain.getValleyCameraPosition()
        this.env.camera.position.set(pos0.x,pos0.y+20,pos0.z+10);

        // Initialize camera lookAt target for smooth lerping
        this.cameraLookAtTarget = new THREE.Vector3(pos0.x, pos0.y+10, pos0.z);

        let shipPosition = (effectController.planeY/2) *.8
        let shipScale = 3
        // this.spaceship = new spaceshipClass(effectController)
        // this.spaceship.init().then(() => {
        //     this.spaceship.objectOut.scale.x = shipScale
        //     this.spaceship.objectOut.scale.y = shipScale
        //     this.spaceship.objectOut.scale.z = shipScale
        //     this.spaceship.objectOut.position.z = (shipPosition)
        //     // debugger
        //     // this.spaceship.objectOut.rotateY(PI/4)
        //     this.env.addScene(this.spaceship.objectOut)
        //     // animate()
        // });

        if (effectController.starField) {
            this.starfield = new starfieldClass(effectController)
            this.env.addScene(this.starfield.getObject())
        }
    }

    animate(externalEffectController) {
        const now = performance.now();
        const starfieldDelta = Math.min((now - this.lastStarfieldTime) / 1000, 0.05);
        this.lastStarfieldTime = now;
        this.starfieldTime += starfieldDelta;

        if (this.env.postprocessing?.crtPass) {
            this.env.postprocessing.crtPass.uniforms.screenSize.value = effectController.parameters.crtScreenSize
        }

        if (!this.mapViewer && effectController.mapViewer) {
            this.mapViewer = new MapViewer({
                planeX: effectController.planeX,
                planeY: effectController.planeY,
                heightMapTexture: this.terrain.heightMapTexture,
                borderColor: effectController.color,
                parentContainer: this.env.renderer.domElement.parentElement
            });
        }
        // Increment centralized flight time
        this.flyingSpeed = effectController.parameters.flyingSpeed/100;
        this.flightTime += this.flyingSpeed;
        
        this.terrain.animate(this.effectController, this.flightTime);

        // if (this.starfield) {
        //     const twinkleAmount = externalEffectController?.parameters?.twinkleAmount
        //         ?? this.effectController.parameters.twinkleAmount
        //         ?? 0;
        //     this.starfield.twinkle(twinkleAmount, this.starfieldTime);
        // }
        
        let pos0 = this.terrain.getValleyCameraPosition()
        let pos1 = this.terrain.getValleyShipPosition()
        let pos2 = this.terrain.getValleyLookatPosition()

        // this.spaceship.animate(pos0,pos1,pos2);

        this.env.camera.position.lerp(new THREE.Vector3(pos0.x,pos0.y+20,pos0.z+20), 0.8);

        // Smooth camera lookAt with lerp
        const targetLookAt = new THREE.Vector3(pos2.x, pos2.y+10, pos2.z);
        this.cameraLookAtTarget.lerp(targetLookAt, 0.5);
        this.env.camera.lookAt(this.cameraLookAtTarget);
        
        // Update map viewer with terrain and spaceship data
        if (this.mapViewer) {
            this.mapViewer.update({
                heightMapTexture: this.terrain.heightMapTexture,
                valleyCurve: this.terrain.valleyCurve,
                spaceshipPosition: pos1,
                spaceshipLookAt: pos2
            });
        }
        
    }

    // onWindowResize() {
    //     this.renderer.setSize(window.innerWidth, window.innerHeight);
    //     this.renderTarget.setSize(window.innerWidth, window.innerHeight);
    //     this.camera.aspect = window.innerWidth / window.innerHeight;
    //     this.camera.updateProjectionMatrix();
    // }

    cleanup() {
        if (this.starfield) {
            this.starfield.dispose();
            this.starfield = null;
        }
        if (this.mapViewer) {
            this.mapViewer.destroy();
            this.mapViewer = null;
        }
    }
    
}
