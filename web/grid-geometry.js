/* NetLab: stable logical coordinates, viewport-filling grid and reversible projection. */
const NetLabGrid=(()=>{
 function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
 function axis(view,base,zoom,points,padding){
  const scale=base*zoom/100, span=view/scale, margin=padding/scale;
  let min=Math.min(0,50-span/2,...points.map(p=>p-margin));
  let max=Math.max(100,50+span/2,...points.map(p=>p+margin));
  // Outward rounding keeps every viewport pixel inside the actual board.
  const extent=Math.max(view,Math.ceil((max-min)*scale));
  max=min+extent/scale;
  return {min,max,span:max-min,scale,extent};
 }
 function geometry(width,height,zoom,devices=[]){
  width=Math.max(1,width);height=Math.max(1,height);zoom=clamp(Number(zoom)||1,.35,3);
  // The entire equipment card is projected at the same scale as the topology.
  const nodeWidth=111*zoom,nodeHeight=88*zoom;
  const points=devices.filter(d=>Number.isFinite(d.x)&&Number.isFinite(d.y));
  const x=axis(width,Math.max(660,width),zoom,points.map(d=>d.x),nodeWidth/2+10);
  const y=axis(height,Math.max(390,height),zoom,points.map(d=>d.y),nodeHeight/2+10);
  return {x,y,width:x.extent,height:y.extent,nodeWidth,nodeHeight,nodeScale:zoom,zoom};
 }
 function project(g,p){return {x:(p.x-g.x.min)/g.x.span*100,y:(p.y-g.y.min)/g.y.span*100};}
 function unproject(g,p){return {x:g.x.min+p.x*g.x.span/100,y:g.y.min+p.y*g.y.span/100};}
 function clampPosition(g,p,padX=0,padY=0){
  const px=Math.min(g.x.span/2,padX/g.x.scale),py=Math.min(g.y.span/2,padY/g.y.scale);
  return {x:clamp(p.x,g.x.min+px,g.x.max-px),y:clamp(p.y,g.y.min+py,g.y.max-py)};
 }
 function fitZoom(width,height,devices){
  // Use the same geometry as the renderer, including node margins and off-grid nodes.
  // Pick the largest integer-percent zoom that fits, or the minimum if panning is needed.
  for(let pct=100;pct>=35;pct--){
   const g=geometry(width,height,pct/100,devices);
   if(g.width<=Math.ceil(width)&&g.height<=Math.ceil(height))return pct/100;
  }
  return .35;
 }
 function suggestedPosition(g,visible,devices){
  // Sample the visible viewport, independently of any original 0–100 rectangle.
  // Maximise clearance measured in rendered pixels (not distorted world units).
  const sx=g.x.scale,sy=g.y.scale;
  const l=visible.left,r=visible.right,t=visible.top,b=visible.bottom;
  const insetX=Math.min((r-l)/2,(g.nodeWidth/2+4)/sx),insetY=Math.min((b-t)/2,(g.nodeHeight/2+4)/sy);
  const left=l+insetX,right=r-insetX,top=t+insetY,bottom=b-insetY;
  let best=null,bestScore=-Infinity;
  for(let j=0;j<7;j++)for(let i=0;i<9;i++){
   const candidate=clampPosition(g,{x:left+(right-left)*(i+.5)/9,y:top+(bottom-top)*(j+.5)/7},g.nodeWidth/2+4,g.nodeHeight/2+4);
   let edge=Math.min((candidate.x-l)*sx,(r-candidate.x)*sx,(candidate.y-t)*sy,(b-candidate.y)*sy);
   if(edge<0)continue;
   const nearest=devices.length?Math.min(...devices.map(d=>Math.hypot((candidate.x-d.x)*sx,(candidate.y-d.y)*sy))):Infinity;
   const center=Math.hypot((candidate.x-(l+r)/2)*sx,(candidate.y-(t+b)/2)*sy);
   const score=Math.min(nearest,edge*1.8+40)-center*.035;
   if(score>bestScore){best=candidate;bestScore=score;}
  }
  return best||clampPosition(g,{x:(l+r)/2,y:(t+b)/2},g.nodeWidth/2+4,g.nodeHeight/2+4);
 }
 return {geometry,project,unproject,clampPosition,fitZoom,suggestedPosition};
})();
