/**
 * The Kanagawa plate, making itself.
 *
 * Each third is built by its own method: the print goes down one woodblock
 * after another, the pixels light in rows as red, then green, then blue, and
 * the wires are traced from end to end before their cells fill in.
 *
 * `draw(p)` depends on p alone, so a reader can drag it and a film can take it
 * frame by frame. At p = 1 the canvas holds the picture itself, pixel for
 * pixel, scaled by the browser exactly as it scales the still underneath.
 *
 * Loaded on demand. The plan it follows, which block prints where and when
 * each wire is reached, is one small image from scripts/make-plate.mjs.
 */

/** Seconds the build is timed for. draw() takes 0 to 1 whatever the pace. */
export const SECONDS = 14;

/** What is happening, short enough to read while it does. */
export const BEATS = [
  { at: 0, say: 'The key block prints the outlines first.' },
  { at: 0.115, say: 'Then one block for each colour, pale before dark, lined up on the corner mark.' },
  { at: 0.37, say: 'The last block is black. The pixels light on it: red, then green, then blue.' },
  { at: 0.665, say: 'The wireframe is traced: first the outlines, then the net between them.' },
  { at: 0.82, say: 'Its cells fill in behind the lines, and the red signature goes on last.' },
];

/**
 * The plate was photographed, so its grid of pixels bows a little. These give
 * the column and row at any point as a cubic in x and y, measured from the
 * master; the script that cuts the plan reads them from here.
 */
export const GRID = [
  [119.895, 267.362, -0.575, 4.567, 0.902, 0.383, -35.891, 1.491, -7.189, 0.271],
  [73.688, -0.723, 147.114, 4.44, 2.343, 1.028, 15.817, -8.252, 2.061, -6.551],
];
const cubic = (c) =>
  `dot(vec4(${c.slice(0, 4)}),vec4(1,x,y,x*x))+dot(vec4(${c.slice(4, 8)}),vec4(x*y,y*y,x*x*x,x*x*y))+dot(vec2(${c.slice(8)}),vec2(x*y*y,y*y*y))`;

const VERT = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;

