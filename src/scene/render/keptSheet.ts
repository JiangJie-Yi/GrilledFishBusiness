/**
 * (item 1833) The programs the kept room (scene/render/keptRoom) is laid with: plain WebGL2, not three's.
 */

/** how many lamps that cast shadows are reckoned with: those with an end to them (the hearth's, the stock room's, the one over the bins, the opening's),
 * then the sun or the moon */
export const CASTS = 5
/** how strong all the lamps are put as the shares of them are taken: so that a dot too bright for the screen isn't cut short in them */
export const DIM = 0.5

/** the most light a share can tell of (a white plate right under the hearth's lamp, all the lamps put at DIM, has some 2.5) */
const FULL = 4
/** three's own way from light to what's shown, its tone curve (ACESFilmicToneMapping) and then sRGB, and back again (the curve's as decor/mirror
 * takes it off); and a share of the light as it's kept, by its root */
const CODES = /* glsl */ `
// (how much light's let in to the curve, three's toneMappingExposure; 0: drawn without one)
uniform float curve;
vec3 light( const in vec3 c ) {
	vec3 l = mix( pow( c * 0.9478672986 + 0.0521327014, vec3( 2.4 ) ), c * 0.0773993808, vec3( lessThanEqual( c, vec3( 0.04045 ) ) ) );
	if ( curve <= 0.0 ) return l;
	const mat3 outBack = mat3( vec3( 0.643038, 0.059269, 0.005962 ), vec3( 0.311187, 0.931436, 0.063929 ), vec3( 0.045775, 0.009295, 0.930118 ) );
	const mat3 inBack = mat3( vec3( 1.764741, -0.147028, -0.036337 ), vec3( -0.675778, 1.160252, -0.162436 ), vec3( -0.088963, -0.013224, 1.198773 ) );
	vec3 y = clamp( outBack * l, 0.0, 0.999 ), a = 1.0 - 0.983729 * y, b = 0.4329510 * y - 0.0245786;
	return inBack * ( ( b + sqrt( b * b + 4.0 * a * ( 0.238081 * y + 0.000090537 ) ) ) / ( 2.0 * a ) ) * ( 0.6 / curve );
}
vec3 shown( const in vec3 c ) {
	vec3 l = c;
	if ( curve > 0.0 ) {
		const mat3 into = mat3( vec3( 0.59719, 0.07600, 0.02840 ), vec3( 0.35458, 0.90834, 0.13383 ), vec3( 0.04823, 0.01566, 0.83777 ) );
		const mat3 outOf = mat3( vec3( 1.60475, -0.10208, -0.00327 ), vec3( -0.53108, 1.10813, -0.07276 ), vec3( -0.07367, -0.00605, 1.07602 ) );
		vec3 v = into * ( c * ( curve / 0.6 ) );
		l = outOf * ( ( v * ( v + 0.0245786 ) - 0.000090537 ) / ( v * ( 0.983729 * v + 0.4329510 ) + 0.238081 ) );
	}
	l = clamp( l, 0.0, 1.0 );
	return mix( pow( l, vec3( 0.41666 ) ) * 1.055 - 0.055, l * 12.92, vec3( lessThanEqual( l, vec3( 0.0031308 ) ) ) );
}
vec3 part( const in vec3 c ) { return c * c * ${FULL.toFixed(1)}; }`

/** parts of the picture, each by its four corners: `where` on the picture it is, from and how big; `at` where in the pages it's kept (all of the room:
 * one part, its pages as big as the picture; a small thing by itself: somewhere in the pages of such ones). A dot of a page and the dot of the picture
 * that's kept there are `off` apart */
const PARTS = /* glsl */ `#version 300 es
layout( location = 0 ) in vec4 where;
layout( location = 1 ) in vec2 at;
// (how many dots the picture is; whether it's drawn to that itself, not to a page)
uniform vec2 size;
uniform bool onto;
flat out ivec2 off;
void main() {
	off = ivec2( where.xy - at );
	gl_Position = vec4( ( ( onto ? where.xy : at ) + vec2( gl_VertexID & 1, gl_VertexID >> 1 ) * where.zw ) / size * 2.0 - 1.0, 0.0, 1.0 );
}`
const OFF = 'flat in ivec2 off;'

