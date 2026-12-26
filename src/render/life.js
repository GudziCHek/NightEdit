'use strict';

// Точки привязаны к сетке 320×198. Смещение деталей не меняет центров попадания.
NightEdit.createLife = function(g,sprites=NightEdit.createSprites(g)){
  const {dot,box,line,oval,glint,glow}=NightEdit.createPixels(g);
  const {brass,butter,light,ink,ice}=NightEdit.palette;
  const {sin,round,cos,floor}=Math;
  function actor(kind,x,y,style,t,mark,ignore=false){
    const c=t*3+x*.03+y*.11, step=t?round(sin(c)):0;
    const dy=kind==='small'?step*2:kind==='guard'?0:step;
    g.save();
    g.translate(0,dy);
    sprites[kind](x,y,style);
    if(mark) NightEdit.drawMark(g,x,y-11,mark);
    if(t || ignore) {
      if(kind==='plain' && (ignore || (c%11<.5))){
        for(const d of [-3,3]){
          box(x+d-1,y,2,4,style===0?'#180e29':'#140d28');
          box(x+d-1,y+1,2,1,ignore?ice:butter);
        }
      }
      if(kind==='bomb'){
        glow(x+6,y-10,6+step*2,'#ffb32a9a');
        dot(x+6+step,y-13-step,light);dot(x+9,y-12+step,brass);
      }
      if(kind==='guard' && c%8<3) glint(x-6+floor(c%8*4),y-6+floor(c%8*1.5),1,light);
      if(kind==='swift')for(const d of [-6,6])box(x+d,y-11+step,1,4,ice);
      if(kind==='healer')glint(x+9,y-5+step,2+step,'#a5ffda');
      if(kind==='split')for(const d of [-1,1]) dot(x+d*(6+step),y+7-step,'#f1bcfe');
      if(kind==='small')dot(x+step,y-5,'#ffbcf8');
      if(mark){
        const color=NightEdit.enemies.marks[mark][2];
        if(mark==='mirror')glint(x+9,y-4+step,ignore?3:1,color);
        if(mark==='lasting')dot(x+10*round(cos(c)),y-6-step,color);
        if(mark==='rush')for(const d of [-1,1])line(x+d*2,y+8+step,x,y+10+step,color);
        if(mark==='scribe')box(x+7,y+6+floor(c%4),1,2,color);
        if(mark==='grudge')for(const d of [-1,1])dot(x+d*(10+step),y+2,color);
      }
    }
    g.restore();
  }
  function reflected(f,aim,wide){
    return aim.rays.some(ray=>ray.legs.some(({x,y,vx,vy,d},i)=>{
      if(!i)return false;
      const t=NightEdit.clamp((f.x-x)*vx+(f.y-y)*vy,0,d);
      return Math.hypot(f.x-x-t*vx,f.y-y-t*vy)<=(ray.thin?5:wide?18:10);
    }));
  }
  function stage(room,t,s,cat,firing){
    const tint=NightEdit.rooms.colors[room]?.[2]||butter;
    if(t && !NightEdit.eco) for(let j=0;j<12;j++){
      const n=(j*31+t*3)%160;
      dot(40+(j*61)%240+sin(n/14)*2,176-n,tint+'66');
    }
    for(const dir of [-1,1]){
      const x=160+dir*145, c=t*3+dir*1.5;
      if(room==='hall')for(const y of [42,125]){
        glow(160+dir*139,y,12+sin(c+y)*4,'#ffae5350');
        glint(160+dir*139+round(sin(c+y)),y,1,light);
      }
      if(room==='reading')for(const y of [40,134])glow(x,y,16+sin(c+y)*4,'#ffbf613a');
      if(room==='vault')glint(x-3,41+45*floor((t+.1)%3),2+round(sin(c)),light);
      if(room==='index')glint(x+2,24+14*floor((t*1.5)%10),1,tint);
      if(room==='studio')for(let j=0;j<3;j++){
        const d=(t*8+j*4)%18;
        dot(x+dir*7+sin(c+j),37+j*60-d,ice);
      }
      if(room==='binder')for(let j=0;j<3;j++){
        const d=(t*7+j*5)%18;
        dot(x+dir*(j*8-5)+2*sin(c+d/3),140-d,'#dfbecd96');
      }
    }
    const fur={keeper:'#8489d8',supreme:'#b14b65',kitten:'#aa6159'}[cat]||'#f39646';
    const white={keeper:'#edfaff',supreme:'#fcdeb2',kitten:'#ffe6bc'}[cat]||'#ffe6ad';
    for(let i=0;i<10;i++){
      const y=188-round(i*.85+sin(t*2+i*.2)*i*.25);
      oval(169+i,y,2,2,ink);oval(169+i,y,1,1,i>7?white:i%4?fur:brass);
    }
    if(t && (t%4.8<.19 || firing)){
      for(const d of [-4,4]){
        const x=160+d;
        box(x,183,1,3,white);box(x-1,184,3,1,ink);
      }
    }
    for(const d of [-1,1]){
      if(s.hp===1)line(160+4*d,182,160+6*d,181,ink);
      if(firing || (t>0 && t%7>6)) {
        const x=160+7*d,y=186+(d<0?1:0);
        oval(x,y,3,2,ink);oval(x,y-1,3,2,white);
        for(const j of [-1,1])dot(x+j,y,brass);
      }
    }
    if(t%7>6) {
      const col=round(14*cos((t%7-6)*Math.PI));
      for(let j=0;j<7;j++)line(160,188+j,160+col,185+j,j===6?brass:light);
    }
    if(firing)glow(160,173,16,'#ffba3c59');
    if(s.seal)glint(139,181,2+round(sin(t*4)),butter);
    if(s.waxFreeze || (s.perks?.includes(NightEdit.perk.FREEZE) && (s.round+1)%3===0))
      for(const d of [-1,1])glint(160+d*21,174+round(sin(t*3)),2,ice);
  }
  function fire(x,y,t,r){
    glow(x,y,r,'#fa3c0077');
    for(let i=0;i<40;i++){
      const a=i*Math.PI/20;
      const d=i%2?r:(i*13)%r;
      const bx=round(x+cos(a)*d),by=round(y+sin(a)*d);
      if(i%2 || (NightEdit.eco && i%4))dot(bx,by,'#ff984e');
      else {
        const f=sin(t*9+i*3.1), h=round(4+f*2);
        box(bx-1,by-h+2,3,h,'#db4629');box(bx,by-h,1,h,'#ff8b31');
        box(bx,by-1,1,3,'#ffdf67');
        dot(bx+round(f),by-h-1,'#ffb041');
        if(f>.3)dot(bx+1,by-h-3,light);
      }
    }
  }
  return {actor,reflected,stage,fire};
};
