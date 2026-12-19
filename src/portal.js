// Each screen is a single tapered lattice. Segment lengths come from the clipped end points.
{
 const b=site('Masjid screen',-156,95,-6.67);
 const bar=(n1,z1,n2,z2,t=.045,m=brass,e=27.07)=>{
  const d=n2-n1,h=z2-z1;b(m,e,(n2+n1)*.5,(z1+z2)*.5,.092,Math.hypot(d,h)+.013,t,0,unit,0,-Math.atan2(h,d)/rad)
 };
 let pattern;
 function screenPanel(){
  if(pattern)return pattern;
  const t=tex(256,512,(g,w,h)=>{
   g.beginPath();g.moveTo(0,h);g.lineTo(w*.5,0);g.lineTo(w,h);g.clip();
   g.strokeStyle='#ecc384';g.lineWidth=2.12;
   for(let j=0;j<15;j++)for(let i=0;i<7;i++){
    const x=i*43,y=j*36.4;
    g.beginPath();
    for(let k=0;k<=16;k++){
     const a=k*Math.PI/8,r=k%2?11:20;
     g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.83)
    }
    g.closePath();g.stroke();
    g.beginPath();g.rect(x-13.5,y-11.45,27,22.9);g.stroke()
   }
  });
  pattern=SM({map:t,alphaTest:.34,roughness:.51,metalness:.26});
  pattern.name='Gold star screen';return pattern
 }
 for(let s of [-1,1])for(let center of [6.37,10.19]){
  const z=8.96,H=8.21,h=1.68,n=s*center;
  bar(n-h,z,n+h,z,.15);bar(n-h,z,n,z+H,.116);bar(n+h,z,n,z+H,.116);
  // Clip a repeated eight-point star grille to the taper.
  const mesh=screenPanel();
  b(mesh,27.09,n,z+H/2,3.37,.052,H,-90)
 }
 for(let s of [-1,1])for(let n of [4.38,8.3,12.24])bar(s*n,2.08,s*n,18.34,.156,bronze,27.1);
 for(let n of [-4.22,4.22])bar(n,2.14,n,17.93,.187,grille,27.22);
 const slab=paint('Basalt panel',0x393941,.54);
 const reveal=paint('Portal stone',0x847770,.7);
 b(slab,28.69,0,21.2,.12,26.35,5.07);
 for(let n=-11.5;n<=11.6;n+=1.43){
  b(oil,28.8,n,21.35,.12,.47,2.53);
  b(reveal,28.88,n,21.35,.07,.25,2.45)
 }
 b(reveal,28.83,0,23.82,.37,40.8,.19);
 b(slab,27.45,0,18.51,2.66,26.32,.29);
 for(let side of [-1,1]){
  b(bronze,27.54,side*12.81,10.1,2.27,.38,16.74);
  b(brass,28.71,side*12.74,10.1,.09,.082,16.72);
  for(let n of [4.34,8.29,12.26]){
   b(reveal,27.32,side*n,10.08,.21,.21,16.2);
   b(grille,27.34,side*n,8.23,.76,.53,.33)
  }
 }
 b(precast,26.97,0,12.82,.87,8.56,.23);
 for(let n=-3.8;n<4;n+=.55)b(edge,27.92,n,12.65,1.65,.085,.12);
 for(let s of [-1,1]){
  for(let r=0;r<10;r++)for(let j=0;j<4;j++){
   b(slab,28.696,s*(13.975+j*1.76),3.12+r*2.136,.076,1.742,2.115)
  }
  b(brass,28.84,16.5*s,18.25,.05,.093,2.15)
 }
 for(let j=0;j<3;j++){
  bar(15.41+j*.65,17.32,15.705+j*.65,18.96,.122,brass,28.86);
  bar(15.705+j*.65,18.96,16+j*.65,17.32,.122,brass,28.86)
 }
 for(let j=0;j<24;j++){
  const a=j*15*rad;b(limestone,-3+12.59*Math.cos(a),12.59*Math.sin(a),28.23,.36,.53,2.76,15*j)
 }
 finish()
}
