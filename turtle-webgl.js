/* Native WebGL skinning for the bundled GLB. No third-party renderer. */
(() => {
  'use strict';
  function create(canvas) {
    const core = globalThis.GuanicoTurtle;
    const bytes = Uint8Array.from(atob(globalThis.GUANICO_TURTLE_GLB), c => c.charCodeAt(0));
    const model = core.parse(bytes.buffer);
    delete globalThis.GUANICO_TURTLE_GLB;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!gl) throw new Error('WebGL is unavailable');
    let program, parts, locations, lost = false;
    function shader(type, source) {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function setup() {
      const vertex = shader(gl.VERTEX_SHADER, `
        precision highp float;
        attribute vec3 aPosition; attribute vec3 aNormal;
        attribute vec4 aJoints; attribute vec4 aWeights;
        uniform mat4 uBones[${model.skin.joints.length}]; uniform mat4 uVP; uniform mat4 uModel;
        varying vec3 vNormal; varying vec3 vPosition;
        void main() {
          mat4 skin = uBones[int(aJoints.x)]*aWeights.x + uBones[int(aJoints.y)]*aWeights.y
            + uBones[int(aJoints.z)]*aWeights.z + uBones[int(aJoints.w)]*aWeights.w;
          vec4 p = uModel * skin * vec4(aPosition, 1.0);
          vPosition = p.xyz; vNormal = mat3(uModel * skin) * aNormal; gl_Position = uVP * p;
        }`);
      const fragment = shader(gl.FRAGMENT_SHADER, `
        precision mediump float; varying vec3 vNormal; varying vec3 vPosition;
        uniform vec3 uColor; uniform vec3 uEye; uniform float uRoughness; uniform float uMetallic;
        void main() {
          vec3 n = normalize(vNormal); if (!gl_FrontFacing) n = -n;
          vec3 v = normalize(uEye - vPosition);
          vec3 l = normalize(vec3(-3.0, 6.0, 4.0)), fill = normalize(vec3(4.0, 3.0, -3.0));
          float diffuse = max(dot(n,l),0.0), dfill = max(dot(n,fill),0.0);
          float fresnel = pow(1.0-max(dot(n,v),0.0),4.0);
          float shine = pow(max(dot(n,normalize(l+v)),0.0),mix(110.0,16.0,uRoughness));
          float shine2 = pow(max(dot(n,normalize(fill+v)),0.0),40.0);
          vec3 specular = mix(vec3(.12),uColor*.9+vec3(.08),uMetallic);
          vec3 color = uColor*(.40 + .72*diffuse + .30*dfill)
            + specular*(shine*1.4+shine2*.5) + vec3(.08,.22,.23)*fresnel;
          gl_FragColor = vec4(pow(max(color,vec3(0.0)),vec3(1.0/2.2)),1.0);
        }`);
      program = gl.createProgram(); gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.deleteShader(vertex); gl.deleteShader(fragment); gl.useProgram(program);
      locations = {};
      for (const name of ['uBones[0]', 'uModel', 'uVP', 'uEye', 'uColor', 'uRoughness', 'uMetallic']) locations[name] = gl.getUniformLocation(program, name);
      const attributes = { POSITION: ['aPosition',3], NORMAL: ['aNormal',3], JOINTS_0: ['aJoints',4], WEIGHTS_0: ['aWeights',4] };
      parts = model.json.meshes[0].primitives.map(p => {
        const buffers = Object.entries(attributes).map(([key,[name,size]]) => {
          const buffer = gl.createBuffer(), data = model.accessors[p.attributes[key]];
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
          return { buffer, size, location: gl.getAttribLocation(program,name),
            type: data instanceof Uint8Array ? gl.UNSIGNED_BYTE : data instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.FLOAT };
        });
        const index = gl.createBuffer(), indices = model.accessors[p.indices];
        if (!(indices instanceof Uint16Array)) throw new Error('Unexpected model index width');
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        return { buffers, index, count: indices.length, material: model.json.materials[p.material].pbrMetallicRoughness };
      });
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0,0,0,0);
      canvas.dataset.renderer = 'native-webgl'; canvas.dataset.animation = 'Swim';
    }
    function draw(time, yaw, elevation, spineRoll = 0, nosePitch = 0) {
      if (lost) return;
      const dpr = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.5 : 2);
      const size = Math.max(1, Math.round(canvas.clientWidth * dpr));
      if (canvas.width !== size || canvas.height !== size) { canvas.width = canvas.height = size; gl.viewport(0,0,size,size); }
      const radius = 7.8, angle = yaw * Math.PI / 180;
      const eye = [radius*Math.cos(elevation)*Math.sin(angle), radius*Math.sin(elevation), radius*Math.cos(elevation)*Math.cos(angle)];
      const vp = core.multiply(core.perspective(.72, 1, .1, 40), core.lookAt(eye, [0,.08,0]));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(program);
      gl.uniformMatrix4fv(locations['uBones[0]'], false, core.pose(model,time));
      const rollMatrix=core.compose([0,0,0],[0,0,Math.sin(spineRoll/2),Math.cos(spineRoll/2)]);
      const pitchMatrix=core.compose([0,0,0],[Math.sin(nosePitch/2),0,0,Math.cos(nosePitch/2)]);
      gl.uniformMatrix4fv(locations.uModel, false, core.multiply(pitchMatrix,rollMatrix));
      canvas.dataset.nosePitch=nosePitch.toFixed(6);
      gl.uniformMatrix4fv(locations.uVP, false, vp); gl.uniform3fv(locations.uEye, eye);
      for (const part of parts) {
        for (const a of part.buffers) {
          gl.bindBuffer(gl.ARRAY_BUFFER,a.buffer); gl.enableVertexAttribArray(a.location);
          gl.vertexAttribPointer(a.location,a.size,a.type,false,0,0);
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.index);
        gl.uniform3fv(locations.uColor,part.material.baseColorFactor.slice(0,3));
        gl.uniform1f(locations.uRoughness,part.material.roughnessFactor ?? .35);
        gl.uniform1f(locations.uMetallic,part.material.metallicFactor ?? 0);
        gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0);
      }
      canvas.dataset.time = time.toFixed(4);
      canvas.dataset.spineRoll = spineRoll.toFixed(6);
      canvas.dataset.frames = String(Number(canvas.dataset.frames || 0) + 1);
    }
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault(); lost = true; canvas.dataset.renderer = 'unavailable';
      canvas.dispatchEvent(new CustomEvent('rendererchange', { bubbles: true }));
    });
    canvas.addEventListener('webglcontextrestored', () => {
      try { setup(); lost = false; } catch { lost = true; canvas.dataset.renderer = 'unavailable'; }
      canvas.dispatchEvent(new CustomEvent('rendererchange', { bubbles: true }));
    });
    setup();
    return { draw, model };
  }
  globalThis.GuanicoTurtleRenderer = { create };
})();
