'use strict';

// Пиксельные декорации. Площадка луча всегда 36…284 × 18…168.
// Сложные неподвижные детали рисуем один раз при входе в комнату.
NightEdit.rooms = (() => {
  const { ink, butter, brass, light, ice } = NightEdit.palette;
  const colors = {
    hall: ['#402649', '#b95c52', '#ffbe6e', '#301a571e'],
    reading: ['#632d30','#c7843c','#ffda7c','#81381433'],
    vault: ['#123e3c','#529682','#80ffd5','#00513643'],
    index: ['#582d31','#b3693b','#ffbc73','#68302b36'],
    studio: ['#202952','#7364af','#9cfaff','#15346936'],
    binder: ['#45102c','#a23047','#ff9973','#6a06243b'],
  };
  function decorate(g, room) {
    const {box,oval,line,dot,glint,glow} = NightEdit.createPixels(g);
    const [base,edge,lit,shade] = colors[room] || colors.hall;
    box(36,18,248,149,shade);
    // Затенённые углы, контрастная золотая кромка.
    for(const x of [36,284]) {
      const grad=g.createLinearGradient(x,0,x+(x===36?26:-26),0);
      grad.addColorStop(0,'#09031ab0');grad.addColorStop(1,'#09031a00');
      g.fillStyle=grad;g.fillRect(x===36?36:258,18,26,148);
    }
    function arch(x,y,r,h) {
      for (let k=0;k<4;k++) {
        const c=[ink,edge,base,ink][k];
        oval(x,y,r-k,r-k,c);box(x-r+k,y,(r-k)*2+1,h,c);
      }
      for(let j=0;j<h;j++)box(x-r+4,y+j,2*r-7,1,j<h*.55?'#281846':'#452256');
      for(const d of [-1,1])line(x+d*5,y-6,x+d*5,y+h-1,base);
      line(x,y-r+3,x,y+h-1,base);
      line(x-r+3,y+3,x+r-3,y+3,base);
      for(let i=0;i<8;i++)dot(x+(i*7%15)-7,y+((i*5+4)%h),i%3?'#965181':butter);
      glint(x,y-5,2,butter);
    }
    function shelf(y) {
      box(0,y,32,5,ink);box(0,y,31,3,base);
      box(1,y,29,1,edge);box(2,y+1,19,1,'#dd926d46');
    }
    function openBook(x,y) {
      for(const d of [-1,1]) for(let i=0;i<11;i++) {
        let r=y+Math.floor((i-6)*(i-6)/11);
        box(x+i*d,r,1,8,'#762d38');box(x+i*d,r,1,6,i<2?'#e98a4a':butter);
        if(i>2&&i<9) for(const dy of [1,3])dot(x+i*d,r+dy,'#a55944');
      }
    }
    function lamp(x,y) {
      oval(x,y+13,7,2,ink);oval(x,y+12,6,1,brass);
      box(x-1,y,3,12,'#8e4942');box(x,y,1,11,light);
      for(let i=0;i<9;i++){
        const w=4+Math.floor(i*.7);
        box(x-w,y-9+i,w*2+1,1,i<2?brass:'#d97431');
        box(x-w+2,y-9+i,w*2-3,1,i<2?'#ffcf68':butter);
        dot(x-w+4,y-9+i,light);
      }
      box(x-10,y,21,1,brass);oval(x,y+1,7,1,light);
      glow(x,y,26,'#fa7f2849');glint(x,y-11,1,butter);
    }
    function vial(x,y,r,c) {
      oval(x,y,r,r,'#100e28');oval(x,y,r-1,r-1,'#868bc5');
      oval(x,y,r-2,r-2,'#242146');box(x-2,y-r-4,5,7,'#959dda');box(x-1,y-r-4,3,7,'#312448');
      box(x-3,y-r-4,7,1,ice);box(x-2,y-r-6,5,2,brass);
      oval(x,y+1,r-2,r-3,c);line(x-r+2,y-1,x+r-2,y-1,light);
      dot(x-2,y-3,light);glow(x,y,12,c+'3e');
    }
    function drawer(x,y,w) {
      box(x,y,w,13,ink);box(x+1,y+1,w-2,10,'#7c3d33');box(x+1,y+1,w-2,1,'#c1774f');
      box(x+2,y+3,w-4,8,'#502637');box(x+3,y+3,w-6,4,brass);box(x+4,y+4,w-8,2,'#ffdea4');
      box(x+6,y+5,w-12,1,'#91503e');box(x+5,y+8,w-10,2,ink);
      box(x+6,y+8,w-12,1,butter);
    }
    for (let side=0;side<2;side++) {
      g.save(); if(side){g.translate(320,0);g.scale(-1,1);}
      if(room!=='hall') {
        box(0,0,33,170,ink);
        for(let x=1;x<32;x+=4) box(x,0,3,171,base);
      }
      if(room==='hall') {
        arch(13,79,13,24);
        shelf(103);glow(14,86,24,'#773aff38');
      } else if(room==='reading') {
        arch(15,27,16,30);shelf(56);
        lamp(15,40);
        if(side){
          arch(15,78,16,28);oval(16,87,7,7,butter);oval(19,84,6,6,'#261630');
        } else {
          // На старом портрете директора видны оба крыла.
          box(2,65,27,47,ink);box(3,66,25,45,brass);box(4,67,23,43,base);
          oval(15,88,10,19,ink);oval(15,97,8,7,'#763344');
          oval(15,85,8,9,'#b87750');
          for(const d of [-1,1]){
            oval(15+3*d,85,3,4,ink);glint(15+3*d,85,1,butter);
            line(15+2*d,81,15+d*7,76,'#ffc881');
            line(15,99,15+6*d,95,light);line(15,100,15+5*d,98,'#a8a6cd');
          }
          glint(15,99,1,light);glint(15,70,2,butter);
        }
        shelf(112);lamp(15,134);shelf(148);
        openBook(15,155);shelf(164);
        openBook(46,185);
      } else if(room==='vault') {
        for(let k=0;k<4;k++){
          let y=45+k*39;
          for(let j=0;j<4;j++) {
            const x=j*7+1, h=20+(j*7+k*9)%12;
            box(x,y-h,6,h,['#155153','#673648','#276156','#28716c'][(k+j)%4]);
            box(x+1,y-h,1,h,'#ffcc6250');
            for(const z of [y-h+3,y-h+5,y-4])box(x,z,5,1,'#c19751');
            glint(x+2,y-11,1,brass);
          }
          shelf(y);
        }
        for(const y of [41,90,137]){
          for(let j=-7;j<=7;j++)for(const d of [-1,1]){
            let x=15+2*j, b=y+3*j*d;
            oval(x,b,2,2,ink);oval(x,b,1,2,j%2?'#945443':'#e39851');dot(x,b-1,butter);
          }
          oval(15,y-4,5,7,brass);oval(15,y-4,3,5,ink);
          box(7,y-3,17,14,ink);box(8,y-2,15,12,brass);box(9,y-1,13,9,butter);
          oval(15,y+2,2,2,ink);box(14,y+3,3,4,ink);glow(15,y,22,'#1fff9944');
        }
        for(let j=0;j<5;j++)glint(45+j*18,9,1,lit);
      } else if(room==='index') {
        for(let i=0;i<11;i++) {
          const y=15+i*14;
          if(i%4===2||i===0)drawer(1,y,30);
          else {drawer(1,y,15);drawer(16,y,15);}
        }
        for(const y of [48,104]) {
          box(2,y-6,23,11,ink);box(4,y-10,18,10,butter);
          box(7,y-12,9,2,butter);box(6,y-8,14,1,'#a76947');box(6,y-5,8,1,'#a76947');
          drawer(1,y,25);glow(12,y,21,'#d6712640');
        }
        for(let j=0;j<6;j++)drawer(29+j*17,0,17);
      } else if(room==='studio') {
        for(let i=0;i<5;i++){
          let y=42+i*30;
          box(0,y-26,30,26,'#13122d');shelf(y);
          if(i%2) {
            for(let x=3;x<29;x+=5){
              box(x,y-18,3,14,'#5d67a1');box(x,y-10,3,6,x%2?ice:'#ef729a');
              box(x-1,y-18,5,2,light);
            }
            box(1,y-8,27,2,brass);box(3,y-6,2,6,edge);box(25,y-6,2,6,edge);
          } else {
            vial(8,y-8,7,i?'#af74ff':ice);vial(22,y-6,5,i?'#65f7e3':'#fe759c');
          }
        }
        vial(42,186,7,ice);vial(54,191,5,'#c887ff');
      } else if(room==='binder') {
        for(let j=0;j<32;j++){
          const h=172-j*2;
          box(j,0,1,h,['#380e29','#57132b','#86213a','#781635','#561029'][Math.floor(j/2)%5]);
          dot(j,h-1,brass);dot(j,h-2,butter);
        }
        for(let x=3;x<30;x+=8){
          box(x,145,5,25,base);box(x,144,5,18,'#c59f8b');box(x+2,141,1,4,ink);
          for(let i=0;i<6;i++)dot(x+2+Math.sin(i),139-2*i,'#967f994e');
        }
        for(let j=0;j<5;j++){
          line(2,42+j*18,31,18+j*17,'#e4384b');line(2,18+j*15,31,40+j*18,'#bc2549');
        }
        oval(15,78,11,11,ink);oval(15,78,10,10,brass);oval(15,78,9,9,'#871534');
        line(12,85,19,71,butter);glint(18,73,2,light);
        for(let j=0;j<104;j++)box(31+j,0,1,5+Math.round(7*Math.sin(j/27*3.14)**2),'#761131');
      }
      if(room!=='hall'){
        box(31,0,4,167,base);box(32,0,1,168,edge);box(35,18,1,149,lit);
        box(33,14,104,3,base);box(33,14,104,1,edge);
        for (let y=21;y<168;y+=28)glint(34,y,1,lit);
      }
      glow(19,31,36,lit+'25');g.restore();
    }
  }
  return { decorate, colors };
})();
