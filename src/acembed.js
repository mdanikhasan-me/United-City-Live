// Shared coach body in all seven AC bays. The university fleet stays overnight.
for(const [x,y,a] of [[22.4,-175,102.95],...mapData.opposite]){
 fleet.coach(3)(site('Air conditioned shuttle',x,y,a))
}
finish();
