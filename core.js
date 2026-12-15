function extract(s,year=new Date().getFullYear()){
 const dates=[...s.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})(?:,?\s+(\d{4}))?\b/gi)].map(([,d,m,y])=>{
 const i='january february march april may june july august september october november december'.split(' ').findIndex(x=>[x,x.slice(0,3)].includes(m.toLowerCase()))
 if(i<0||!+d||new Date(y||year,i,+d).getMonth()!=i)return ''
 return [y||year,String(i+1).padStart(2,'0'),d.padStart(2,'0')].join('-')
 }).filter(Boolean)
 const t=s.match(/\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i)
 return {date:dates.length===1?dates[0]:'',time:t?String(+t[1]%12+12*(t[3].toLowerCase()==='pm')).padStart(2,'0')+':'+(t[2]||'00'):''}
}
function revise(old,item){
 return {...item,done:false,history:old?[old,...old.history].map(({history,...entry})=>entry):[]}
}
if(typeof module!='undefined')module.exports={extract,revise}
