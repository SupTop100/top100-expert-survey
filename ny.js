// Новогодние элементы TOP100 — сезон 11.12.2026 – 28.02.2027 (Лиза 11.12).
// Ёлка, шары и подарок — до 14.01.2027 (старый Новый год), снежинка, снег и гирлянда — до 28.02 (Лиза 11.12).
// Только цвета брендбука. Логотип не меняем: колпаков и снега на «top» нет.
// Работает в браузере (window.NY) и в node (require).
const NY={C:{orange:'#F4794F',green:'#33A16E',blue:'#7691E6',beige:'#B09777',ink:'#161616',bg:'#EAE8E4',white:'#FFFFFF'}};
const svg=(vb,w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${body}</svg>`;

// Снежинка-звёздочка: 8 лучей с прямыми концами, как у знака TOP100, на каждом луче — две веточки.
NY.flakeBody=(col,o={})=>{const {rays=8,w=9,R=46,d=.52,b=.36,bw=.5,ang=40}=o;const r=Math.PI/180;let s='',br='';
 for(let i=0;i<rays/2;i++)s+=`<line x1="${50-R}" y1="50" x2="${50+R}" y2="50" transform="rotate(${i*360/rays} 50 50)"/>`;
 const px=50+R*d,ex=(px+R*b*Math.cos(ang*r)).toFixed(2),dy=(R*b*Math.sin(ang*r)).toFixed(2);
 for(let i=0;i<rays;i++)br+=`<g transform="rotate(${i*360/rays} 50 50)"><line x1="${px}" y1="50" x2="${ex}" y2="${(50-dy).toFixed(2)}"/><line x1="${px}" y1="50" x2="${ex}" y2="${(50+ +dy).toFixed(2)}"/></g>`;
 return `<g stroke="${col}" stroke-width="${w}">${s}</g><g stroke="${col}" stroke-width="${w*bw}">${br}</g>`};
NY.flake=(col=NY.C.orange,size=100,o)=>svg('0 0 100 100',size,size,NY.flakeBody(col,o));

// Знак-звёздочка без веточек (как в брендбуке) — для шаров и ёлки.
NY.astBody=(col,cx,cy,R,w)=>{let s='';for(let i=0;i<4;i++)s+=`<line x1="${cx-R}" y1="${cy}" x2="${cx+R}" y2="${cy}" transform="rotate(${i*45} ${cx} ${cy})"/>`;return `<g stroke="${col}" stroke-width="${w}">${s}</g>`};

// Ёлочная лампочка (висит вниз от точки 0,0).
NY.bulbBody=(c,wire=NY.C.ink)=>`<circle cx="0" cy="22" r="22" fill="${c}" opacity=".18"/><rect x="-6" y="-2" width="12" height="9" rx="2" fill="${wire}"/><path d="M0 6 C11 6 13 18 13 24 C13 33 7 38 0 38 C-7 38 -13 33 -13 24 C-13 18 -11 6 0 6Z" fill="${c}"/><path d="M-6 16 C-7 20 -7 24 -6 27" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".7"/>`;

// Гирлянда: провод провисает между снежинками-крючками, лампочки по кругу оранжевая, зелёная, синяя, бежевая.
NY.garland=(W=1280,H=96,o={})=>{const {spans=4,sag=22,top=16,per=5,wire=NY.C.ink,hook=NY.C.orange,hookSize=34}=o;const C=NY.C,cols=[C.orange,C.green,C.blue,C.beige];
 const step=W/spans;let wp='',bulbs='',hooks='',k=0;
 for(let i=0;i<spans;i++){const x0=i*step,x1=(i+1)*step,cx=(x0+x1)/2,cy=top+sag*2;wp+=`M${x0} ${top} Q${cx} ${cy} ${x1} ${top}`;
  for(let j=1;j<=per;j++){const t=j/(per+1),x=(1-t)*(1-t)*x0+2*(1-t)*t*cx+t*t*x1,y=(1-t)*(1-t)*top+2*(1-t)*t*cy+t*t*top;
   bulbs+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${k%2?8:-8})">${NY.bulbBody(cols[k%4],wire)}</g>`;k++}}
 for(let i=0;i<=spans;i++)hooks+=`<g transform="translate(${i*step-hookSize/2} ${top-hookSize/2}) scale(${hookSize/100})">${NY.flakeBody(hook)}</g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" overflow="visible"><path d="${wp}" fill="none" stroke="${wire}" stroke-width="2.5"/>${bulbs}${hooks}</svg>`};

// Ёлочный шар: как значок рубрики — цветной круг и белая звёздочка, сверху колпачок и петля.
NY.ball=(col=NY.C.orange,size=100)=>svg('0 0 100 100',size,size,
 `<circle cx="50" cy="9" r="6" fill="none" stroke="${NY.C.ink}" stroke-width="3"/><rect x="40" y="13" width="20" height="11" rx="2.5" fill="${NY.C.ink}"/><circle cx="50" cy="60" r="38" fill="${col}"/>${NY.astBody('#fff',50,60,20,6)}`);

// Ёлка: три зелёных яруса, на макушке оранжевая звёздочка, игрушки — точки палитры.
NY.tree=(size=100)=>{const C=NY.C;return svg('0 0 100 100',size,size,
 `<rect x="44" y="84" width="12" height="13" fill="${C.beige}"/><path d="M50 40 L84 86 L16 86Z M50 26 L76 64 L24 64Z M50 14 L68 44 L32 44Z" fill="${C.green}"/>${NY.astBody(C.orange,50,11,10,4.2)}<circle cx="38" cy="76" r="4.5" fill="${C.orange}"/><circle cx="63" cy="71" r="4.5" fill="${C.blue}"/><circle cx="46" cy="56" r="4" fill="${C.beige}"/><circle cx="57" cy="47" r="4" fill="#fff"/>`)};

// Подарок: оранжевая коробка, зелёная лента и бант.
NY.gift=(size=100)=>{const C=NY.C;return svg('0 0 100 100',size,size,
 `<rect x="16" y="44" width="68" height="50" fill="${C.orange}"/><rect x="10" y="32" width="80" height="16" fill="${C.orange}"/><rect x="10" y="44" width="80" height="4" fill="#000" opacity=".12"/><rect x="45" y="32" width="10" height="62" fill="${C.green}"/><path d="M50 32 C38 16 22 20 30 30 C33 33 42 33 50 32Z M50 32 C62 16 78 20 70 30 C67 33 58 33 50 32Z" fill="${C.green}"/>`)};

// Снег: фон из маленьких снежинок и точек, повторяется плиткой.
NY.snow=(W=400,H=200,col='#fff',seed=7)=>{let r=seed,rnd=()=>(r=(r*9301+49297)%233280)/233280;let s='';
 for(let i=0;i<18;i++){const x=rnd()*W,y=rnd()*H;if(i%3==0){const z=14+rnd()*14;s+=`<g transform="translate(${(x-z/2).toFixed(1)} ${(y-z/2).toFixed(1)}) scale(${(z/100).toFixed(3)})">${NY.flakeBody(col)}</g>`}else s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2+rnd()*3).toFixed(1)}" fill="${col}"/>`}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${s}</svg>`};

if(typeof module!=='undefined')module.exports=NY;else window.NY=NY;
