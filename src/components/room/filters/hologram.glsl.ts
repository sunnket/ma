export const hologramShader = `
precision highp float;
varying vec2 v_texCoord;
uniform sampler2D u_video;
uniform sampler2D u_mask;
uniform float u_time;
uniform vec2 u_resolution;

float rand(vec2 co) {
    return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
}

void main() {
    float mask = clamp(texture2D(u_mask, v_texCoord).r * 255.0, 0.0, 1.0);
    vec3 videoColor = texture2D(u_video, v_texCoord).rgb;
    
    // Hologram styling for body mask
    vec3 holoColor = vec3(0.0, 1.0, 1.0); // Cyan
    
    // Scanlines
    float scanline = sin(v_texCoord.y * u_resolution.y * 1.5 + u_time * 10.0) * 0.04;
    
    // Flicker
    float flicker = rand(vec2(u_time, u_time)) * 0.05 + 0.95;
    
    // Combine effect
    vec3 bodyHolo = mix(videoColor, holoColor, 0.6) * flicker + scanline;
    
    // Edge glow (simple)
    vec2 texel = 1.0 / u_resolution;
    float edge = 0.0;
    edge += clamp(texture2D(u_mask, v_texCoord + vec2(-texel.x, 0.0)).r * 255.0, 0.0, 1.0);
    edge += clamp(texture2D(u_mask, v_texCoord + vec2(texel.x, 0.0)).r * 255.0, 0.0, 1.0);
    edge += clamp(texture2D(u_mask, v_texCoord + vec2(0.0, -texel.y)).r * 255.0, 0.0, 1.0);
    edge += clamp(texture2D(u_mask, v_texCoord + vec2(0.0, texel.y)).r * 255.0, 0.0, 1.0);
    edge = abs(edge - 4.0 * mask);
    
    bodyHolo += holoColor * edge * 2.0;

    // Apply to mask
    vec3 finalColor = mix(videoColor, bodyHolo, mask);
    
    gl_FragColor = vec4(finalColor, 1.0);
}
`;
