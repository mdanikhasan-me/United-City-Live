// One mipmapped sheet for the whole fleet. Leave a gutter around each decal.
function fleetAtlas(){
 const cells={};
 const map=tex(2048,1024,g=>{
  const ink='#101720',trim='#ccd1cd',gold='#ffb52d',cream='#fff1ca';
  const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const grad=(...colors)=>{
   const p=g.createLinearGradient(0,0,0,112);
   colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p
  };
  const tile=(name,c,draw)=>{
   const i=Object.keys(cells).length,x=i%4*256+(i>=32?1024:0),y=i<32?(i>>2)*128:640+((i-32)>>2)*128;
   if(y>=1024)throw Error('Vehicle texture sheet is full');
   cells[name]=[x+8,y+8];g.save();g.translate(x+8,y+8);
   box(c,-8,-8,256,128);
   g.beginPath();g.rect(0,0,240,112);g.clip();draw?.();g.restore()
  };
  const disk=(c,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()};
  const line=(c,w,...points)=>{
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();
   for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.stroke()
  };
  const label=(words,y,size,color=cream)=>{
   g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
   g.font='bold '+size+'px "Nirmala UI","Noto Sans Bengali",Arial,sans-serif';
   g.fillText(words,120,y,224)
  };
  tile('white','#fff');
  tile('paint',grad('#e8e8e8','#fff','#d6d6d6','#b2b2b2','#878787'));
  const sky=grad('#14212b','#314452','#506575','#243441','#131f28','#0e1821');
  function glass(){
   box(ink,0,0,240,9);box(ink,0,104,240,8);
   box('#070d1477',0,75,240,31);
   for(const x of [33,158]){box('#10171e59',x,74,43,24);box('#10171e63',x+7,65,30,18)}
   line('#c6eaff16',26,48,0,5,112);line('#c6eaff12',4,68,0,25,112);
   line('#89949a',2,0,109,240,109)
  }
  tile('glass',sky,glass);
  tile('screen',sky,()=>{
   glass();box('#0c141999',0,0,240,19);
   for(let x of [13,119])line(ink,3,x,102,x+80,87)
  });
  for(const heavy of [false,true])tile(heavy?'steel':'alloy','#17191d',()=>{
   g.translate(120,56);g.scale(240/112,1);
   for(const [r,c] of [[53,'#25282b'],[49,'#1b1e22'],[40,'#101216'],[36,'#9fa9af'],[34,'#d1d6d7'],[31,heavy?'#767f84':'#222935']])disk(c,0,0,r);
   for(let a=0;a<10;a++){
    g.rotate(Math.PI/5);
    if(heavy)disk(ink,0,24,4);
    else{line('#707982',7,0,5,-2,32);line('#e2e6e7',4,0,5,0,33)}
   }
   disk('#525d64',0,0,14);disk('#b4bdc3',0,0,12);disk('#474c54',0,0,6);
   for(let a=0;a<6;a++){g.rotate(Math.PI/3);disk(ink,0,9,1.6)}
  });
  tile('grille',ink,()=>{for(let i=8;i<112;i+=22){box('#53616c',0,i,240,7);box('#89969c',0,i,240,2)}});
  tile('head',grad('#687987','#edf6fa','#a2b8ca','#faf2df'),()=>{
   for(const x of [64,153]){disk('#68747e',x,56,40);disk('#dae4eb',x,56,33);disk('#fffbe5',x,56,21)}
   box('#eb9221',204,0,36,112);box('#ffffffaa',0,83,240,9)
  });
  tile('tail',grad('#8b1119','#fa2d35','#9f0511'),()=>{
   box('#f48619',0,12,240,24);box('#f6ede6',16,48,124,19);
   for(let x=0;x<240;x+=10)box('#57050945',x,0,3,112)
  });
  for(const green of [false,true])tile(green?'permit':'plate',green?'#046243':'#e6e8df',()=>{
   const c=green?'#fff':ink;
   label(green?'ঢাকা মেট্রো':'ঢাকা মেট্রো গ',30,36,c);label(green?'১২-৪৮৩৭':'২৩-৭০১৪',82,46,c)
  });
  tile('route','#101f2a',()=>{label('ঢাকা  •  বাড্ডা',59,58,gold)});
  tile('bus',sky,()=>{
   glass();box(ink,0,0,11,112);box(ink,0,36,240,5);
   box('#364251',12,41,2,62);box(ink,130,38,4,68)
  });
  tile('door',ink,()=>{
   for(const x of [9,125]){
    box(sky,x,6,104,65);box('#253442',x,75,104,28);box(trim,x+9,25,4,57)
   }
   box('#dfab38',0,107,240,5)
  });
  tile('cargo','#164376',()=>{
   for(let x=1;x<240;x+=48){
    box('#2267a9',x+2,10,42,88);box('#1b548a',x+5,17,36,75);
    box('#6c96b7',x,0,2,112);box('#efb134',x+12,85,21,5)
   }
   box('#6998b7',0,3,240,4);box('#0e3454',0,102,240,10)
  });
  tile('tarp',grad('#f6f6f6','#aaa','#d0d0d0','#878787'),()=>{
   for(let x=0;x<250;x+=48){
    line('#2a2b2699',3,x,112,x+23,0,x+48,112);box('#30353588',x+22,0,3,112)
   }
  });
  tile('mesh','#13242a',()=>{
   for(let x=-140;x<360;x+=17)for(let d of [-1,1])line('#708786',1.8,x,0,x+d*112,112);
   box('#152122',117,0,6,112);box('#dba127',0,90,240,4)
  });
  tile('cng','#03633d',()=>{
   label('সি এন জি',28,42);box(gold,0,58,240,4);label('ঢাকা',87,36)
  });
  tile('gate','#194981',()=>{
   label('নিরাপদ দূরত্ব বজায় রাখুন',57,32);
   for(let x=3;x<230;x+=32)for(let y of [6,97])box(x%64<32?gold:'#da3421',x,y,30,8)
  });
  tile('vent','#252d35',()=>{for(let y=4;y<112;y+=9)box('#78828b',0,y,240,3)});
  // Painted lotus rosettes and a river scene on the cycle's backboard.
  function flower(x,y,r){
   g.save();g.translate(x,y);
   for(let i=0;i<8;i++){g.rotate(Math.PI/4);disk('#b50f39',r*.6,0,r*.41);disk('#ff6633',r*.56,0,r*.26)}
   disk(gold,0,0,r*.36);disk(cream,0,0,r*.16);g.restore()
  }
  tile('flowers','#08685b',()=>{for(let x=20;x<240;x+=40){flower(x,56,19);disk(gold,x,12,5);disk(gold,x,100,5)}});
  tile('river',grad('#2992b4','#ffbc4b','#f45829'),()=>{
   disk(cream,120,51,24);box('#23758e',0,62,240,50);
   for(let i=0;i<6;i++)box('#ffc761',94+i*3,63+i*7,53-i*5,2);
   line('#092d4a',7,53,74,76,86,119,86,139,73);
   line('#fff5d2',4,98,81,98,17);line('#c21739',10,89,41,74,66,93,64,93,29);
   for(let x of [20,220])for(let y of [18,58,98])flower(x,y,21);
   for(let y of [3,106])box(gold,0,y,240,3)
  });
  tile('cloth',grad('#999','#fff','#ddd','#868686'),()=>{
   for(let x=10;x<240;x+=31){box('#221c2d66',x,0,4,112);box('#ffffff77',x+5,0,3,112)}
  });
  tile('taxiGlass',sky,()=>{glass();box(ink,0,0,8,112);box(ink,232,0,8,112);line(ink,4,105,104,177,53)});
  tile('stripe','#f9bb2a',()=>{box('#f4ebdb',0,0,240,15);box('#8d261f',0,82,240,20)});
  tile('lotus','#132e51',()=>{
   for(const x of [40,200]){flower(x,56,29);disk(gold,x,12,5);disk(gold,x,100,5)}
   flower(120,56,54);
   for(let y of [2,106])box(gold,0,y,240,4)
  });
  tile('uiu','#ee862d',()=>{
   g.translate(0,-38);g.scale(1,1.7);label('UNITED INTERNATIONAL UNIVERSITY',57,53,'#15212b')
  });
  tile('brtc','#be1923',()=>label('BRTC',57,72,'#ffffff'));
  tile('dash','#cfd8df',()=>{box('#758593',0,69,240,43);box('#e8eef4',0,25,240,18)});
  tile('coachScreen',grad('#0a1c2c','#25517a','#486881','#233e55','#1c3042'),()=>{
   for(const x of [14,90,173]){
    box('#091a2744',x,71,38,31);box('#0b162032',x+4,63,31,15)
   }
   line('#badfff26',26,56,0,16,112);box('#0a141e',0,101,240,11);
   box('#0d151fcc',0,0,240,8);box('#f5e2bf',183,94,12,5)
  });
  tile('coachGlass',grad('#0f1b25','#304051','#435461','#16222c','#0b1419'),()=>{
   for(let x=0;x<240;x+=32){
    box('#09121841',x,72,19,40);box('#10191f4d',x+4,63,14,12)
   }
   for(const x of [0,79,160,238])box('#0d141b',x,0,2,112);
   line('#d8e3ea1c',18,94,0,82,112)
  });
  tile('coachDoor','#9a9893',()=>{
   for(const x of [7,126]){
    box('#282725',x,2,107,67);box('#142330',x+6,4,95,63);
    box('#7d7874',x,71,107,38);box('#aaa8a4',x+5,72,97,36)
   }
   box('#353336',117,0,6,112);box(ink,0,109,240,3)
  });
  tile('uiuFront',grad('#d4dbe3','#acb1ba','#888b92'),()=>{
   label('UIU',51,50,'#11151b');
   for(const [c,y] of [['#ee4915',93],['#dcdfe1',100],['#f45115',107]])line(c,8,-4,y-12,120,y+3,244,y-12)
  });
  for(const honda of [false,true])tile(honda?'honda':'toyota','#182435',()=>{
   const chrome=grad('#ecf4ff','#9aa2a8','#fff','#777f8c');
   g.strokeStyle=chrome;g.lineWidth=8;
   if(honda){
    line(chrome,10,44,18,58,92,182,92,196,18,44,18);
    line(chrome,17,86,21,92,88);line(chrome,17,154,21,148,88);line(chrome,16,87,55,155,55)
   }else for(const [y,w,h] of [[56,98,46],[56,26,42],[35,77,18]]){
    g.beginPath();g.ellipse(120,y,w,h,0,0,Math.PI*2);g.stroke()
   }
  });
  tile('meshGrille','#0a111a',()=>{
   for(let j=0;j<10;j++)for(let x=-9;x<249;x+=22)line('#39444b',2,x,12*j,x+11,12*j+6,x+22,12*j)
  });
  tile('splitRim','#131519',()=>{
   g.translate(120,56);g.scale(240/112,1);
   for(const [r,c] of [[53,'#27292c'],[49,'#17181c'],[39,'#929da3'],[37,'#14181d'],[29,'#3f464c']])disk(c,0,0,r);
   for(let j=0;j<5;j++){
    g.rotate(2*Math.PI/5);
    for(const s of [-1,1]){
     line('#13181c',9,0,4,s*4,21,s*13,34);
     line('#c5d1d8',4,s*2,5,s*6,20,s*13,34)
    }
   }
   disk('#adb6be',0,0,10);disk(ink,0,0,7)
  });
  tile('rearLED',grad('#610615','#ed1926','#97131d','#620823'),()=>{
   line('#ff5359',10,0,22,215,22,237,89,10,89);box('#fadad1',67,39,137,31);box('#d4d5cb',72,44,126,20)
  });
  tile('projector',grad('#202e39','#405264','#0d1822'),()=>{
   for(const x of [50,126,189]){
    disk('#c8d5dd',x,54,31);disk('#334356',x,53,25);disk('#a4c6dc',x,48,18);disk('#fff',x+5,41,8)
   }
   line('#e0f7ff',9,1,83,197,83,235,13)
  });
  tile('cowl',grad('#879098','#d5dde3','#8c979e'),()=>{
   for(let j=0;j<3;j++)for(let x=5;x<240;x+=7)box('#202933',x,13+j*30,4,23)
  });
  tile('badge','#41121d',()=>label('CR-V',58,88,'#e3e6e9'));

  // Continuous artwork for both sides, with the lettering set left to right.
  // At 1008 texels across, even the small crest needs no extra mesh.
  for(const ac of [false,true])for(const sign of [-1,1]){
   const y=8+(ac?320:0)+(sign>0?160:0);
   cells[(ac?'silver':'orange')+sign]=[1032,y,1008,144];
   g.save();g.translate(1032,y);
   const body=g.createLinearGradient(0,0,0,144);
   body.addColorStop(0,ac?'#d4d6dc':'#ed5410');body.addColorStop(.59,ac?'#b4b1af':'#ee5f13');body.addColorStop(1,ac?'#8b8989':'#ae390f');
   box(body,-8,-8,1024,160);
   g.beginPath();g.rect(0,0,1008,144);g.clip();
   g.save();if(sign>0){g.translate(1008,0);g.scale(-1,1)}
   if(ac){
    g.fillStyle='#f05419';g.beginPath();g.moveTo(0,0);g.lineTo(1008,0);g.lineTo(1008,85);g.lineTo(685,85);g.bezierCurveTo(515,66,15,54,0,0);g.fill();
    g.strokeStyle='#ef541a';g.lineWidth=6;g.beginPath();g.moveTo(0,9);g.bezierCurveTo(70,70,530,58,624,144);g.stroke();
    box('#ede8e1',0,83,1008,3);box('#f8f6f2',0,90,1008,2);
    for(const x of [63,163,416,540,643,766]){
     box('#544c4877',x,85,1.4,59);box('#544c48',x+17,106,6,8);box('#e8e4e1',x+18,107,4,5)
    }
    for(const x of [42,430,772,961])box('#ffc477',x,76,12,4)
   }else{
    for(const [c,j] of [['#313637',19],['#ede9ce',9],['#b48623',0]]){
     g.fillStyle=c;g.beginPath();g.moveTo(-2,82+j);g.bezierCurveTo(410,6+j,755,139+j,875,9);
     g.bezierCurveTo(760,143+j,305,27+j,-2,89+j*2);g.fill()
    }
   }
   g.restore();
   g.fillStyle=ac?'#15161a':'#fff6dd';g.textAlign='center';g.textBaseline='middle';
   const cx=ac?(sign>0?693:315):(sign>0?478:530);
   g.font='900 '+(ac?24:16)+'px Arial';g.fillText('UNITED INTERNATIONAL UNIVERSITY',cx,ac?23:24,ac?498:264);
   if(!ac){
    g.font='13px Arial';g.fillText('QUEST FOR EXCELLENCE',cx-49,40,167);
    g.font='11px Arial';g.fillText('www.uiu.ac.bd',cx-94,53,79);
    line('#fff2df',2,cx-175,16,cx-140,16,cx-144,41,cx-158,49,cx-172,41,cx-175,16);
    g.fillText('UIU',cx-158,28,30)
   }
   g.restore()
  }
 });
 map.anisotropy=Math.min(4,map.anisotropy);
 return {map,cells}
}
