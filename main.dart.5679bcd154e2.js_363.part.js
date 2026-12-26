((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,C,B={
dQ1(){return new A.ii(400,"IMAGE_UNREADABLE",null,null)},
a3e(d,e){return B.et2(d,e)},
et2(d,a0){var x=0,w=A.l(y.n),v,u=2,t=[],s=[],r,q,p,o,n,m,l,k,j,i,h,g,f,e
var $async$a3e=A.h(function(a1,a2){if(a1===1){t.push(a2)
x=u}for(;;)switch(x){case 0:i=b.G
h=new i.Blob(A.a([new Uint8Array(A.kn(d))],y.B))
g=null
u=4
x=7
return A.c(A.eN(i.window.createImageBitmap(h,{imageOrientation:"from-image"}),y.h),$async$a3e)
case 7:g=a2
u=2
x=6
break
case 4:u=3
f=t.pop()
i=B.dQ1()
throw A.o(i)
x=6
break
case 3:x=2
break
case 6:u=8
l=g.width
k=g.height
r=Math.min(1,a0/Math.max(A.mc(l),A.mc(k)))
j=i.document.createElement("canvas")
j.width=Math.max(1,C.j.aW(g.width*r))
j.height=Math.max(1,C.j.aW(g.height*r))
q=j
i=q.getContext("2d")
if(i==null)i=A.fs(i)
i.fillStyle="#fff"
i.imageSmoothingQuality="high"
p=i
p.fillRect(0,0,q.width,q.height)
A.kp(p,"drawImage",[g,0,0,q.width,q.height])
o=new A.bz(new A.aR($.aq,y.q),y.u)
q.toBlob(A.dI(new B.doH(o)),"image/jpeg",0.85)
x=11
return A.c(o.a,$async$a3e)
case 11:n=a2
if(n==null||!J.p(n.type,"image/jpeg")){i=B.dQ1()
throw A.o(i)}e=A
x=12
return A.c(A.eN(n.arrayBuffer(),y.v),$async$a3e)
case 12:i=e.bB8(a2,0,null)
v=i
s=[1]
x=9
break
s.push(10)
x=9
break
case 8:s=[2]
case 9:u=2
g.close()
x=s.pop()
break
case 10:case 1:return A.j(v,w)
case 2:return A.i(t.at(-1),w)}})
return A.k($async$a3e,w)},
doH:function doH(d){this.a=d},
a3c(d,e,f){var x=e==null?"":e
if(d===401||C.b.t(x,"sign in"))return f.gVR()
if(d===413)return f.gav_()
if(D.brM.t(0,x))return f.gav1()
if(C.b.f3(x,"_UNCONFIRMED"))return f.gLM()
if(d==null||d<1)return f.gauW()
return d>=500?f.gauZ():f.gauY()}},D
J=c[1]
A=c[0]
C=c[2]
B=a.updateHolder(c[207],B)
D=c[745]
var z=a.updateTypes([])
B.doH.prototype={
$1(d){return this.a.eU(d)},
$S:1571};(function inheritance(){var x=a.inherit
x(B.doH,A.bM)})()
var y={B:A.B("v<vY>"),h:A.B("bR"),v:A.B("BU"),u:A.B("bz<bR?>"),q:A.B("aR<bR?>"),n:A.B("h9?")};(function constants(){D.baT={IMAGE_UNREADABLE:0,INVALID_IMAGE:1,INVALID_CHAT_FILE:2}
D.brM=new A.bT(D.baT,3,A.B("bT<m>"))})()};
(a=>{a["IN3rA2qXCKXu7jPHUDdLIM/gei4="]=a.current})($__dart_deferred_initializers__);