/** how much of the casting lamps' light gets to a dot of the kept room (`p` its place in the pages): where it is in the world by its depth (by the first
 * of its samples there's anything at: at the edge of the yard, or of a small thing kept by itself, there's nothing at some), which way it faces by its
 * neighbours' (`find`); then three's own five looks into a lamp's map (shadowmap_pars_fragment's getShadow, turned the same way at each dot). Of the lamps
 * with an end to them (`ofLamps`) that of the first it's within the light of, no two of them lighting one place; the sun's or the moon's by itself
 * (`ofSun`): before the shop by night both that and the lamp over the bins light the ground, each with shadows of its own */
const SHADOWS = (parts: number) => /* glsl */ `
uniform highp sampler2DArray deeps;
uniform mat4 toWorld;
// (how many dots the picture is; where in a dot its samples are)
uniform vec2 size, spots[ ${parts} ];
uniform highp sampler2DShadow ${Array.from({ length: CASTS }, (_, i) => `cast${i}`).join(', ')};
uniform mat4 toMap[ ${CASTS} ];
// (its bias, how far off the face it's looked from, how wide the looks spread in the map; whether there is one, alight)
uniform vec4 how[ ${CASTS} ];
// (where a lamp with an end to it is, how far it gets, 0: on and on)
uniform vec4 from[ ${CASTS - 1} ];
// (where the dot is in the world, which way it faces)
vec3 at, n;
vec3 there( const in vec2 on, const in float d ) {
	vec4 q = toWorld * vec4( ( on + vec2( off ) ) / size * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 );
	return q.xyz / q.w;
}
// (where in the dot that sample is, and how deep)
vec3 first( const in ivec2 p ) {
	for ( int i = 0; i < ${parts}; i ++ ) {
		float d = texelFetch( deeps, ivec3( p, i ), 0 ).r;
		if ( d < 1.0 ) return vec3( spots[ i ], d );
	}
	return vec3( spots[ 0 ], 1.0 );
}
vec3 place( const in ivec2 p ) { vec3 d = first( p ); return there( vec2( p ) + d.xy, d.z ); }
bool within( const in int i ) {
	if ( how[ i ].w <= 0.0 || ( from[ i ].w > 0.0 && distance( at, from[ i ].xyz ) >= from[ i ].w ) ) return false;
	vec4 q = toMap[ i ] * vec4( at, 1.0 );
	if ( q.w <= 0.0 || q.z > q.w ) return false;
	// (its map's as wide as its cone: the round in it)
	vec2 c = q.xy / q.w - 0.5;
	return dot( c, c ) < 0.25;
}
vec2 around( const in int i, const in float phi ) {
	float r = sqrt( ( float( i ) + 0.5 ) / 5.0 ), a = float( i ) * 2.399963229728653 + phi;
	return vec2( cos( a ), sin( a ) ) * r;
}
float looks( highp sampler2DShadow map, const in int i ) {
	vec4 q = toMap[ i ] * vec4( at + n * how[ i ].y, 1.0 );
	vec3 c = q.xyz / q.w;
	c.z += how[ i ].x;
	if ( c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0 ) return 1.0;
	float phi = fract( 52.9829189 * fract( dot( gl_FragCoord.xy + vec2( off ), vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.283185307179586, s = 0.0;
	for ( int k = 0; k < 5; k ++ ) s += textureLod( map, vec3( c.xy + around( k, phi ) * how[ i ].z, c.z ), 0.0 );
	return s * 0.2;
}
void find( const in ivec2 p ) {
	vec3 e = first( p );
	at = there( vec2( p ) + e.xy, e.z );
	// (across it and up it, by whichever neighbour's on the same face)
	vec3 r = place( p + ivec2( 1, 0 ) ) - at, l = at - place( p - ivec2( 1, 0 ) ), u = place( p + ivec2( 0, 1 ) ) - at, d = at - place( p - ivec2( 0, 1 ) );
	vec3 x = dot( r, r ) < dot( l, l ) ? r : l, y = dot( u, u ) < dot( d, d ) ? u : d;
	n = normalize( cross( x, y ) );
	// (three asks at the dot's middle: as far from there along the face; or, if neither neighbour's on it (a wire a dot wide), as far off as it is itself)
	vec2 by = 0.5 - e.xy;
	vec3 m = there( vec2( p ) + 0.5, e.z ) - at;
	at += max( dot( x, x ), dot( y, y ) ) * dot( by, by ) < 64.0 * dot( m, m ) ? x * by.x + y * by.y : m;
}
float ofLamps() {
${Array.from({ length: CASTS - 1 }, (_, i) => `	if ( within( ${i} ) ) return looks( cast${i}, ${i} );`).join('\n')}
	return 1.0;
}
float ofSun() { return how[ ${CASTS - 1} ].w > 0.0 ? looks( cast${CASTS - 1}, ${CASTS - 1} ) : 1.0; }`

