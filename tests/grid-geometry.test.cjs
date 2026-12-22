const fs=require('fs'),vm=require('vm');
const code=fs.readFileSync('web/grid-geometry.js','utf8')+String.raw`
function check(ok,label){if(!ok)throw Error(label)}
const entries=[{x:16,y:18},{x:85,y:82}];
for(const [w,h] of [[444,264],[360,330],[782,475],[1363,936]]){
 for(const z of [.35,.5,.72,1,1.7,3]){
  const g=NetLabGrid.geometry(w,h,z,entries);
  check(g.width>=w&&g.height>=h,'Grid must cover viewport '+[w,h,z]);
  check(Math.abs(g.nodeWidth-111*z)<1e-8&&Math.abs(g.nodeHeight-88*z)<1e-8,'Cards scale proportionally '+z);
  const inner={x:g.x.min+g.x.span*.12,y:g.y.min+g.y.span*.82};
  const restored=NetLabGrid.unproject(g,NetLabGrid.project(g,inner));
  check(Math.abs(restored.x-inner.x)<1e-8&&Math.abs(restored.y-inner.y)<1e-8,'Coordinate roundtrip');
  const placed=NetLabGrid.clampPosition(g,inner,g.nodeWidth/2+2,g.nodeHeight/2+2);
  const zoomed=NetLabGrid.geometry(w,h,3,[...entries,placed]);
  const p=NetLabGrid.project(zoomed,placed);
  check(p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100,'Equipment remains in world after zoom');
 }
}
const small=NetLabGrid.geometry(444,264,.35,entries);
check(small.x.min<0&&small.x.max>100&&small.y.min<0&&small.y.max>100,'Zoom out reveals new logical surface');
const far=NetLabGrid.unproject(small,{x:8,y:12});
check(far.x<0&&far.y<0,'Formerly inactive corner accepts world coordinates');
const saved=JSON.parse(JSON.stringify(far));
const expanded=NetLabGrid.geometry(444,264,1,[...entries,saved]);
const back=NetLabGrid.project(expanded,saved);
check(back.x>0&&back.x<100&&back.y>0&&back.y<100,'Saved corner node survives zoom and restore');
let visible={left:small.x.min,right:small.x.max,top:small.y.min,bottom:small.y.max};
let next=NetLabGrid.suggestedPosition(small,visible,entries);
check(next.x>=visible.left&&next.x<=visible.right&&next.y>=visible.top&&next.y<=visible.bottom,'Auto placement inside visible grid');
check((next.x-visible.left)*small.x.scale>=small.nodeWidth/2&&(visible.right-next.x)*small.x.scale>=small.nodeWidth/2&&(next.y-visible.top)*small.y.scale>=small.nodeHeight/2&&(visible.bottom-next.y)*small.y.scale>=small.nodeHeight/2,'New card fits completely inside the visible grid');
check(NetLabGrid.fitZoom(444,264,[...entries,saved])>=.35,'Fit bounded');
console.log('PASS: full grid at 24 viewport/zoom combinations; new corner placement, proportional equipment size, round-trip world coordinates, fit and restored positions');
`;
vm.runInNewContext(code,{console});
