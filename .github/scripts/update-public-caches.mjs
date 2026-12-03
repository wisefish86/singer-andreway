import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const base = 'https://script.google.com/macros/s/AKfycbzCtHUBRaC3c_Tovx6We58tVElMRn1w6FUkcLCdNZAVhDyLnVj8hut-_gKTXgov086tlg/exec';
const root = process.cwd();
function publicTitleParts(value) {
  // The publishable prefix is "Venue, HH:MM–HH:MM". Never copy its suffix.
  const text = String(value || '').trim();
  const match = /^([^,;\r\n]+),\s*([01]?\d|2[0-3]):([0-5]\d)\s*[-–—]\s*([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/u.exec(text);
  if (!match) return null;
  const venue = match[1].trim();
  if (!venue || /(?:\d\s*(?:[кk](?![\p{L}])|тыс|руб|₽)|[₽$€]|\b(?:fee|payout)\b|гонорар|оплата)/iu.test(venue)) return null;
  const pad = hour => hour.padStart(2, '0');
  return {venue, from: pad(match[2]) + ':' + match[3], to: pad(match[4]) + ':' + match[5]};
}
function publicTitle(value) {
  const part = publicTitleParts(value);
  return part ? part.venue + ', ' + part.from + '–' + part.to : '';
}

const safeFile = name => typeof name === 'string' &&
  name.length > 0 && name.length < 241 && !/[\\/<>"|?*]/.test(name) && !name.includes('..');
function publicAfishaLink(value) {
  const url = typeof value === 'string' ? value.trim() : '';
  return url.length <= 1000 &&
    /^https?:\/\/(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?(?::\d{1,5})?(?:[/?#][^\s<>"'\\\x00-\x1f\x7f]*)?$/iu.test(url)
    ? url : '';
}

async function get(kind) {
  const url = base+'?kind='+kind+'&v='+Date.now();
  const result = await fetch(url,{signal:AbortSignal.timeout(70000),redirect:'follow',headers:{accept:'application/json'}});
  if (!result.ok) throw Error(kind+' returned HTTP '+result.status);
  const json = await result.json();
  if (!json || typeof json !== 'object') throw Error('Invalid '+kind+' payload');
  return json;
}
async function save(path, data) {
  const contents = JSON.stringify(data, null, 2)+'\n';
  await mkdir(join(root,'public','data'),{recursive:true});
  await writeFile(join(root,'public','data',path),contents);
}
const [events,media] = await Promise.all([get('events'),get('media')]);
if (!Array.isArray(events.events) || !Array.isArray(media.videos) || !Array.isArray(media.photos)) throw Error('Missing public arrays');
const allowed = (list,kind) => list.filter(row => safeFile(row.file)
  && (kind==='videos'?/\.(mp4|webm)$/i:/\.(jpe?g|png|webp|avif)$/i).test(row.file))
  .map(row => ({
    title:String(row.title||'').slice(0,120),
    file:row.file,
    description:String(row.description||'').slice(0,280),
    cover:kind==='videos' && safeFile(row.cover)?row.cover:''
  }));
const catalog={videos:allowed(media.videos,'videos'),photos:allowed(media.photos,'photos')};
const list=events.events.filter(e => Number.isFinite(Date.parse(e.start)) && Number.isFinite(Date.parse(e.end)))
  .map(e=>({
    title:publicTitle(e.title),
    start:e.start, end:e.end,
    location:String(e.location||'').slice(0,320),
    ...(publicAfishaLink(e.website) ? {website:publicAfishaLink(e.website)} : {}),
    ...(publicAfishaLink(e.bookingUrl) ? {bookingUrl:publicAfishaLink(e.bookingUrl)} : {})
  }))
  .filter(e=>e.title)
  .sort((a,b)=>a.start.localeCompare(b.start));
await save('afisha.public.json',{events:list});
await writeFile(join(root,'public','media-catalog.json'),JSON.stringify(catalog,null,2)+'\n');
console.log('Updated public snapshots:',list.length,'events;',catalog.videos.length,'videos;',catalog.photos.length,'photos');
