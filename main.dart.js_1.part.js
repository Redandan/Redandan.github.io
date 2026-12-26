((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,A,B,C={
dne(d,e,f,g){return C.eqc(d,e,f,g,g.k("0?"))},
eqc(d,e,f,g,h){var x=0,w=A.l(h),v,u,t
var $async$dne=A.h(function(i,j){if(i===1)return A.i(j,w)
for(;;)switch(x){case 0:t=J
x=3
return A.c(e.$0().fZ(B.cV),$async$dne)
case 3:u=t.i1(j,new C.dnf(d,f,g)).eP(0)
B.d.hF(u,new C.dng(f,g))
v=u.length===0?null:B.d.gV(u)
x=1
break
case 1:return A.j(v,w)}})
return A.k($async$dne,w)},
dnf:function dnf(d,e,f){this.a=d
this.b=e
this.c=f},
dng:function dng(d,e){this.a=d
this.b=e},
c0k:function c0k(d){this.a=d
this.c=!1},
c0l:function c0l(){},
c0m:function c0m(){},
Tz(){var x=0,w=A.l(y.v),v=1,u=[],t,s,r,q,p,o,n,m,l,k,j,i,h,g
var $async$Tz=A.h(function(d,e){if(d===1){u.push(e)
x=v}for(;;)switch(x){case 0:k=A.b4("startup_background_services")
$.Ak()
m=b.G
m.window.dispatchEvent(new m.Event("agora-background-services-started"))
v=3
x=6
return A.c($.L4().cw(),$async$Tz)
case 6:k.m(B.i,"PWA log upload service initialized",null,null)
v=1
x=5
break
case 3:v=2
j=u.pop()
t=A.u(j)
k.m(B.q,"Failed to initialize PWA log upload service: "+A.b(t),null,null)
x=5
break
case 2:x=1
break
case 5:v=8
s=$.b6m()
x=11
return A.c(s.cw(),$async$Tz)
case 11:s.bhz()
k.m(B.i,"PWA signal service initialized",null,null)
v=1
x=10
break
case 8:v=7
i=u.pop()
r=A.u(i)
k.m(B.q,"Failed to initialize PWA signal service: "+A.b(r),null,null)
x=10
break
case 7:x=1
break
case 10:v=13
q=$.dtg()
x=16
return A.c(q.cw(),$async$Tz)
case 16:k.m(B.i,"PWA install service initialized",null,null)
v=1
x=15
break
case 13:v=12
h=u.pop()
p=A.u(h)
k.m(B.q,"Failed to initialize PWA install service: "+A.b(p),null,null)
x=15
break
case 12:x=1
break
case 15:v=18
o=$.dW2()
x=21
return A.c(o.cw(),$async$Tz)
case 21:k.m(B.i,"Version update service initialized",null,null)
v=1
x=20
break
case 18:v=17
g=u.pop()
n=A.u(g)
k.m(B.q,"Failed to initialize version update service: "+A.b(n),null,null)
x=20
break
case 17:x=1
break
case 20:x=22
return A.c($.ap().$1$0(y.e).E3(null,null),$async$Tz)
case 22:k.m(B.i,"GlobalServiceManager initialized successfully in background",null,null)
return A.j(null,w)
case 1:return A.i(u.at(-1),w)}})
return A.k($async$Tz,w)}}
J=c[1]
A=c[0]
B=c[2]
C=a.updateHolder(c[82],C)
C.c0k.prototype={
cw(){var x=0,w=A.l(y.v),v,u=2,t=[],s=this,r,q,p,o,n
var $async$cw=A.h(function(d,e){if(d===1){t.push(e)
x=u}for(;;)switch(x){case 0:o=s.c
if(o){x=1
break}u=4
o=s.a
o.m(B.i,"[VERSION_UPDATE] Initializing version update service...",null,null)
r=$.L0()
x=!r.c?7:8
break
case 7:x=9
return A.c(r.cw(),$async$cw)
case 9:case 8:x=10
return A.c(s.RP(),$async$cw)
case 10:s.c=!0
o.m(B.i,"[VERSION_UPDATE] Version update service initialized",null,null)
u=2
x=6
break
case 4:u=3
n=t.pop()
q=A.u(n)
s.a.m(B.z,"[VERSION_UPDATE] Failed to initialize: "+A.b(q),null,null)
x=6
break
case 3:x=2
break
case 6:case 1:return A.j(v,w)
case 2:return A.i(t.at(-1),w)}})
return A.k($async$cw,w)},
cDl(){var x,w,v,u,t,s,r,q,p,o=null
try{x=b.G.document.querySelector('meta[name="version"]')
if(x!=null){r=x.getAttribute("content")
w=r==null?"1.0.0":r
v=B.d.gV(J.a3w(w,"+"))
this.a.m(B.i,"[VERSION_UPDATE] Current version from HTML meta: "+A.b(v),o,o)
return v}}catch(q){u=A.u(q)
this.a.m(B.q,"[VERSION_UPDATE] Failed to get version from HTML meta: "+A.b(u),o,o)}try{t=$.L0()
if(t.c){p=t.OZ()
return p}}catch(q){s=A.u(q)
this.a.m(B.q,"[VERSION_UPDATE] Failed to get version from AppVersionService: "+A.b(s),o,o)}return"1.0.0"},
RP(){var x=0,w=A.l(y.v),v=1,u=[],t=this,s,r,q,p,o,n
var $async$RP=A.h(function(d,e){if(d===1){u.push(e)
x=v}for(;;)switch(x){case 0:v=3
s=t.cDl()
r=$.ap().$1$0(y.l)
x=6
return A.c(r.kK("app_version_stored"),$async$RP)
case 6:q=e
x=q!=null&&q!==s?7:8
break
case 7:t.a.m(B.i,"[VERSION_UPDATE] Version changed: "+q+" -> "+A.b(s),null,null)
x=9
return A.c(t.akW(),$async$RP)
case 9:case 8:x=10
return A.c(r.xZ("app_version_stored",s),$async$RP)
case 10:v=1
x=5
break
case 3:v=2
n=u.pop()
p=A.u(n)
t.a.m(B.q,"[VERSION_UPDATE] Failed to check version change: "+A.b(p),null,null)
x=5
break
case 2:x=1
break
case 5:return A.j(null,w)
case 1:return A.i(u.at(-1),w)}})
return A.k($async$RP,w)},
bnS(){var x=0,w=A.l(y.g),v
var $async$bnS=A.h(function(d,e){if(d===1)return A.i(e,w)
for(;;)switch(x){case 0:v=C.dne(b.G.window.location.href,new C.c0l(),new C.c0m(),y.h)
x=1
break
case 1:return A.j(v,w)}})
return A.k($async$bnS,w)},
akW(){var x=0,w=A.l(y.v),v,u=2,t=[],s=this,r,q,p,o
var $async$akW=A.h(function(d,e){if(d===1){t.push(e)
x=u}for(;;)switch(x){case 0:u=4
x=7
return A.c(s.bnS(),$async$akW)
case 7:r=e
if(r==null){x=1
break}x=8
return A.c(A.eN(r.update(),y.q).fZ(B.cV),$async$akW)
case 8:s.a.m(B.i,"[VERSION_UPDATE] Service Worker update checked",null,null)
u=2
x=6
break
case 4:u=3
o=t.pop()
q=A.u(o)
s.a.m(B.q,"[VERSION_UPDATE] Failed to update Service Worker: "+A.b(q),null,null)
x=6
break
case 3:x=2
break
case 6:case 1:return A.j(v,w)
case 2:return A.i(t.at(-1),w)}})
return A.k($async$akW,w)}}
var z=a.updateTypes([])
C.dnf.prototype={
$1(d){return B.b.aT(this.a,this.b.$1(d))},
$S(){return this.c.k("C(0)")}}
C.dng.prototype={
$2(d,e){var x=this.a
return B.f.c6(J.aH(x.$1(e)),J.aH(x.$1(d)))},
$S(){return this.b.k("w(0,0)")}}
C.c0l.prototype={
$0(){var x=0,w=A.l(y.z),v,u
var $async$$0=A.h(function(d,e){if(d===1)return A.i(e,w)
for(;;)switch(x){case 0:x=3
return A.c(A.eN(b.G.window.navigator.serviceWorker.getRegistrations(),y.c),$async$$0)
case 3:u=e
v=y.z.b(u)?u:new A.d2(u,A.O(u).k("d2<1,bR>"))
x=1
break
case 1:return A.j(v,w)}})
return A.k($async$$0,w)},
$S:1561}
C.c0m.prototype={
$1(d){return d.scope},
$S:1562};(function inheritance(){var x=a.inheritMany,w=a.inherit
x(A.bM,[C.dnf,C.c0m])
w(C.dng,A.cp)
w(C.c0k,A.A)
w(C.c0l,A.bV)})()
var y={e:A.B("No"),c:A.B("v<A?>"),h:A.B("bR"),z:A.B("V<bR>"),l:A.B("fL"),g:A.B("bR?"),q:A.B("A?"),v:A.B("~")};(function lazyInitializers(){var x=a.lazyFinal
x($,"eB7","dW2",()=>new C.c0k(A.b4("VersionUpdateService")))})()};
(a=>{a["yvpF7yk4IgGnCqYCdKHgPFWKTYE="]=a.current})($__dart_deferred_initializers__);