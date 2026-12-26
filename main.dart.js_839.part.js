((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,C,A,B={
dJH(d){var x=C.W(["orderId",d],y.w,y.b)
return new B.aJt("SellerRefundReviewRoute",new C.CH(null,d),x,A.ad,null,"")},
aJt:function aJt(d,e,f,g,h,i){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h
_.f=i},
aJR:function aJR(d,e,f,g,h){var _=this
_.a=d
_.b=e
_.c=f
_.d=g
_.e=h},
Zp:function Zp(d,e,f){this.a=d
this.b=e
this.c=f},
aJj:function aJj(d,e){this.a=d
this.b=e},
aah:function aah(d,e){this.a=d
this.b=e},
aF8:function aF8(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g},
ol:function ol(d){this.a=d},
bCZ:function bCZ(){},
aF9:function aF9(d,e){this.a=d
this.b=e},
dIZ(d,e){return C.a([d.aS0(e),d.aS2(e),d.aRY(e),d.aS1(e),d.aS3(e),d.aS_(e),d.aRZ(e)],y.x)},
dno(d,e){switch(e){case A.dU:return d.gacm()
case A.is:return d.gacn()
case A.iu:return d.gacp()
case A.iv:return d.gacr()
case A.it:return d.gaco()
case A.iw:return d.gacs()
case A.ed:return d.gPV()
case A.cu:return d.gQl()
case A.dC:return d.gY8()
case A.fW:return d.gYR()
case A.fX:return d.gZT()
case A.rI:return d.gaMr()
case A.oM:return d.gML()
case A.rJ:return d.gacq()
default:return e.a}},
dRf(d){if(d==null)return!1
return d===A.rH||d===A.rE||d===A.rF||d===A.rG},
dQZ(d,e){if(e==null)return d.gWI()
switch(e){case A.rH:return d.ga02()
case A.rE:return d.ga_Z()
case A.rF:return d.ga0_()
case A.rG:return d.ga01()
case A.xI:return d.ga00()
default:return d.gWI()}},
dQM(d){if(d==null)return D.S9
switch(d){case A.rH:return C.a([A.cu],y.z)
case A.rE:return C.a([A.dC],y.z)
case A.rF:return C.a([A.fW],y.z)
case A.rG:return C.a([A.fX],y.z)
case A.xI:return D.b2Y
case A.mH:case A.F_:default:return D.S9}}},D
J=c[1]
C=c[0]
A=c[2]
B=a.updateHolder(c[148],B)
D=c[622]
B.aJt.prototype={}
B.aJR.prototype={}
B.Zp.prototype={}
B.aJj.prototype={
gbQ7(){var x=C.f(this.b,A.c,y.F)
x.toString
return x},
Qm(d,e){var x=null
return this.ceB(d,e)},
ceB(d,e){var x=0,w=C.l(y.C),v,u=2,t=[],s=this,r,q,p,o,n,m,l,k,j,i,h,g,f
var $async$Qm=C.h(function(a0,a1){if(a0===1){t.push(a1)
x=u}for(;;)switch(x){case 0:k=null
j=$.dAR()
i=d.a
h=d.d
g=h?"platform":"logistics"
j.m(A.i,"SellerOrderShipmentHelper: shipOrder called for order "+i+" with type: "+g,null,null)
u=4
if(i.length===0){j=C.bK(s.gbQ7().ga_7())
throw C.o(j)}if(!h&&d.b.length===0){j=C.bK(s.gbQ7().gAo())
throw C.o(j)}j.m(A.i,"SellerOrderShipmentHelper: Validating inputs completed",null,null)
g=s.a
x=h?7:9
break
case 7:h=d.c
x=10
return C.c(g.ack(new B.aF9(i,h.length!==0?h:C.f(s.b,A.c,y.F).ga8c())),$async$Qm)
case 10:j.m(A.i,"SellerOrderShipmentHelper: Platform ship order API call completed successfully",null,null)
r=C.f(s.b,A.c,y.F).gaNS()
e.$0()
v=new B.Zp(!0,null,r)
x=1
break
x=8
break
case 9:h=$.dHT
if(h==null)h=$.dHT=D.al_
h=h.D(d.e.a)
if(h==null)h=D.a2h
n=d.b
m=d.c
x=11
return C.c(g.acj(new B.aF8(i,h,n,m.length!==0?m:C.f(s.b,A.c,y.F).ga76())),$async$Qm)
case 11:j.m(A.i,"SellerOrderShipmentHelper: Logistics ship order API call completed successfully",null,null)
q=C.f(s.b,A.c,y.F).a77(n)
e.$0()
v=new B.Zp(!0,null,q)
x=1
break
case 8:u=2
x=6
break
case 4:u=3
f=t.pop()
p=C.u(f)
$.dAR().m(A.z,"SellerOrderShipmentHelper: Error shipping order: "+C.b(p),null,null)
j=C.f(s.b,A.c,y.F)
j.toString
o=j.aah(J.as(p))
if(k!=null)k.$1(o)
v=new B.Zp(!1,o,null)
x=1
break
x=6
break
case 3:x=2
break
case 6:case 1:return C.j(v,w)
case 2:return C.i(t.at(-1),w)}})
return C.k($async$Qm,w)}}
B.aah.prototype={
n(d,e){var x
if(e==null)return!1
if(this!==e)x=e instanceof B.aah&&e.a===this.a&&e.b===this.b
else x=!0
return x},
gj(d){var x=A.b.gj(this.a),w=A.b.gj(this.b)
return x+w},
l(d){return"OrderCancelParam[orderId="+this.a+", reason="+this.b+"]"},
v(){var x=C.q(y.w,y.b)
x.h(0,"orderId",this.a)
x.h(0,"reason",this.b)
return x}}
B.aF8.prototype={
n(d,e){var x,w=this
if(e==null)return!1
if(w!==e)x=e instanceof B.aF8&&e.a===w.a&&e.b===w.b&&e.c===w.c&&e.d===w.d
else x=!0
return x},
gj(d){var x=this,w=A.b.gj(x.a),v=C.ad(x.b),u=A.b.gj(x.c),t=A.b.gj(x.d)
return w+v+u+t},
l(d){var x=this
return"OrderShipLogisticsParam[orderId="+x.a+", shippingCompany="+x.b.l(0)+", trackingNumber="+x.c+", remark="+x.d+"]"},
v(){var x=this,w=C.q(y.w,y.b)
w.h(0,"orderId",x.a)
w.h(0,"shippingCompany",x.b)
w.h(0,"trackingNumber",x.c)
w.h(0,"remark",x.d)
return w}}
B.ol.prototype={
l(d){return this.a},
v(){return this.a}}
B.bCZ.prototype={
D(d){switch(d){case"BLACK_CAT":return D.a2h
case"HCT":return D.beX
case"KERRY":return D.bf_
case"SF_EXPRESS":return D.bf4
case"HOME_DELIVERY_EXPRESS":return D.beZ
case"TAIWAN_HOME_DELIVERY":return D.bf5
case"PLATFORM_DELIVERY":return D.bf2
case"SEVEN_ELEVEN":return D.bf3
case"FAMILY_MART":return D.beW
case"HILIFE":return D.beY
case"OK_MART":return D.bf0
case"CHUNGHWA_POST":return D.beV
case"OTHER":return D.bf1
case"unknown_default_open_api":return D.bf6}return null}}
B.aF9.prototype={
n(d,e){var x
if(e==null)return!1
if(this!==e)x=e instanceof B.aF9&&e.a===this.a&&e.b===this.b
else x=!0
return x},
gj(d){var x=A.b.gj(this.a),w=A.b.gj(this.b)
return x+w},
l(d){return"OrderShipPlatformParam[orderId="+this.a+", remark="+this.b+"]"},
v(){var x=C.q(y.w,y.b)
x.h(0,"orderId",this.a)
x.h(0,"remark",this.b)
return x}}
var z=a.updateTypes([]);(function inheritance(){var x=a.inherit,w=a.inheritMany
x(B.aJt,C.cu)
w(C.A,[B.aJR,B.Zp,B.aJj,B.aah,B.aF8,B.ol,B.bCZ,B.aF9])})()
C.b1(b.typeUniverse,JSON.parse('{"aJt":{"cu":["CH"]}}'))
var y={F:C.B("c_"),z:C.B("v<eX>"),x:C.B("v<m>"),C:C.B("Zp"),w:C.B("m"),b:C.B("@")};(function constants(){var x=a.makeConstList
D.al_=new B.bCZ()
D.OP=new C.Z(61252,"MaterialIcons",!1)
D.Pz=new C.av(D.OP,18,null,null,null)
D.S9=x([A.dU,A.is,A.iu,A.iv,A.it,A.iw,A.oM,A.cu,A.dC,A.fW,A.fX,A.rI],y.z)
D.b2Y=x([A.dU,A.is,A.iu,A.iv,A.it,A.iw,A.oM],y.z)
D.a2h=new B.ol("BLACK_CAT")
D.beV=new B.ol("CHUNGHWA_POST")
D.beW=new B.ol("FAMILY_MART")
D.beX=new B.ol("HCT")
D.beY=new B.ol("HILIFE")
D.beZ=new B.ol("HOME_DELIVERY_EXPRESS")
D.bf_=new B.ol("KERRY")
D.bf0=new B.ol("OK_MART")
D.bf1=new B.ol("OTHER")
D.bf2=new B.ol("PLATFORM_DELIVERY")
D.bf3=new B.ol("SEVEN_ELEVEN")
D.bf4=new B.ol("SF_EXPRESS")
D.bf5=new B.ol("TAIWAN_HOME_DELIVERY")
D.bf6=new B.ol("unknown_default_open_api")})();(function staticFields(){$.dHT=null})();(function lazyInitializers(){var x=a.lazyFinal
x($,"ezO","dAR",()=>C.b4("SellerOrderShipmentHelper"))})()};
(a=>{a["1Z6c9F7o88zWdgpiSy7bIcLkcbM="]=a.current})($__dart_deferred_initializers__);