// One instanced draw. The back of a hollow, rotating sphere used to show
// through the gaps. Cull past the camera tangent so each spot has one hue.
export const beadVertex = /* glsl */ `
  uniform float uTime;
  uniform float uHovered;
  varying vec3 vColor;
  varying vec2 vDisc;
  varying float vFacing;
  varying float vHover;
  void main() {
    vec3 center = (modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz;
    vec3 outward = normalize(mat3(modelViewMatrix) * instanceMatrix[3].xyz);
    vFacing = dot(outward, normalize(-center));
    float id = float(gl_InstanceID);
    float phase = id * .75;
    vHover = 1. - step(.1, abs(uHovered - id));
    float breath = 1. + .047 * sin(uTime * 1.36 + phase);
    float size = (breath + .38 * vHover) * mix(.57,1.,smoothstep(.0,.75,vFacing));
    // Reconstruct a sphere normal per pixel on a camera-facing quad.
    float r = length(modelViewMatrix[0].xyz) * instanceMatrix[0].x * size;
    vec3 p = center + position * r;
    if (vFacing < -.015) p = vec3(0.,0.,1.);
    if (vHover > 0.) p.z += .04;
    gl_Position = projectionMatrix * vec4(p, 1.);
    vColor = instanceColor;
    vDisc = position.xy;
  }
`
export const beadFragment = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying vec2 vDisc;
  varying float vFacing;
  varying float vHover;
  void main() {
    float rr = dot(vDisc,vDisc);
    float aa = fwidth(rr);
    if(rr > 1.)discard;
    vec3 n = vec3(vDisc,sqrt(1.-rr));
    float d = dot(n,normalize(vec3(-.43,.62,.66)));
    float edge = pow(1. - max(0.,n.z),2.);
    float shine = pow(max(dot(n,normalize(vec3(-.34,.43,.84))),0.),24.);
    vec3 light = vColor * (.27 + .86 * smoothstep(-.65,.96,d));
    light += vec3(.68,.7,.85) * shine * .35;
    light += edge * (.06 + .28 * vColor);
    light *= .42 + .58*smoothstep(0.,.75,vFacing);
    light += vHover * (.12 + smoothstep(.1,.5,edge));
    gl_FragColor = vec4(light, uOpacity * (1.-smoothstep(1.-aa,1.,rr)));
    #include <colorspace_fragment>
  }
`
