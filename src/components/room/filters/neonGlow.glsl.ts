export const neonGlowShader = `
precision highp float;
varying vec2 v_texCoord;
uniform sampler2D u_video;
uniform sampler2D u_mask;
uniform float u_time;
uniform vec2 u_resolution;

void main() {
    vec4 videoColor = texture2D(u_video, v_texCoord);
    float mask = clamp(texture2D(u_mask, v_texCoord).r * 255.0, 0.0, 1.0);
    
    vec2 texel = 1.0 / u_resolution;
    
    // Gaussian-like blur for bloom on edges
    float edge = 0.0;
    float blurRadius = 4.0;
    
    for(float x = -blurRadius; x <= blurRadius; x++) {
        for(float y = -blurRadius; y <= blurRadius; y++) {
            vec2 offset = vec2(x, y) * texel * 1.5;
            edge += clamp(texture2D(u_mask, v_texCoord + offset).r * 255.0, 0.0, 1.0);
        }
    }
    
    float totalSamples = pow((blurRadius * 2.0 + 1.0), 2.0);
    edge /= totalSamples;
    
    // Create a glowing halo around the body where mask is transitioning
    float halo = smoothstep(0.0, 0.5, edge) - smoothstep(0.5, 1.0, edge);
    
    // Cycling gradient based on time and vertical position
    vec3 glowColor = vec3(
        0.5 + 0.5 * sin(u_time * 2.0 + v_texCoord.y * 5.0),
        0.5 + 0.5 * sin(u_time * 2.3 + v_texCoord.y * 5.0 + 2.0),
        0.5 + 0.5 * sin(u_time * 2.7 + v_texCoord.y * 5.0 + 4.0)
    );
    
    vec3 finalColor = videoColor.rgb;
    
    // Add intense bloom where the halo is
    finalColor += glowColor * halo * 3.0;
    
    gl_FragColor = vec4(finalColor, 1.0);
}
`;