// In pieces, so that the notes between them are not sent to the reader.
const FRAG = [
  `#version 300 es
precision highp float;precision highp int;
out vec4 o;
uniform sampler2D art,plan;uniform vec2 res;uniform float t;
const vec3 NIGHT=vec3(.027,.035,.086),KEY=vec3(.1,.13,.33),LUM=vec3(.3,.6,.1);`,
  // One flat colour for each block, to tell the inks apart at an edge.
  `const vec3 INK[6]=vec3[6](vec3(.98,.97,.9),vec3(.96,.8,.45),vec3(.7,.83,.79),vec3(.52,.5,.3),vec3(.13,.42,.62),vec3(.1,.13,.31));
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec2 grid(vec2 u){float x=u.x-.45,y=u.y-.5;return vec2(${cubic(GRID[0])},${cubic(GRID[1])});}
vec3 cut(ivec2 i){return texelFetch(plan,clamp(i,ivec2(0),textureSize(plan,0)-1),0).rgb*255.;}
int code(vec2 u){return int(cut(ivec2(u*vec2(textureSize(plan,0)))).r+.5);}`,
  // The plan is a quarter of the picture's size, so its edges would show as
  // steps. Every pixel is shared out between the four texels nearest to it.
  `vec4 share(vec2 u,int i){
  vec2 g=u*vec2(textureSize(plan,0))-.5,f=fract(g);ivec2 e=ivec2(i&1,i>>1);
  vec2 q=mix(1.-f,f,vec2(e));return vec4(cut(ivec2(floor(g))+e),q.x*q.y);
}`,
  // What the blocks print at a point. At an edge the picture's own colour says
  // how much of each ink there is.
  `struct Spot{vec3 a;float line;float w[6];};
Spot look(vec2 u){
  Spot s;s.a=textureLod(art,u,0.).rgb;s.line=0.;float all=1e-5;for(int i=0;i<6;i++)s.w[i]=0.;
  for(int i=0;i<4;i++){
    vec4 m=share(u,i);int v=int(m.r+.5);float w=m.a+.02;
    if(v>15)continue;
    if(v>7){s.line+=w;v-=8;}
    w*=exp(-13.*distance(s.a,INK[v]));s.w[v]+=w;all+=w;
  }
  for(int i=0;i<6;i++)s.w[i]/=all;
  return s;
}
vec3 paper(vec2 u){
  vec2 q=u*vec2(1.816,1)*42.;q+=vec2(n(q*.7),n(q*.7+9.))*1.6;
  float a=abs(n(q*vec2(.5,3.))-.5),b=abs(n(q.yx*vec2(.4,2.6)+31.)-.5);
  return vec3(.957,.949,.929)-.035*((1.-smoothstep(0.,.05,a))*smoothstep(.5,.8,n(q*.9+3.))+(1.-smoothstep(0.,.04,b))*smoothstep(.5,.8,n(q*.8+7.)));
}`,
  // The baren crosses the sheet in overlapping strokes, there and back, each
  // bowed like the swing of an arm. Its coils leave streaks along the stroke,
  // drier towards the end.
  `float pass(vec2 q,float s,float k,float N){
  float ink=0.,j=floor(q.y*N);
  for(int i=-1;i<2;i++){
    float m=j+float(i);if(m<0.||m>=N)continue;
    float x=mod(m,2.)<1.?q.x:1.-q.x,v=(q.y*N-m-.6+.3*(n(vec2(q.x*3.,m+k))-.5)+.9*(x-.5)*(x-.5))*1.5;
    float coil=n(vec2(q.x*2.5+m*5.,v*17.+k*9.)),d=(s*(N+.4)-m)*1.1-x-.09*v*v;
    float full=smoothstep(0.,.07,d+(coil-.5)*.16)*(1.-smoothstep(.7,1.,abs(v)+(coil-.5)*.3));
    ink=max(ink,full*(.7+.5*coil-.35*x*(1.-smoothstep(.2,.6,coil))));
  }
  return ink;
}`,
  // Two passes, the second over the first. The paper takes less ink where the
  // wood was grained and in fine specks, so it needs both to cover.
  `float rub(vec2 u,vec2 over,float s,float k,float N){
  return .75*(pass(u,s*1.9,k,N)+pass(over,s*1.9-.9,k+4.,N));
}
float grain(vec2 u,float k){
  vec2 q=u*vec2(1.816,1)+k*3.7;
  float wood=n(vec2(q.x*4.,q.y*110.+7.*n(q*vec2(1.5,3.))));
  return .45*wood*wood+.3*n(mat2(.8,.6,-.6,.8)*q*260.)*n(q*90.)+.35*n(q*11.);
}
float take(float dry,float wet){return smoothstep(dry*.8-.1,dry*.8+.3,wet);}`,
  // The corner and the tick that keep every block in register.
  `float bar(vec2 q,vec2 r){q=abs(q)-r;return clamp(.5-max(q.x,q.y),0.,1.);}
float kento(vec2 u){
  float l=res.y*.016,w=max(.6,res.y*.0024);vec2 q=(u-vec2(.984,.97))*res;
  return max(max(bar(q+vec2(l,0),vec2(l+w,w)),bar(q+vec2(0,l),vec2(w,l+w))),bar(q+vec2(res.x*.34,0),vec2(l,w)));
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),u=px/res;
  vec3 a=texelFetch(art,ivec2(px),0).rgb,col=t<7.5?paper(u):a;
  int v=code(u);`,
  // The signature is red on a white slip. Leave it off until the end.
  `  float slip=step(max(abs(u.x-.0384)/.011,abs(u.y-.193)/.0765),1.);
  if(slip>0.&&t<13.5)a=mix(vec3(.992),a,take(grain(u,3.),pass(u.yx*vec2(6,45)-vec2(.7,1.23),(t-12.9)*2.4,3.,1.)));`,
  // The print. Each block lands a little out of true, light and mottled, and
  // is nudged home against its corner mark while the second rub deepens it.
  `  if(t<7.5&&(v<16||u.y>.92)){
    Spot home=look(u);
    for(int b=0;b<8&&slip<1.;b++){
      int i=b>6?3:max(b-1,0);
      float k=float(b),s=min((t-(.35+.62*k+min(k,1.)*.3))/1.2,1.);
      if(s<=0.)break;
      float x=clamp(s*1.6-.55,0.,1.),loose=(1.-x)*(1.-x)*cos(x*6.);
      vec2 off=vec2(cos(k*2.4+.6),sin(k*2.4+.6)*1.8)*.0035*loose;
      if(v>15){
        if(u.x>.6&&b!=1)col=min(col,mix(vec3(1),b<1?KEY:INK[i],kento(u+off)*smoothstep(0.,.3,s)));
        continue;
      }
      Spot z=home;
      if(loose!=0.){if(code(u+off)>15)continue;z=look(u+off);}
      vec3 ink=z.a;float hit=1.,own=0.;`,
  // The key block: the rim of each dark shape, and wherever a line runs, how
  // dark the spot is against the ink that surrounds it.
  `      if(b==0){
        vec3 bed=vec3(0);for(int i=0;i<6;i++)bed+=z.w[i]*INK[i];
        hit=max(z.w[5]*smoothstep(.3,.7,z.line),smoothstep(.02,.4,z.line)*smoothstep(.1,.6,dot(bed-ink,LUM)/dot(bed-KEY,LUM)));ink=KEY;
      }`,
  // A colour block carries no lines, so none may show where it lands askew.
  // The mid blue lies under the dark as well, which is how the dark gets depth.
  `      else{
        hit=z.w[i];if(b>1)own=hit;
        if(b!=6)ink=mix(ink,max(ink,INK[i]-.1),b<2?1.:min(z.line*2.,1.));
        if(b==4){own=0.;ink=vec3(.86,.8,.6);}
        if(b==5){hit+=z.w[5];ink=mix(ink,INK[4],z.w[5]);}`,
  // The last ink is wiped on the block by hand, so it comes in as a gradation.
  `        if(b==7)hit*=home.w[3]*smoothstep(0.,1.,s*2.4-u.y*2.2);
      }
      if(hit<.004)continue;
      float dry=grain(u,k);
      vec2 q=u*vec2(2.6,1);
      hit*=take(dry,s<1.?rub(q,vec2(q.y,1.-q.x),s,k,b==7?7.:5.):1.5)*(1.-.14*dry);
      col=mix(col,mix(min(col,ink),ink,own*smoothstep(.8,1.,s)),hit);
    }
    if(v<16)col=mix(col,a,smoothstep(5.8,7.5,t));
  }
  else if(v<16)col=a;`,
  // The black block, cut with a square for every pixel.
  `  if(v>15){
    vec2 g=grid(u),sq=abs(fract(g)-.5),q=vec2(max(0.,u.x*1.35-.35),u.y);
    float s=clamp((t-5.2)/1.4,0.,1.);
    vec3 night=NIGHT;
    if(v==16)night+=.03*(1.-smoothstep(.36,.45,max(sq.x,sq.y)))*smoothstep(2.,4.,res.x/267.);
    if(s==1.)col=night;
    else if(s>0.)col=mix(col,night,take(grain(u,8.),rub(q,vec2(1.-q.x,q.y),s,2.,5.)));`,
  // The pixels, one after another along each row: red, then green, then blue.
  // The first row is slow enough to watch; the rest gather pace.
  `    if(v==16){
      float n=(max(floor(g.y)-2.,0.)*85.+floor(g.x)-77.)/12400.;
      vec3 s=t-vec3(6.6,7.25,7.9)-2.*pow(max(n,0.),.32),on=step(max(sq.x,sq.y),s*7.);
      col=mix(col,a,on)+exp(-max(s,0.)*9.)*on*.5*(1.-a);
    }`,
  // The wires, white where the tracing has just passed, then what they enclose.
  // A wire is whatever outshines its surroundings; the glow between follows it.
  `    else if(t>9.3){
      vec3 d=a-textureLod(art,u,log2(res.x/150.)).rgb;
      float wire=smoothstep(.03,.2,max(d.r,max(d.g,d.b))),on=0.,tip=0.,all=1e-5;
      for(int i=0;i<4;i++){
        vec4 m=share(u,i);if(m.r<31.)continue;
        all+=m.a;
        if(m.r>207.)on+=m.a*smoothstep(0.,.12,t-10.8-(m.r-208.)/22.);`,
  // The plan steps in fiftieths of a second. These two terms hide the steps.
  `        else{
          float s=t-9.3-(m.r-32.+(m.b-m.r)*.125+n(u*40.))/50.;
          on+=m.a*mix(smoothstep(0.,.6,s),step(0.,s),wire);
          tip+=m.a*exp(-max(s,0.)*9.);
        }
      }
      col=mix(col,a+wire*tip/all*(1.1-a),smoothstep(.3,.7,on/all));
    }
  }
  o=vec4(mix(col,a,smoothstep(13.4,14.,t)),1);
}`,
].join('\n');