/** the kept picture as it is now: with what the lamp that flickers, the one that's turned up and down and the door's daylight give more or less than as it
 * was drawn, and what the shadows on it have come to since */
const NOW = (parts: number) => /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D kept, share, shade, sunny, swing, fade;
// (how much stronger the lamp that flickers is than as the room was drawn, of its strength then; how much further open the door, and further up the lamp
// that's turned up and down, of the way their light was taken by; whether anything casts shadows)
uniform float flame, ajar, dimmed;
uniform bool shadowed;
${OFF}
out vec4 colour;
${CODES}
${SHADOWS(parts)}
void main() {
	ivec2 p = ivec2( gl_FragCoord.xy );
	vec4 k = texelFetch( kept, p, 0 );
	vec3 more = vec3( 0.0 );
	if ( flame != 0.0 ) more += part( texelFetch( share, p, 0 ).rgb ) * flame;
	if ( ajar != 0.0 ) more += part( texelFetch( swing, p, 0 ).rgb ) * ajar;
	if ( dimmed != 0.0 ) more += part( texelFetch( fade, p, 0 ).rgb ) * dimmed;
	if ( shadowed ) {
		vec4 w = texelFetch( shade, p, 0 ), d = texelFetch( sunny, p, 0 );
		bool one = w.rgb != vec3( 0.0 ), other = d.rgb != vec3( 0.0 );
		if ( one || other ) {
			find( p );
			float s = one ? ofLamps() - w.a : 0.0, t = other ? ofSun() - d.a : 0.0;
			// (the same to within what's kept of it: the same shadow)
			if ( abs( s ) > 0.0025 ) more += part( w.rgb ) * s;
			if ( abs( t ) > 0.0025 ) more += part( d.rgb ) * t;
		}
	}
	if ( more == vec3( 0.0 ) ) { colour = k; return; }
	more *= ${(1 / DIM).toFixed(1)};
	vec3 l = light( k.rgb ), a = abs( more );
	// (a colour purer than the screen has, a red label: what it had none of is cut off there, and stays so with a little more or less light on it. A dark
	// one's told from it by how much more that is than what it had)
	float dark = smoothstep( 0.25, 1.0, max( max( a.r, a.g ), a.b ) / max( max( max( l.r, l.g ), l.b ), 0.0001 ) );
	colour = vec4( shown( l + more ) * mix( vec3( greaterThan( k.rgb, vec3( 0.0 ) ) ), vec3( 1.0 ), dark ), k.a );
}`

// The canvas looks at each dot in four places (its samples), and shows the mean of them: at an edge some are of the thing in front, some of what's
// behind it. So that somebody may walk by in between, each is remembered by itself, its colour and its depth, and put back by itself: a shader may ask
// which of them it's at (OES_sample_variables; where that's not to be had, nothing's kept, unless the canvas looks at a dot only once).
const EACH = '#extension GL_OES_sample_variables : require\n'

/** a step of the canvas's depths, the least there is between two: from the overview, 30 m off, some half a millimetre, more than a bottle's label stands
 * off its glass. What's kept of them (drawn with the camera a hair aside, one for each of a dot's samples) is rounded otherwise now and then, a step
 * nearer or further off than the canvas itself had it: how many (`STEPS` at the most each way) is found out as it's kept, and told in the fourth of
 * each sample's colour, by eighths (nothing else is, but where there's nothing) */
export const STEPS = 2
const STEP_OFF = (2 ** -24).toExponential()
/** all of a dot's samples put back: each one's colour, with what the dot as a whole has come to since; each one's depth, the very one the canvas had, so
 * that what's drawn after shows or doesn't as it ever would, in the very same place (a sheen, a line on it) or a step behind (the glass a label's on). One
 * whose depth was further off than was looked for: a step more, so that what's in the same place isn't behind it. `alone`: small things by themselves,
 * over what's there already: only the samples they're in */
const PUT = (parts: number) => /* glsl */ `#version 300 es
${parts > 1 ? EACH : ''}precision highp float;
precision highp int;
uniform sampler2D now, kept;
uniform mediump sampler2DArray ones;
uniform highp sampler2DArray deeps;
uniform bool alone;
${OFF}
out vec4 colour;
void main() {
	ivec2 p = ivec2( gl_FragCoord.xy ) - off;
	float d = texelFetch( deeps, ivec3( p, ${parts > 1 ? 'gl_SampleID' : '0'} ), 0 ).r;
	if ( alone && d >= 1.0 ) discard;
	colour = texelFetch( now, p, 0 );
${parts > 1 ? `	vec4 one = texelFetch( ones, ivec3( p, gl_SampleID ), 0 );
	colour = vec4( colour.rgb + one.rgb - texelFetch( kept, p, 0 ).rgb, one.a );
	// (nothing there: as far as can be)
	if ( d < 1.0 ) { d += ( one.a > 0.9 ? 1.0 : floor( one.a * 8.0 + 0.5 ) - 4.0 ) * ${STEP_OFF}; colour.a = 1.0; }
` : ''}	gl_FragDepth = min( d, 1.0 );
}`
/** how many steps off each of a dot's samples is on the canvas, just as it's been drawn there, from its depth as it's kept: `by` so many, told in its fourth
 * where that's the very one (nothing's put but where the depths are the same) */
const STEP = /* glsl */ `#version 300 es
${EACH}precision highp float;
precision highp int;
uniform highp sampler2DArray deeps;
uniform int by;
${OFF}
out vec4 colour;
void main() {
	float d = texelFetch( deeps, ivec3( ivec2( gl_FragCoord.xy ) - off, gl_SampleID ), 0 ).r;
	if ( d >= 1.0 ) discard;
	colour = vec4( float( by + 4 ) / 8.0 );
	gl_FragDepth = d + float( by ) * ${STEP_OFF};
}`
/** the colour of one of them: the picture with it in it, and with it wiped (`last`: nothing else is left in it). `alone`: small things by themselves, with
 * nothing about them: the colour of those of a dot's samples they're in, the mean of them, and how much of the dot that is */
const SPLIT = (parts: number) => /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D more, less;
uniform highp sampler2DArray deeps;
uniform bool last, alone;
${OFF}
out vec4 colour;
void main() {
	ivec2 p = ivec2( gl_FragCoord.xy ), s = p + off;
	vec4 c = texelFetch( more, s, 0 );
	if ( alone ) {
		float n = 0.0;
		for ( int i = 0; i < ${parts}; i ++ ) if ( texelFetch( deeps, ivec3( p, i ), 0 ).r < 1.0 ) n += ${(1 / parts).toFixed(6)};
		colour = n > 0.0 ? vec4( c.rgb / n, n ) : vec4( 0.0 );
		return;
	}
	if ( ! last ) c -= texelFetch( less, s, 0 );
	colour = c * ${parts.toFixed(1)};
}`
const WIPE = /* glsl */ `#version 300 es
${EACH}precision highp float;
precision highp int;
uniform int which;
out vec4 colour;
void main() {
	if ( gl_SampleID != which ) discard;
	colour = vec4( 0.0 );
}`

