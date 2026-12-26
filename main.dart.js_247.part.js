((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var C,A,B={
dLd(){var y=new C.cF(new Float64Array(16))
y.hl()
return new B.aMc(y,$.aa())},
aMc:function aMc(d,e){var _=this
_.a=d
_.k4$=0
_.ok$=e
_.p2$=_.p1$=0},
bE_:function bE_(d,e){this.a=d
this.b=e},
dGY(d){var y=new C.cF(new Float64Array(16))
if(y.mJ(d)===0)throw C.o(C.hc(d,"other","Matrix cannot be inverted"))
return y},
Yz:function Yz(d,e,f,g){var _=this
_.a=d
_.b=e
_.c=f
_.d=g}},D
C=c[0]
A=c[2]
B=a.updateHolder(c[210],B)
D=c[746]
B.aMc.prototype={
pL(d){var y=B.dGY(this.a),x=new C.ei(new Float64Array(3))
x.ih(d.a,d.b,0)
x=y.pM(x).a
return new C.E(x[0],x[1])}}
B.bE_.prototype={
T(){return"PanAxis."+this.b}}
B.Yz.prototype={
l(d){var y=this
return"[0] "+y.a.l(0)+"\n[1] "+y.b.l(0)+"\n[2] "+y.c.l(0)+"\n[3] "+y.d.l(0)+"\n"},
n(d,e){var y=this
if(e==null)return!1
return e instanceof B.Yz&&y.d.n(0,e.d)&&y.c.n(0,e.c)&&y.b.n(0,e.b)&&y.a.n(0,e.a)},
gj(d){var y=this
return C.Q(y.a,y.b,y.c,y.d,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a,A.a)}}
var z=a.updateTypes([]);(function inheritance(){var y=a.inherit
y(B.aMc,C.cA)
y(B.bE_,C.eb)
y(B.Yz,C.A)})()
C.b1(b.typeUniverse,JSON.parse('{"aMc":{"cA":["cF"],"aP":[]}}'));(function constants(){D.bY_=new B.bE_(3,"free")})()};
(a=>{a["dT3HOehRytyhybG927w4qcv1x9k="]=a.current})($__dart_deferred_initializers__);