/** Widest it draws, in pixels. The largest still the page serves is 2600. */
const MOST = 2600;

async function load(src) {
  const img = typeof src === 'string' ? Object.assign(new Image(), { src }) : src;
  await img.decode?.();
  return img;
}

async function program(gl) {
  const prog = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog);
  // To ask for the result is to wait for it, and the page would stand still.
  const { COMPLETION_STATUS_KHR: done } = gl.getExtension('KHR_parallel_shader_compile') ?? {};
  while (done && !gl.isContextLost() && !gl.getProgramParameter(prog, done)) await new Promise((next) => setTimeout(next, 16));
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

function texture(gl, unit, magnify, minify) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, magnify);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minify);
}

/**
 * `picture` and `build` are image URLs or images. The canvas takes its size
 * from CSS and must have the picture's proportions. Null without WebGL2.
 */
export async function createPress(canvas, picture, build) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  const prog = gl && (await program(gl));
  if (!prog) return null;
  const [art, plan] = await Promise.all([load(picture), load(build)]);

  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(prog, name);
  const [res, time] = [at('res'), at('t')];
  gl.uniform1i(at('plan'), 1);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  texture(gl, 1, gl.NEAREST, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, plan);
  texture(gl, 0, gl.LINEAR, gl.LINEAR_MIPMAP_LINEAR);

  const sheet = document.createElement('canvas');
  sheet.width = 0;
  function size() {
    // Whole pixels of the screen, rounded at either edge as the browser rounds
    // the still. Sliding or scaling the plate by a transform changes this by
    // one at most, and that is not worth taking the picture in again for.
    const { left, top } = canvas.getBoundingClientRect();
    const box = getComputedStyle(canvas);
    const ratio = Math.min(window.devicePixelRatio || 1, MOST / parseFloat(box.width));
    const snap = (from, length) => Math.round((from + parseFloat(length)) * ratio) - Math.round(from * ratio);
    const width = snap(left, box.width) || canvas.width;
    const height = snap(top, box.height) || canvas.height;
    if (Math.abs(sheet.width - width) < 2 && Math.abs(sheet.height - height) < 2) return;
    sheet.width = canvas.width = width;
    sheet.height = canvas.height = height;
    const pen = sheet.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(art, 0, 0, width, height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
  }

  return {
    draw(p) {
      size();
      gl.uniform1f(time, Math.min(1, Math.max(0, p)) * SECONDS);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
