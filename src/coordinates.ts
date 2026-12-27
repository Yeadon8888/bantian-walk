import type {LatLon} from './geo'

/** Parse only coordinates explicitly present in the pasted text. Never follow a URL. */
export function parseCoordinate(value:string):LatLon|undefined{
 let text=value.trim()
 if(!text||text.length>4096)return
 try{text=decodeURIComponent(text)}catch{return}
 const float='([-+]?\\d{1,3}(?:\\.\\d+)?)'
 const pair=float+'\\s*[,，/ ]\\s*'+float
 const forms=[
  new RegExp('^'+pair+'$'),
  new RegExp('!3d'+float+'!4d'+float+'(?=$|[!&#])'),
  new RegExp('(?:[?&](?:query|q|center|ll)=|@|#map=\\d+(?:\\.\\d+)?/)'+pair+'(?=$|[/?&#, ])')
 ]
 for(const form of forms){
  const pair=text.match(form)
  if(!pair)continue
  const lat=Number(pair[1]),lon=Number(pair[2])
  if(Math.abs(lat)<=84&&Math.abs(lon)<=179.94)return {lat,lon}
 }
}
