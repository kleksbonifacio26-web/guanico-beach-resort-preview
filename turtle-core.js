/* Native glTF subset for the preserved Guánico rig. No runtime dependencies. */
(() => {
  'use strict';
  const identity = () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  function multiply(a, b) {
    const out = new Float32Array(16);
    for (let c=0;c<4;c++) for (let r=0;r<4;r++)
      for (let k=0;k<4;k++) out[c*4+r] += a[k*4+r]*b[c*4+k];
    return out;
  }
  function compose(t=[0,0,0], q=[0,0,0,1], s=[1,1,1]) {
    const [x,y,z,w]=q, xx=x*x, yy=y*y, zz=z*z;
    return new Float32Array([
      (1-2*(yy+zz))*s[0],2*(x*y+w*z)*s[0],2*(x*z-w*y)*s[0],0,
      2*(x*y-w*z)*s[1],(1-2*(xx+zz))*s[1],2*(y*z+w*x)*s[1],0,
      2*(x*z+w*y)*s[2],2*(y*z-w*x)*s[2],(1-2*(xx+yy))*s[2],0,
      ...t,1
    ]);
  }
  function slerp(a,b,t) {
    let dot=a.reduce((sum,v,i)=>sum+v*b[i],0), sign=dot<0?-1:1;
    dot=Math.min(1,Math.abs(dot));
    let aWeight=1-t,bWeight=t;
    if(dot<.9995){const theta=Math.acos(dot),sin=Math.sin(theta);aWeight=Math.sin((1-t)*theta)/sin;bWeight=Math.sin(t*theta)/sin;}
    const q=a.map((v,i)=>v*aWeight+b[i]*bWeight*sign),norm=Math.hypot(...q);
    return q.map(v=>v/norm);
  }
  function parse(buffer) {
    const view=new DataView(buffer);
    if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength)throw new Error('Invalid GLB');
    let json,bin;
    for(let pos=12;pos<buffer.byteLength;){const size=view.getUint32(pos,true),type=view.getUint32(pos+4,true);pos+=8;
      if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,pos,size)));
      if(type===0x004e4942)bin=buffer.slice(pos,pos+size);pos+=size;
    }
    if(!json||!bin||json.buffers.some(b=>b.uri)||json.textures?.length)throw new Error('Unsupported model payload');
    const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
    const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
    const accessors=json.accessors.map(a=>{
      const b=json.bufferViews[a.bufferView],Type=types[a.componentType],width=widths[a.type];
      if(!Type||!width||a.sparse||a.normalized||b.byteStride)throw new Error('Unsupported accessor');
      return new Type(bin,(b.byteOffset||0)+(a.byteOffset||0),a.count*width);
    });
    const skin=json.skins[0],meshNode=json.nodes.find(n=>n.mesh===0);
    if(json.skins.length!==1||meshNode.matrix||meshNode.translation||meshNode.rotation||meshNode.scale)throw new Error('Unsupported mesh transform');
    const animation=json.animations.find(a=>a.name==='Swim');
    if(!animation||animation.samplers.some(s=>!['STEP','LINEAR'].includes(s.interpolation||'LINEAR')))throw new Error('Unsupported animation');
    const duration=Math.max(...animation.samplers.map(s=>accessors[s.input].at(-1)));
    const parents=new Int32Array(json.nodes.length).fill(-1);
    json.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parents[c]=i));
    return {json,accessors,skin,animation,duration,parents};
  }
  function pose(model,time) {
    const {json,accessors,animation,parents,skin,duration}=model;
    const nodes=json.nodes.map(n=>({translation:n.translation||[0,0,0],rotation:n.rotation||[0,0,0,1],scale:n.scale||[1,1,1]}));
    time=((time%duration)+duration)%duration;
    for(const channel of animation.channels){
      const sampler=animation.samplers[channel.sampler],times=accessors[sampler.input],values=accessors[sampler.output];
      let i=0;while(i<times.length-2&&times[i+1]<=time)i++;
      const width=channel.target.path==='rotation'?4:3,last=Math.min(i+1,times.length-1);
      const a=Array.from(values.slice(i*width,(i+1)*width)),b=Array.from(values.slice(last*width,(last+1)*width));
      const factor=sampler.interpolation==='STEP'?0:Math.max(0,Math.min(1,(time-times[i])/(times[last]-times[i]||1)));
      nodes[channel.target.node][channel.target.path]=width===4?slerp(a,b,factor):a.map((v,k)=>v+(b[k]-v)*factor);
    }
    const worlds=[];
    function world(i){if(worlds[i])return worlds[i];const n=nodes[i],local=json.nodes[i].matrix||compose(n.translation,n.rotation,n.scale);return worlds[i]=parents[i]<0?local:multiply(world(parents[i]),local);}
    const inverse=accessors[skin.inverseBindMatrices],bones=new Float32Array(skin.joints.length*16);
    skin.joints.forEach((joint,i)=>bones.set(multiply(world(joint),inverse.subarray(i*16,i*16+16)),i*16));
    return bones;
  }
  function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);}
  function lookAt(eye,target){
    const norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);};
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const z=norm(eye.map((v,i)=>v-target[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);
    const dot=a=>-a.reduce((sum,v,i)=>sum+v*eye[i],0);
    return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,dot(x),dot(y),dot(z),1]);
  }
  globalThis.GuanicoTurtle={identity,multiply,compose,slerp,parse,pose,perspective,lookAt};
})();
