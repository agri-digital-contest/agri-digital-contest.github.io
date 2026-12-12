import {render} from './build.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {published:p}=JSON.parse(readFileSync('data/site.json'))
const y=Object.keys(p).reverse().find(y=>p[y].topSchools?.some(s=>s.awardId))
for(const slot of p[y].topSchools){
 const a=Object.values(p).flatMap(e=>e.awards||[]).find(a=>a.id===slot.awardId)
 const before=a.title
 a.title='検証校123'
 const out=render(p)
 for(const file of ['contest.html','contest-info.html','content-awards.json','photo-prototype.js'])assert(out[file].includes(a.title),file)
 a.title=before
}
const copy=structuredClone(p)
copy[y].topSchools[0].awardId='missing'
assert.throws(()=>render(copy))
console.log('All three featured records resolve across home, list and details')
