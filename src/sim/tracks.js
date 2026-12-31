// Original routes, drawn from the character of real places. Lengths, widths
// and gradients follow what is normal for each kind of road.
const S=(l,g)=>['S',l,g],L=(a,r,g)=>['L',a,r,g],R=(a,r,g)=>['R',a,r,g]
// Alternating hairpins climbing a slope.
function stack(n,first,straight,r,g,a=158){
  const o=[]
  for(let i=0;i<n;i++){
    const f=(first>0)===(i%2===0)?L:R,q=typeof straight==='function'?straight(i):straight
    o.push(f(a,r,g*.55),S(q,g))
  }
  return o
}
export const types={road:'Point-to-point road',circuit:'Circuit',street:'Street circuit',endurance:'Endurance circuit',drag:'Drag strip',speed:'Top-speed run'}
export const tracks=[
{id:'tokyo',name:'Tokyo Bay Climb',place:'Tokyo, Japan',lat:35.6,lon:139.8,type:'road',theme:'tokyo',time:22.5,width:11.4,run:.7,barrier:'concrete',
 surface:'Sealed expressway, dry',safety:'Continuous concrete barrier, lit throughout, 3.8 m lanes',
 about:'Elevated expressway at night, from the bay-side docks up through the towers to the hill districts. Fast, wide sweepers and one spiral ramp.',
 segs:[S(320,0),R(38,260,1),S(420,3),L(62,210,4),S(260,3.5),R(70,180,4),S(520,1),L(48,320,0),S(380,-2),L(95,140,-1.5),S(300,2),R(120,120,4.5),S(240,4),R(60,170,4),S(620,1.5),L(80,190,2.5),S(340,0),L(55,240,-1),S(460,2),R(88,160,4),S(280,3),L(70,200,3),S(520,1.5),R(35,300,1),S(420,0)]},
{id:'akagane',name:'Akagane Pass',place:'Gunma, Japan',lat:36.5,lon:138.9,type:'road',theme:'cedar',time:17.2,width:7.2,run:.9,barrier:'armco',
 surface:'Smooth mountain asphalt',safety:'Double guardrail on the drop side, chevrons at every hairpin',
 about:'A cedar-lined touge with a famous run of five linked hairpins. Short straights, constant rhythm.',
 segs:[S(220,2),R(42,75,5),S(130,6),L(66,55,6),S(170,7),R(85,42,6),S(110,7),L(48,80,6),S(210,6),R(40,60,6),...stack(5,1,75,17,8,160),S(160,6),R(72,50,6),S(140,7),L(98,38,6),S(190,6),R(56,70,6),S(230,5),L(74,46,6),S(120,7),R(110,30,6),S(180,6),L(60,64,5),S(150,6),R(35,110,5),S(260,3),L(52,70,3),S(240,0)]},
{id:'sarre',name:'Sarre 24',place:'Pays de la Loire, France',lat:47.95,lon:.2,type:'endurance',theme:'plains',time:16,width:12.5,run:7,barrier:'armco',pit:true,
 surface:'Part permanent circuit, part public road',safety:'Gravel and grass run-off, triple-height armco, two chicanes on the long straight',
 about:'Endurance circuit with a 5 km straight broken by two chicanes. Race it through a compressed day and night with fuel and tyre stops.',
 len:13180,r:60,elev:[[0,0],[.06,9],[.12,2],[.3,-6],[.5,-4],[.62,-8],[.75,2],[.9,4]],
 pts:[[0,0],[0,-16],[1,-34],[6,-50],[17,-58],[28,-55],[38,-60],[48,-70],[62,-73],[74,-64],[84,-44],[100,-12],[112,12],[117,22],[116,30],[122,38],[136,66],[150,94],[154,104],[162,109],[168,119],[182,147],[194,171],[196,184,42],[186,189,45],[172,183],[150,168],[126,160],[108,158],[97,150],[86,148,38],[79,140,40],[76,124],[70,104],[62,92],[50,86],[43,74],[32,68],[25,56],[14,48],[9,38],[2,30],[0,16]]},
{id:'nilgiri',name:'Nilgiri Thirty-Six',place:'Tamil Nadu, India',lat:11.45,lon:76.65,type:'road',theme:'nilgiri',time:8.5,width:6.8,run:.8,barrier:'parapet',
 surface:'Ghat road asphalt with patched sections',safety:'Black-and-white painted parapet stones, widened hairpins, hairpin number boards',
 about:'Thirty-six numbered hairpins up through eucalyptus and tea. First and second gear work, with steep gradients. The hardest descent in the game.',
 segs:[S(200,2),R(30,60,5),S(120,7),...stack(12,1,i=>78+i%3*22,14.5,9,157),S(160,7),R(40,55,6),S(110,8),L(60,40,7),S(90,8),...stack(12,1,i=>95-i%2*18,14.5,9,158),S(180,6),L(45,60,6),S(130,8),R(70,42,7),S(100,7),...stack(12,-1,i=>84+i%4*12,14.5,8.5,157),S(150,6),R(38,70,4),S(240,1)]},
{id:'araku',name:'Araku Ghat',place:'Andhra Pradesh, India',lat:18.25,lon:83.0,type:'road',theme:'ghat',time:7,width:7.4,run:1.1,barrier:'parapet',
 surface:'Two-lane state highway, damp in the shade',safety:'Painted parapets on the valley side, convex-corner sight lines, marked centre line',grip:.95,
 about:'Eastern Ghats road from the plains to the coffee slopes. Flowing third-gear bends, short bridges and a handful of tight hairpins.',
 segs:[S(300,1),L(35,140,3),S(220,4),R(58,90,5),S(260,5),L(82,65,5),S(180,6),R(46,110,5),S(320,4),R(64,70,5),S(150,6),L(120,34,5),S(210,6),R(95,45,5),S(170,6),L(40,130,5),S(380,4),L(72,60,5),S(160,6),R(140,24,5),S(190,6),L(134,24,5),S(240,5),R(50,95,5),S(300,4),L(66,80,5),S(210,5),R(88,52,5),S(170,6),L(102,40,5),S(260,5),R(44,120,4),S(340,4),R(58,85,5),S(200,5),L(76,58,5),S(280,3),L(30,180,2),S(260,2),R(62,75,3),S(320,0)]},
{id:'ladakh',name:'Changla High Road',place:'Ladakh, India',lat:34.05,lon:77.93,type:'road',theme:'ladakh',time:10,width:7,run:1.3,barrier:'stones',rho:.6,
 surface:'Cold, dusty asphalt',safety:'Whitewashed edge stones, wide passing bays, gentle hairpin radii',grip:.9,
 about:'A pass above 5,000 m. Thin air costs naturally aspirated engines about 40% of their power; electric cars lose nothing.',
 segs:[S(340,2),R(40,150,4),S(420,5),L(70,85,6),S(260,6),...stack(4,1,210,22,6.5,155),S(320,5),R(52,110,5),S(380,5),L(38,160,5),S(260,6),...stack(4,-1,180,22,6.5,156),S(300,5),L(64,95,5),S(410,4),R(76,80,5),S(240,5),L(48,130,3),S(420,0)]},
{id:'deccan',name:'Deccan International',place:'Uttar Pradesh, India',lat:28.35,lon:77.53,type:'circuit',theme:'dust',time:15.5,width:14,run:9,barrier:'armco',
 surface:'Grade-one race asphalt, dusty off line',safety:'Asphalt and gravel run-off, tyre-backed barriers, 14 m minimum width',
 about:'Modern grand-prix circuit: a 1.1 km back straight, a banked right-hander that seems never to end, and 20 m of elevation change.',
 len:5120,r:38,elev:[[0,0],[.1,4],[.16,17],[.22,10],[.42,-3],[.55,2],[.68,14],[.8,6],[.92,-2]],
 pts:[[0,0],[-14,1],[-28,2],[-37,0],[-40,-7],[-36,-13],[-28,-15],[-25,-21],[-30,-27],[-27,-32],[-14,-33],[6,-32],[28,-31],[50,-30],[56,-26],[54,-19],[46,-16],[42,-11],[46,-6],[53,-5],[58,0],[57,8],[50,14],[40,14],[34,9],[28,10],[24,17],[17,18],[14,12],[17,6],[13,0]]},
{id:'coromandel',name:'Coromandel Circuit',place:'Tamil Nadu, India',lat:12.98,lon:79.99,type:'circuit',theme:'coast',time:9.5,width:11,run:6,barrier:'armco',
 surface:'Abrasive club-circuit asphalt',safety:'Sand traps, tyre walls, 11 m width',
 about:'Flat, flowing national circuit near the coast. The home of Indian bike racing, with quick direction changes.',
 len:3720,r:42,elev:[[0,0],[.3,2],[.6,-1],[.8,1]],
 pts:[[0,0],[16,0],[32,-1],[42,-6],[43,-15],[36,-20],[27,-17],[20,-21],[21,-30],[14,-36],[2,-35],[-6,-28],[-13,-30],[-21,-37],[-32,-35],[-37,-26],[-32,-17],[-36,-8],[-30,-1],[-16,0]]},
{id:'hussain',name:'Hyderabad Lakeside',place:'Telangana, India',lat:17.42,lon:78.47,type:'street',theme:'city',time:17.8,width:10.5,run:1,barrier:'concrete',grip:.96,
 surface:'City asphalt, painted lines and light bumps',safety:'Concrete walls with debris fencing, two chicanes, street-legal kerbs',
 about:'Temporary street circuit around the lake at dusk. Ninety-degree corners, walls close by, one long lakeside blast.',
 len:2830,r:20,elev:[[0,0],[.25,3],[.5,5],[.75,1]],
 pts:[[0,0],[14,0],[28,1],[36,4],[37,12],[32,17],[34,25],[31,31],[22,32],[14,29],[8,33],[-2,34],[-12,33],[-17,28],[-15,20],[-20,14],[-28,13],[-32,7],[-28,1],[-14,0]]},
{id:'quarter',name:'Quarter Mile International',place:'Texas, USA',lat:31.8,lon:-97.1,type:'drag',theme:'prairie',time:19.2,width:18,run:2,barrier:'concrete',dist:402.336,
 surface:'Prepared concrete with traction compound',safety:'Walled lanes, 1 km shutdown area, sand trap',grip:1.12,
 about:'Two lanes, a countdown tree and 402 metres. Reaction time counts, jumping the green does not.',segs:[S(1500,0)]},
{id:'aerodrome',name:'Aerodrome 1000',place:'Lincolnshire, England',lat:53.1,lon:-.5,type:'drag',theme:'fens',time:12,width:24,run:8,barrier:'none',dist:1000,
 surface:'Grooved runway concrete',safety:'40 m of paved width, 1.9 km stopping distance',
 about:'A standing kilometre on a retired runway. Long enough for hypercars to pass 350 km/h.',segs:[S(3000,0)]},
{id:'rann',name:'Rann Salt Speedway',place:'Gujarat, India',lat:23.9,lon:69.7,type:'speed',theme:'salt',time:16.5,width:34,run:100,barrier:'none',grip:.82,
 surface:'Graded, compacted salt',safety:'Unobstructed for 100 m each side, 3 km braking zone',
 about:'Eleven dead-straight kilometres of white salt. Loose underfoot, so feed the power in gently.',segs:[S(11500,0)],dist:8400},
{id:'saxony',name:'Saxony Velocity Straight',place:'Lower Saxony, Germany',lat:52.6,lon:10.7,type:'speed',theme:'heath',time:11,width:15,run:5,barrier:'armco',
 surface:'High-speed test asphalt',safety:'Three lanes, double armco, 2.2 km braking zone',
 about:'Closed test road with a single flat-out kink. The best place to find a true top speed.',segs:[S(4200,0),R(5,3600,0),S(4300,0)],dist:6500},
{id:'eifel',name:'Eifel Forest Ring',place:'Rhineland-Palatinate, Germany',lat:50.35,lon:6.95,type:'circuit',theme:'pine',time:9,width:9.4,run:2.6,barrier:'armco',
 surface:'Bumpy, old-school asphalt',safety:'Continuous armco, short grass verge, marshal posts',
 about:'Twelve kilometres of forest with blind crests and a 150 m climb. Learn it in sections.',
 len:12350,r:46,elev:[[0,120],[.08,128],[.16,84],[.24,60],[.34,72],[.44,14],[.5,0],[.6,62],[.7,118],[.78,150],[.88,132]],
 pts:[[0,0],[-14,-2],[-26,-9],[-30,-20],[-42,-26],[-50,-38],[-62,-42],[-70,-54],[-66,-68],[-76,-78],[-90,-80],[-98,-92],[-92,-106],[-78,-108],[-68,-118],[-54,-116],[-46,-126],[-32,-130],[-20,-122],[-8,-126],[4,-136],[20,-134],[26,-122],[40,-118],[52,-124],[66,-116],[68,-102],[58,-92],[64,-80],[78,-76],[86,-64],[80,-50],[66,-46],[60,-36],[66,-24],[58,-14],[44,-14],[34,-6],[18,2]]},
{id:'azur',name:'Port Azur',place:'Côte d’Azur, France',lat:43.7,lon:7.3,type:'street',theme:'azur',time:14.5,width:10,run:.7,barrier:'concrete',grip:.97,
 surface:'Polished city asphalt',safety:'Tecpro-style barriers, armco, slow corners by design',
 about:'Harbour-side street race with a 40 m climb to the square and a tight hairpin back down. Patience beats power.',
 len:3340,r:18,elev:[[0,2],[.12,10],[.25,42],[.33,40],[.45,16],[.55,4],[.7,2],[.9,2]],
 pts:[[0,0],[9,-2],[18,-6],[23,-3],[31,2],[42,5],[52,3],[58,7],[57,14],[51,17],[52,23],[59,26],[60,33],[53,36],[45,31],[34,27],[24,24],[18,27],[12,25],[4,19],[-3,20],[-9,17],[-13,22],[-19,20],[-19,12],[-12,5]]},
{id:'lombardy',name:'Lombardy Royal Park',place:'Lombardy, Italy',lat:45.6,lon:9.28,type:'circuit',theme:'park',time:13.5,width:12,run:8,barrier:'armco',
 surface:'Fast, smooth race asphalt',safety:'Deep gravel traps, three speed-reducing chicanes',
 about:'The temple of speed: four long straights, three chicanes and a final parabola. Low aero wins.',
 len:5760,r:42,elev:[[0,0],[.3,4],[.5,8],[.7,-2]],
 pts:[[0,0],[0,-22],[0,-44],[3,-49],[1,-54],[5,-62],[14,-76],[25,-86],[30,-86],[33,-92],[42,-97],[51,-95],[54,-88],[58,-83],[57,-76],[51,-70],[41,-54],[36,-46],[38,-40],[35,-34],[37,-28],[37,-10],[37,14],[34,24],[25,29],[13,28],[4,20],[0,10]]},
{id:'stella',name:'Stella Alpina Pass',place:'South Tyrol, Italy',lat:46.53,lon:10.45,type:'road',theme:'alps',time:11,width:6.9,run:.8,barrier:'stones',
 surface:'Weathered alpine asphalt',safety:'Stone walls on the drop side, 15 m hairpin radii',
 about:'Twenty hairpins stacked up a bare alpine wall. You can see the next six from every one.',
 segs:[S(260,3),L(50,70,6),S(180,7),R(70,48,6),S(160,8),...stack(10,1,i=>150-i*6,15.5,8.5,163),S(170,7),R(35,80,6),S(140,8),...stack(10,1,i=>92+i%3*14,15.5,9,161),S(210,5),R(44,60,4),S(280,1)]},
{id:'cape',name:'Southern Cape GP',place:'Victoria, Australia',lat:-38.5,lon:145.24,type:'circuit',theme:'cape',time:15,width:13,run:9,barrier:'armco',
 surface:'Grippy, fast race asphalt',safety:'Wide grass run-off, air-fence in bike braking zones',
 about:'Clifftop circuit above the ocean, all long, fast bends. Made for motorcycles.',
 len:4440,r:62,elev:[[0,12],[.1,4],[.25,10],[.45,22],[.6,30],[.8,20]],
 pts:[[0,0],[-18,-3],[-34,-5],[-43,-1],[-45,9],[-37,17],[-25,17],[-17,23],[-16,33],[-22,39],[-20,46],[-10,47],[2,41],[14,39],[22,45],[33,47],[42,41],[43,31],[35,26],[33,18],[40,11],[41,3],[33,-1],[18,1]]}
]
// Reached only through the gate at the edge of a free-roam map.
export const darkRoad={id:'umbra',name:'The Dark Road',place:'Beyond the edge of the map',lat:0,lon:0,type:'road',theme:'void',time:0,width:8.4,run:.8,barrier:'none',hidden:true,
 surface:'Unknown',safety:'None',about:'No map shows it.',
 segs:[S(170,0),L(60,60,1),S(90,1),R(95,45,2),S(120,-1),L(40,90,-2),R(120,38,0),S(140,2),L(150,34,1),S(90,0),R(70,60,-1),S(110,-2),L(55,80,0),S(190,0)]}
export const trackById=id=>tracks.find(t=>t.id===id)||(live&&live.id===id?live:undefined)
// The one route built from live map data, if any.
let live=null
export const setLive=d=>{live=d}
export const getLive=()=>live
export const modes={
  trial:{name:'Time trial',blurb:'Race the clock and your own ghost. Leaving the track voids the lap.'},
  race:{name:'Race',blurb:'Standing start against seven rivals in the same class.'},
  duel:{name:'Touge duel',blurb:'One rival, one road. First to the end wins.'},
  endurance:{name:'24-hour race',blurb:'A full day and night in 12 minutes. Manage fuel and tyres, and pit.'},
  drag:{name:'Drag race',blurb:'Wait for green. Elapsed time and trap speed decide it.'},
  speed:{name:'Top speed',blurb:'One run to set your highest speed.'},
  free:{name:'Free roam',blurb:'Explore on and off the road, with traffic and eight places to discover.'}
}
export function modesFor(t){
  return {road:['trial','duel','free'],circuit:['race','trial','free'],street:['race','trial','free'],endurance:['endurance','race','trial','free'],drag:['drag','free'],speed:['speed','free']}[t.type]
}