/** where in a dot each sample is: a block of 16 dots by 16 for each of them, drawn to in that one alone, each dot with a square a sixteenth of it wide
 * in a place of its own: the one that's lit tells */
export const BLOCK = 16
const DOTS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform vec2 size;
flat out int one;
void main() {
	int q = gl_VertexID / 6, c = gl_VertexID % 6;
	vec2 at = vec2( float( q % ${BLOCK} ), float( ( q / ${BLOCK} ) % ${BLOCK} ) ), corner = vec2( c == 1 || c == 2 || c == 4 ? 0.5 : -0.5, c == 2 || c == 4 || c == 5 ? 0.5 : -0.5 );
	one = q / ${BLOCK ** 2};
	gl_Position = vec4( ( at + vec2( float( ${BLOCK} * one ), 0.0 ) + ( at + corner ) / ${BLOCK.toFixed(1)} ) / size * 2.0 - 1.0, 0.0, 1.0 );
}`
const DOT = /* glsl */ `#version 300 es
${EACH}precision highp float;
precision highp int;
flat in int one;
out vec4 colour;
void main() {
	if ( gl_SampleID != one ) discard;
	colour = vec4( 1.0 );
}`
/** those places (from 0 to 1), by the picture of the blocks (`red` of a dot of it, 0 to 255); null: not one in each */
export function spotsBy(red: (x: number, y: number) => number, parts: number): [number, number][] | null {
  const spots: [number, number][] = []
  for (let k = 0; k < parts; k++) {
    for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) if (red(BLOCK * k + i, j) * parts > 128) spots.push([i / BLOCK, j / BLOCK])
    if (spots.length !== k + 1) return null
  }
  return spots
}

/** how much more light is in one picture than in another (`alone`: of small things by themselves, by how much of each dot they're in: `kept`) */
const APART = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D a, b, kept;
uniform bool alone;
${OFF}
out vec4 colour;
${CODES}
void main() {
	ivec2 p = ivec2( gl_FragCoord.xy ), s = p + off;
	vec3 x = texelFetch( a, s, 0 ).rgb, y = texelFetch( b, s, 0 ).rgb;
	if ( alone ) {
		float n = texelFetch( kept, p, 0 ).a;
		if ( n <= 0.0 ) { colour = vec4( 0.0 ); return; }
		x /= n; y /= n;
	}
	colour = vec4( x == y ? vec3( 0.0 ) : sqrt( clamp( ( light( x ) - light( y ) ) / ${FULL.toFixed(1)}, 0.0, 1.0 ) ), 0.0 );
}`
/** how much of the casting lamps' light gets to each dot just now: the lamps' with an end to them, or the sun's or the moon's (`sun`) */
const REACHED = (parts: number) => /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform bool sun;
${OFF}
out vec4 colour;
${SHADOWS(parts)}
void main() {
	find( ivec2( gl_FragCoord.xy ) );
	colour = vec4( 0.0, 0.0, 0.0, sun ? ofSun() : ofLamps() );
}`

export type Program = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> }
/** (`wipe`, `dots`, `step`: none where the canvas looks at a dot only once) */
export type Programs = { now: Program; put: Program; apart: Program; reached: Program; split: Program; wipe?: Program; dots?: Program; step?: Program }

/** all of them asked for (linked by the browser on its own time); given back, a look at how that went, taken once: null, one of them isn't to be
 * had on this machine */
export function askPrograms(gl: WebGL2RenderingContext): () => Programs | null {
  const ask = (vs: string, fs: string) => {
    const p = gl.createProgram()!
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x) }
    gl.linkProgram(p)
    return p
  }
  const parts = (gl.getParameter(gl.SAMPLES) as number) || 1
  if (parts > 1 && !gl.getExtension('OES_sample_variables')) return () => null
  const asked: Partial<Record<keyof Programs, WebGLProgram>> = { now: ask(PARTS, NOW(parts)), put: ask(PARTS, PUT(parts)), apart: ask(PARTS, APART), reached: ask(PARTS, REACHED(parts)), split: ask(PARTS, SPLIT(parts)),
    ...(parts > 1 ? { wipe: ask(PARTS, WIPE), dots: ask(DOTS, DOT), step: ask(PARTS, STEP) } : {}) }
  let made: Programs | null | undefined
  return () => {
    if (made !== undefined) return made
    const out = {} as Programs
    for (const k of Object.keys(asked) as (keyof Programs)[]) {
      const p = asked[k]!
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.error('[keptRoom] a program not made:', k, (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n'), gl.getProgramInfoLog(p))
        return (made = null)
      }
      const at: Program['at'] = {}
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number; i < n; i++) { const u = gl.getActiveUniform(p, i)!; at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name) }
      out[k] = { p, at }
    }
    return (made = out)
  }
}
