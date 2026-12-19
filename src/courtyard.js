// Provide continuous paving between the service lane, shuttle line, ramp and drop-off.
{
 const b=site('Courtyard',19.45,-104.16,12.95);
 const pavers=paint('Court stone',0xbab4a9),red=paint('Entry tiles',0xb3674c);
 b(pavers,-1,-68.5,.041,92,11.58,.094);
 b(pavers,0,-61,.016,90,5.6,.095);
 b(red,1,-53.52,.099,57,5.4,.142);
 // The arrival loop runs between the motorcycle entrance and the far gate.
 b(pavers,-44,-57.58,.032,15.6,9.4,.063);
 b(asphalt,-2.72,-58.38,.067,72.44,5.24,.121);
 b(asphalt,-40.52,-60.48,.047,11.72,9.44,.156);
 b(asphalt,33.12,-60.87,.048,9.31,10.22,.155);
 b(asphalt,35.55,-65.73,.051,4.46,5.55,.132);
 b(cement,1,-55.12,.166,57.21,1.23,.15);
 for(let k=-32;k<=32;k+=2.52)b(chalk,k,-72.69,.115,1.46,.082,.019);
 for(let n of [-20.51,-5.5,9.62,24.74])b(chalk,n,-69.63,.116,.071,4.9,.019);
 for(const x of [-23,-11,13,24]){
  b(chalk,x,-58.3,.141,2.41,.14,.012);
  for(const side of [-1,1])b(chalk,x+.81,-58.3+side*.24,.141,1.05,.15,.012,-side*31)
 }
 for(let i=0;i<7;i++)b(lantern,-27+i*9,-74.6,3.16,.73,.13,.077);
 // Anchor the ends of the upper walk and the drop-off canopy.
 for(let n of [-43.2,-39.4])for(let j of [-1,1])b(grille,-31.68+3.7*j,n,2.11,.093,.131,4.22);
 for(let i=0;i<14;i++)b(pavers,3+i*1.81,-48.88,.25,1.75,.94,.12)

 finish()
}
