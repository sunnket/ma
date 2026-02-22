export const rgbShiftShader = `
precision highp float;
varying vec2 v_texCoord;
uniform sampler2D u_video;
uniform sampler2D u_mask;
uniform float u_time;

void main() {
    float mask = clamp(texture2D(u_mask, v_texCoord).r * 255.0, 0.0, 1.0);
    vec3 videoColor = texture2D(u_video, v_texCoord).rgb;
    
    // Animate RGB shift offset based on time
    float shiftAmount = sin(u_time * 5.0) * 0.05 * mask;
    
    vec2 offsetR = vec2(shiftAmount, 0.0);
    vec2 offsetG = vec2(0.0, shiftAmount);
    vec2 offsetB = vec2(-shiftAmount, 0.0);
    
    // Sample channels separately
    float r = texture2D(u_video, v_texCoord + offsetR).r;
    float g = texture2D(u_video, v_texCoord + offsetG).g;
    float b = texture2D(u_video, v_texCoord + offsetB).b;
    
    // Only apply shift to the body mask area
    vec3 shiftedColor = vec3(r, g, b);
    vec3 finalColor = mix(videoColor, shiftedColor, mask);
    
    gl_FragColor = vec4(finalColor, 1.0);
}
`;
