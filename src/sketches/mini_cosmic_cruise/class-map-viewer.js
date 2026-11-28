import * as THREE from 'three';

export class MapViewer {
    constructor(config) {
        this.planeX = config.planeX;
        this.planeY = config.planeY;
        this.heightMapTexture = config.heightMapTexture;
        this.parentContainer = config.parentContainer || document.body;
        
        // Calculate proportional dimensions based on planeX and planeY
        const maxDebugSize = 400; // Maximum dimension
        const aspectRatio = this.planeX / this.planeY;
        
        let debugWidth, debugHeight;
        if (aspectRatio >= 1) {
            // Width is larger or equal
            debugWidth = maxDebugSize;
            debugHeight = maxDebugSize / aspectRatio;
        } else {
            // Height is larger
            debugHeight = maxDebugSize;
            debugWidth = maxDebugSize * aspectRatio;
        }
        
        // Create canvas overlay
        this.debugCanvas = document.createElement('canvas');
        this.debugCanvas.width = debugWidth;
        this.debugCanvas.height = debugHeight;
        this.debugCanvas.style.position = 'absolute';
        this.debugCanvas.style.top = '20px';
        this.debugCanvas.style.right = '20px';
        this.debugCanvas.style.border = `2px solid ${config.borderColor.getStyle()}`;
        this.debugCanvas.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
        this.debugCanvas.style.zIndex = '10000';
        this.debugCanvas.style.pointerEvents = 'none';
        this.debugCanvas.style.opacity = '0.7';
        this.parentContainer.appendChild(this.debugCanvas);
        
        this.debugCtx = this.debugCanvas.getContext('2d');
        
        // Create offscreen renderer for the debug view
        this.debugRenderer = new THREE.WebGLRenderer({ alpha: true });
        this.debugRenderer.setSize(this.debugCanvas.width, this.debugCanvas.height);
        
        // Create a simple scene and orthographic camera for the debug plane
        this.debugScene = new THREE.Scene();
        this.debugCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
        this.debugCamera.position.z = 1;
        
        // Create plane that displays the heightmap texture
        const debugGeometry = new THREE.PlaneGeometry(2, 2);
        const debugMaterial = new THREE.ShaderMaterial({
            uniforms: {
                heightMap: { value: this.heightMapTexture },
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D heightMap;
                varying vec2 vUv;

                void main() {
                    float height = texture2D(heightMap, vUv).r;
                    gl_FragColor = vec4(vec3(1.0 - height), 1.0); // grayscale
                }
            `,
            side: THREE.DoubleSide
        });

        this.debugPlane = new THREE.Mesh(debugGeometry, debugMaterial);
        this.debugScene.add(this.debugPlane);
        
        console.log('✅ Map Viewer Enabled');
    }
    
    update(data = {}) {
        if (!this.debugRenderer || !this.debugScene || !this.debugCamera) return;
        
        // Update the heightmap texture uniform
        if (data.heightMapTexture) {
            this.heightMapTexture = data.heightMapTexture;
            this.debugPlane.material.uniforms.heightMap.value = this.heightMapTexture;
        }
        
        // Render to offscreen canvas
        this.debugRenderer.render(this.debugScene, this.debugCamera);
        
        // Copy to the 2D canvas overlay
        this.debugCtx.drawImage(
            this.debugRenderer.domElement,
            0, 0,
            this.debugCanvas.width,
            this.debugCanvas.height
        );
        
        // Draw valley path if provided
        if (data.valleyCurve) {
            this.drawValleyPath(data.valleyCurve);
        }
        
        // Draw spaceship position if provided
        if (data.spaceshipPosition) {
            this.drawSpaceship(data.spaceshipPosition, data.spaceshipLookAt);
        }
    }
    
    drawValleyPath(valleyCurve) {
        const ctx = this.debugCtx;
        const points = valleyCurve.getPoints(100);
        
        ctx.strokeStyle = '#00ffff'; // Cyan for valley
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        points.forEach((point, index) => {
            // Convert 3D world space to 2D canvas space
            // Assuming the valley curve uses x and y for horizontal plane
            const canvasX = this.mapRange(point.x, -this.planeX / 2, this.planeX / 2, 0, this.debugCanvas.width);
            const canvasY = this.mapRange(point.y, -this.planeY / 2, this.planeY / 2, this.debugCanvas.height, 0);
            
            if (index === 0) {
                ctx.moveTo(canvasX, canvasY);
            } else {
                ctx.lineTo(canvasX, canvasY);
            }
        });
        
        ctx.stroke();
    }
    
    drawSpaceship(position, lookAtPosition) {
        const ctx = this.debugCtx;
        
        // Convert 3D world space to 2D canvas space
        // Position uses x and z (z maps to canvas Y)
        const canvasX = this.mapRange(position.x, -this.planeX / 2, this.planeX / 2, 0, this.debugCanvas.width);
        const canvasY = this.mapRange(position.z, -this.planeY / 2, this.planeY / 2, 0, this.debugCanvas.height);
        
        // LookAt position also uses x and z
        const lookAtX = this.mapRange(lookAtPosition.x, -this.planeX / 2, this.planeX / 2, 0, this.debugCanvas.width);
        const lookAtY = this.mapRange(lookAtPosition.z, -this.planeY / 2, this.planeY / 2, 0, this.debugCanvas.height);
        
        // Calculate direction vector for better arrow visualization
        const dirX = lookAtX - canvasX;
        const dirY = lookAtY - canvasY;
        const length = Math.sqrt(dirX * dirX + dirY * dirY);
        
        // Normalize and scale to arrow length
        const arrowLength = 15;
        const normalizedDirX = (dirX / length) * arrowLength;
        const normalizedDirY = (dirY / length) * arrowLength;
        
        // Draw spaceship as a circle
        ctx.fillStyle = '#ff00ff'; // Magenta for spaceship
        ctx.beginPath();
        ctx.arc(canvasX, canvasY, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw a directional arrow
        ctx.strokeStyle = '#ff00ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(canvasX, canvasY);
        ctx.lineTo(canvasX + normalizedDirX, canvasY + normalizedDirY);
        ctx.stroke();
        
        // Draw arrow head
        const angle = Math.atan2(dirY, dirX);
        const arrowHeadLength = 5;
        ctx.beginPath();
        ctx.moveTo(canvasX + normalizedDirX, canvasY + normalizedDirY);
        ctx.lineTo(
            canvasX + normalizedDirX - arrowHeadLength * Math.cos(angle - Math.PI / 6),
            canvasY + normalizedDirY - arrowHeadLength * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(canvasX + normalizedDirX, canvasY + normalizedDirY);
        ctx.lineTo(
            canvasX + normalizedDirX - arrowHeadLength * Math.cos(angle + Math.PI / 6),
            canvasY + normalizedDirY - arrowHeadLength * Math.sin(angle + Math.PI / 6)
        );
        ctx.stroke();
    }
    
    mapRange(value, a, b, c, d) {
        // Map value from (a..b) to (c..d)
        value = (value - a) / (b - a);
        return c + value * (d - c);
    }
    
    destroy() {
        if (this.debugCanvas && this.debugCanvas.parentNode) {
            this.debugCanvas.parentNode.removeChild(this.debugCanvas);
        }
        if (this.debugRenderer) {
            this.debugRenderer.dispose();
        }
        this.debugCanvas = null;
        this.debugCtx = null;
        this.debugRenderer = null;
        console.log('❌ Map Viewer Disabled');
    }
}
