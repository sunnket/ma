const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_texCoord;
void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_texCoord = a_position * 0.5 + 0.5;
    v_texCoord.y = 1.0 - v_texCoord.y;
}
`;

export class WebGLVideoProcessor {
    private gl: WebGLRenderingContext;
    private program: WebGLProgram | null = null;
    private videoTexture: WebGLTexture | null = null;
    private maskTexture: WebGLTexture | null = null;

    private positionLocation: number = -1;
    private texCoordLocation: number = -1;

    private uVideoLocation: WebGLUniformLocation | null = null;
    private uMaskLocation: WebGLUniformLocation | null = null;
    private uTimeLocation: WebGLUniformLocation | null = null;
    private uResLocation: WebGLUniformLocation | null = null;

    private startTime: number;

    constructor(canvas: HTMLCanvasElement) {
        const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
        if (!gl) throw new Error("WebGL not supported");
        this.gl = gl;
        this.startTime = performance.now();
        this.initQuad();
    }

    private initQuad() {
        const gl = this.gl;
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([
                -1.0, -1.0,
                1.0, -1.0,
                -1.0, 1.0,
                -1.0, 1.0,
                1.0, -1.0,
                1.0, 1.0
            ]),
            gl.STATIC_DRAW
        );
    }

    public setShader(fragmentShaderSource: string) {
        const gl = this.gl;
        const vs = this.compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
        const fs = this.compileShader(gl.FRAGMENT_SHADER, fragmentShaderSource);

        if (!vs || !fs) return;

        const program = gl.createProgram();
        if (!program) return;

        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error("Link error:", gl.getProgramInfoLog(program));
            return;
        }

        this.program = program;
        gl.useProgram(program);

        this.positionLocation = gl.getAttribLocation(program, "a_position");
        gl.enableVertexAttribArray(this.positionLocation);
        gl.vertexAttribPointer(this.positionLocation, 2, gl.FLOAT, false, 0, 0);

        this.uVideoLocation = gl.getUniformLocation(program, "u_video");
        this.uMaskLocation = gl.getUniformLocation(program, "u_mask");
        this.uTimeLocation = gl.getUniformLocation(program, "u_time");
        this.uResLocation = gl.getUniformLocation(program, "u_resolution");

        // Init textures
        this.videoTexture = gl.createTexture();
        this.maskTexture = gl.createTexture();
    }

    private compileShader(type: number, source: string) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error(gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    public render(video: HTMLVideoElement, mask: Uint8Array | Uint8ClampedArray | Float32Array | null, width: number, height: number) {
        const gl = this.gl;
        if (!this.program) return;

        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

        // Upload Video Texture (Unit 0)
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.videoTexture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        gl.uniform1i(this.uVideoLocation, 0);

        // Upload Mask Texture (Unit 1)
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        if (mask) {
            gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.LUMINANCE,
                width,
                height,
                0,
                gl.LUMINANCE,
                gl.UNSIGNED_BYTE,
                mask
            );
        } else {
            // Render pure black fallback mask if not ready
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([0]));
        }
        gl.uniform1i(this.uMaskLocation, 1);

        // Set Uniforms
        const time = (performance.now() - this.startTime) / 1000.0;
        gl.uniform1f(this.uTimeLocation, time);
        gl.uniform2f(this.uResLocation, gl.canvas.width, gl.canvas.height);

        // Draw quad
        gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    public destroy() {
        const gl = this.gl;
        if (this.program) gl.deleteProgram(this.program);
        if (this.videoTexture) gl.deleteTexture(this.videoTexture);
        if (this.maskTexture) gl.deleteTexture(this.maskTexture);
    }
}
