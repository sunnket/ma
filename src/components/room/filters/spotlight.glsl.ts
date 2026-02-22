export const spotlightShader = `
precision highp float;
varying vec2 v_texCoord;
uniform sampler2D u_video;
uniform sampler2D u_mask;
uniform float u_time;
uniform vec2 u_resolution;

void main() {
    float mask = clamp(texture2D(u_mask, v_texCoord).r * 255.0, 0.0, 1.0);
    vec3 videoColor = texture2D(u_video, v_texCoord).rgb;
    
    // Background becomes very dark
    vec3 bgDark = videoColor * 0.15;
    
    // Calculate a moving spotlight center
    vec2 spotCenter = vec2(
        0.5 + 0.3 * sin(u_time * 1.5),
        0.5 + 0.2 * cos(u_time * 1.2)
    );
    
    // Distance from current pixel to spotlight center (accounting for aspect ratio)
    vec2 aspectVec = vec2(u_resolution.x / u_resolution.y, 1.0);
    float dist = distance(v_texCoord * aspectVec, spotCenter * aspectVec);
    
    // Spotlight falloff
    float spotLight = smoothstep(0.4, 0.1, dist);
    
    // The body mask area is fully lit, plus the spotlight adds dramatic lighting
    // Overlap the spotlight onto the background as well
    vec3 spotlightColor = vec3(1.0, 0.95, 0.9) * spotLight;
    
    // If it's body, keep original color but boost it slightly by spotlight
    vec3 bodyLit = videoColor + spotlightColor * 0.5;
    
    // If it's background, it's dark but illuminated by the spotlight
    vec3 bgLit = bgDark + spotlightColor * 0.8;
    
    vec3 finalColor = mix(bgLit, bodyLit, mask);
    
    gl_FragColor = vec4(finalColor, 1.0);
}
`;
