export const shadowBodyShader = `
precision highp float;
varying vec2 v_texCoord;
uniform sampler2D u_video;
uniform sampler2D u_mask;
uniform float u_time;
uniform vec2 u_resolution;

void main() {
    vec4 videoColor = texture2D(u_video, v_texCoord);
    float mask = clamp(texture2D(u_mask, v_texCoord).r * 255.0, 0.0, 1.0);
    
    // Edge detection for outline
    vec2 texel = 1.0 / u_resolution;
    float edge = 0.0;
    edge += clamp(texture2D(u_mask, v_texCoord + vec2(-texel.x, 0.0)).r * 255.0, 0.0, 1.0);
    edge += clamp(texture2D(u_mask, v_texCoord + vec2(texel.x, 0.0)).r * 255.0, 0.0, 1.0);
    edge += clamp(texture2D(u_mask, v_texCoord + vec2(0.0, -texel.y)).r * 255.0, 0.0, 1.0);
    edge += clamp(texture2D(u_mask, v_texCoord + vec2(0.0, texel.y)).r * 255.0, 0.0, 1.0);
    edge = abs(edge - 4.0 * mask);
    
    // Smooth outline pulse
    float pulse = (sin(u_time * 3.0) + 1.0) * 0.5;
    vec3 outlineColor = vec3(0.8, 0.0, 1.0) * pulse; // Neon purple
    
    // If inside body mask (mask > 0.5), it's matte black. 
    // If it's an edge, blend outline.
    // Otherwise background.
    
    float isBody = step(0.5, mask);
    
    vec3 finalColor = mix(videoColor.rgb, vec3(0.0), isBody);
    finalColor = mix(finalColor, outlineColor, clamp(edge * 5.0, 0.0, 1.0));
    
    gl_FragColor = vec4(finalColor, 1.0);
}
`;
