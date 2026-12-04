var dx=Object.defineProperty;var Qe=(n,t,e)=>()=>{if(e)throw e[0];try{return n&&(t=n(n=0)),t}catch(i){throw e=[i],i}};var vo=(n,t)=>{for(var e in t)dx(n,e,{get:t[e],enumerable:!0})};function de(n){let t=[];for(let o of n||[])if(o.type==="line")t.push(o.a,o.b);else if(o.type==="circle"){if(!(o.radius>0))throw Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0440\u0430\u0434\u0438\u0443\u0441 \u043F\u0430\u043D\u0435\u043B\u0438.");t.push([o.c[0]-o.radius,o.c[1]-o.radius],[o.c[0]+o.radius,o.c[1]+o.radius])}else if(o.type==="arc"){let a=Math.atan2(o.a[1]-o.c[1],o.a[0]-o.c[0]),l=Math.atan2(o.b[1]-o.c[1],o.b[0]-o.c[0]),c=Math.hypot(o.a[0]-o.c[0],o.a[1]-o.c[1]),u=o.direction?bo(l-a):bo(a-l);u<1e-10&&(u=Mo),t.push(o.a,o.b);for(let h of[0,Math.PI/2,Math.PI,3*Math.PI/2])(o.direction?bo(h-a):bo(a-h))<=u+1e-10&&t.push([o.c[0]+Math.cos(h)*c,o.c[1]+Math.sin(h)*c])}else throw Error("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u044D\u043B\u0435\u043C\u0435\u043D\u0442 \u043A\u043E\u043D\u0442\u0443\u0440\u0430 \u043F\u0430\u043D\u0435\u043B\u0438.");if(!t.length||t.some(o=>!o||!o.every(Number.isFinite)))throw Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0435 \u0440\u0430\u0437\u043C\u0435\u0440\u044B \u043F\u0430\u043D\u0435\u043B\u0438.");let e=[1/0,1/0],i=[-1/0,-1/0];for(let o of t)for(let a=0;a<2;a++)e[a]=Math.min(e[a],o[a]),i[a]=Math.max(i[a],o[a]);let r=i[0]-e[0],s=i[1]-e[1];if(!(r>0&&s>0))throw Error("\u041D\u0443\u043B\u0435\u0432\u0430\u044F \u043F\u043B\u043E\u0449\u0430\u0434\u044C \u043F\u0430\u043D\u0435\u043B\u0438.");return{min:e,max:i,width:r,height:s}}function wo(n){let t=0,e=0,i=0,r=new Set;function s(o){if(!(r.has(o)||o.booleanOperation)){if(r.add(o),o.type===4002)try{let a=de(o.contour);t+=a.width*a.height/1e6,e++}catch{i++}(o.children||[]).forEach(s)}}return n.forEach(s),{panelAreaM2:i?null:t,panelAreaCount:e,panelAreaMissing:i}}var Mo,bo,Nn=Qe(()=>{Mo=Math.PI*2,bo=n=>(n%Mo+Mo)%Mo});var Gd={};vo(Gd,{Inflate:()=>Qy});function Oi(n){let t=n.length;for(;--t>=0;)n[t]=0}function Xc(n,t,e,i,r){this.static_tree=n,this.extra_bits=t,this.extra_base=e,this.elems=i,this.max_length=r,this.has_stree=n&&n.length}function $c(n,t){this.dyn_tree=n,this.max_code=0,this.stat_desc=t}function tn(n,t,e,i,r){this.good_length=n,this.max_lazy=t,this.nice_length=e,this.max_chain=i,this.func=r}function v_(){this.strm=null,this.status=0,this.pending_buf=null,this.pending_buf_size=0,this.pending_out=0,this.pending=0,this.wrap=0,this.gzhead=null,this.gzindex=0,this.method=Lo,this.last_flush=-1,this.w_size=0,this.w_bits=0,this.w_mask=0,this.window=null,this.window_size=0,this.prev=null,this.head=null,this.ins_h=0,this.legacy_hash=0,this.hash_size=0,this.hash_bits=0,this.hash_mask=0,this.hash_shift=0,this.block_start=0,this.match_length=0,this.prev_match=0,this.match_available=0,this.strstart=0,this.match_start=0,this.lookahead=0,this.prev_length=0,this.max_chain_length=0,this.max_lazy_match=0,this.level=0,this.strategy=0,this.good_match=0,this.nice_match=0,this.dyn_ltree=new Uint16Array(f_*2),this.dyn_dtree=new Uint16Array((2*u_+1)*2),this.bl_tree=new Uint16Array((2*h_+1)*2),Dn(this.dyn_ltree),Dn(this.dyn_dtree),Dn(this.bl_tree),this.l_desc=null,this.d_desc=null,this.bl_desc=null,this.bl_count=new Uint16Array(d_+1),this.heap=new Uint16Array(2*al+1),Dn(this.heap),this.heap_len=0,this.heap_max=0,this.depth=new Uint16Array(2*al+1),Dn(this.depth),this.sym_buf=0,this.lit_bufsize=0,this.sym_next=0,this.sym_end=0,this.opt_len=0,this.static_len=0,this.matches=0,this.insert=0,this.bi_buf=0,this.bi_valid=0}function H_(){this.input=null,this.next_in=0,this.avail_in=0,this.total_in=0,this.output=null,this.next_out=0,this.avail_out=0,this.total_out=0,this.msg="",this.state=null,this.data_type=2,this.adler=0}function cs(n){this.options=Do.assign({},j_,n||{});let t=this.options;t.raw&&t.windowBits>0?t.windowBits=-t.windowBits:t.gzip&&t.windowBits>0&&t.windowBits<16&&(t.windowBits+=16),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new Cd,this.strm.avail_out=0;let e=jr.deflateInit2(this.strm,t.level,t.method,t.windowBits,t.memLevel,t.strategy,t.legacyHash);if(e!==Po)throw new Error(si[e]);if(t.header&&jr.deflateSetHeader(this.strm,t.header),t.dictionary){let i;if(typeof t.dictionary=="string"?i=ss.string2buf(t.dictionary):Id.call(t.dictionary)==="[object ArrayBuffer]"?i=new Uint8Array(t.dictionary):i=t.dictionary,e=jr.deflateSetDictionary(this.strm,i),e!==Po)throw new Error(si[e]);this._dict_set=!0}}function yl(n,t){let e=new cs(t);if(e.push(n,!0),e.err)throw e.msg||si[e.err];return e.result}function K_(n,t){return t=t||{},t.raw=!0,yl(n,t)}function Q_(n,t){return t=t||{},t.gzip=!0,yl(n,t)}function My(){this.strm=null,this.mode=0,this.last=!1,this.wrap=0,this.havedict=!1,this.flags=0,this.dmax=0,this.check=0,this.total=0,this.head=null,this.wbits=0,this.wsize=0,this.whave=0,this.wnext=0,this.window=null,this.hold=0,this.bits=0,this.length=0,this.offset=0,this.extra=0,this.lencode=null,this.distcode=null,this.lenbits=0,this.distbits=0,this.ncode=0,this.nlen=0,this.ndist=0,this.have=0,this.next=null,this.lens=new Uint16Array(320),this.work=new Uint16Array(288),this.lendyn=null,this.distdyn=null,this.sane=0,this.back=0,this.was=0}function ky(){this.text=0,this.time=0,this.xflags=0,this.os=0,this.extra=null,this.extra_len=0,this.name="",this.comment="",this.hcrc=0,this.done=!1}function ls(n){this.options=Do.assign({},Wy,n||{});let t=this.options;t.raw&&t.windowBits>=0&&t.windowBits<16&&(t.windowBits=-t.windowBits,t.windowBits===0&&(t.windowBits=-15)),t.windowBits>=0&&t.windowBits<16&&!(n&&n.windowBits)&&(t.windowBits+=32),t.windowBits>15&&t.windowBits<48&&(t.windowBits&15)===0&&(t.windowBits|=15),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new Cd,this.strm.avail_out=0;let e=en.inflateInit2(this.strm,t.windowBits);if(e!==Ui)throw new Error(si[e]);if(this.header=new zy,en.inflateGetHeader(this.strm,this.header),t.dictionary&&(typeof t.dictionary=="string"?t.dictionary=ss.string2buf(t.dictionary):Hd.call(t.dictionary)==="[object ArrayBuffer]"&&(t.dictionary=new Uint8Array(t.dictionary)),t.raw&&(e=en.inflateSetDictionary(this.strm,t.dictionary),e!==Ui)))throw new Error(si[e])}function vl(n,t){let e=new ls(t);if(e.push(n,!0),e.err)throw e.msg||si[e.err];return e.result}function Xy(n,t){return t=t||{},t.raw=!0,vl(n,t)}var vx,cd,bx,Mx,wx,dl,os,Qr,Di,pl,ld,ni,Wc,Sx,ml,ud,hd,fd,rl,Co,Ex,dd,Ax,dn,Jr,ts,es,gl,Io,pd,md,gd,xd,ns,pe,nn,_d,Tx,Rx,yd,Cx,vd,bd,Mf,qc,wf,sl,Sf,Ef,Ix,Px,Nx,Af,Lx,Md,Dx,Ux,Bx,Fx,Ox,kx,zx,Vx,Hx,Gx,is,Wx,Xx,$x,Kt,si,ki,qx,ol,Yx,Bn,Zx,Fn,Jx,jx,Le,Tf,te,Rf,rn,Kx,Yc,Qx,t_,So,e_,n_,i_,r_,Lo,s_,o_,a_,c_,l_,al,u_,h_,f_,d_,vt,Un,sn,p_,Bi,xl,cl,ll,ul,hl,ii,Yr,ae,zi,oi,Vi,m_,ri,Cf,Dn,g_,_l,ai,ve,be,Mt,qr,fl,wd,Fi,Sd,Zc,Ni,x_,__,Zr,y_,as,Ed,Ad,b_,Td,M_,w_,S_,E_,A_,T_,R_,C_,I_,P_,N_,L_,D_,jr,U_,B_,F_,Do,Rd,rs,O_,k_,z_,V_,ss,Cd,Id,G_,W_,X_,$_,Po,q_,Y_,Z_,J_,j_,ty,ey,ny,iy,ry,sy,Eo,oy,ay,Li,If,Pf,Nf,Jc,Lf,cy,ly,uy,hy,fy,Kr,dy,Pd,Nd,Df,py,Ao,ci,my,gy,We,Ld,Dd,xy,Uf,Uo,Bf,Ff,Of,kf,zf,Vf,Hf,Gf,Wf,No,fn,jc,Xf,Kc,$f,qf,Yf,Zf,To,Ro,Jf,jf,Kf,Qf,td,Qc,ed,nd,Vt,Ud,Bd,_y,yy,vy,by,id,li,Fd,Od,kd,zd,wy,rd,tl,el,Sy,Vd,Ey,Ay,Ty,Ry,Cy,Iy,Py,Ny,Ly,Dy,Uy,By,Fy,Oy,en,zy,Hd,Vy,sd,Ui,nl,il,Hy,od,Gy,ad,Wy,$y,qy,Yy,Zy,Jy,jy,KE,QE,tA,eA,Ky,nA,iA,rA,Qy,Wd=Qe(()=>{vx=0,cd=1,bx=2,Mx=3,wx=258,dl=29,os=256,Qr=os+1+dl,Di=30,pl=19,ld=2*Qr+1,ni=15,Wc=16,Sx=7,ml=256,ud=16,hd=17,fd=18,rl=new Uint8Array([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]),Co=new Uint8Array([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13]),Ex=new Uint8Array([0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,7]),dd=new Uint8Array([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Ax=512,dn=new Array((Qr+2)*2);Oi(dn);Jr=new Array(Di*2);Oi(Jr);ts=new Array(Ax);Oi(ts);es=new Array(wx-Mx+1);Oi(es);gl=new Array(dl);Oi(gl);Io=new Array(Di);Oi(Io);xd=n=>n<256?ts[n]:ts[256+(n>>>7)],ns=(n,t)=>{n.pending_buf[n.pending++]=t&255,n.pending_buf[n.pending++]=t>>>8&255},pe=(n,t,e)=>{n.bi_valid>Wc-e?(n.bi_buf|=t<<n.bi_valid&65535,ns(n,n.bi_buf),n.bi_buf=t>>Wc-n.bi_valid,n.bi_valid+=e-Wc):(n.bi_buf|=t<<n.bi_valid&65535,n.bi_valid+=e)},nn=(n,t,e)=>{pe(n,e[t*2],e[t*2+1])},_d=(n,t)=>{let e=0;do e|=n&1,n>>>=1,e<<=1;while(--t>0);return e>>>1},Tx=n=>{n.bi_valid===16?(ns(n,n.bi_buf),n.bi_buf=0,n.bi_valid=0):n.bi_valid>=8&&(n.pending_buf[n.pending++]=n.bi_buf&255,n.bi_buf>>=8,n.bi_valid-=8)},Rx=(n,t)=>{let e=t.dyn_tree,i=t.max_code,r=t.stat_desc.static_tree,s=t.stat_desc.has_stree,o=t.stat_desc.extra_bits,a=t.stat_desc.extra_base,l=t.stat_desc.max_length,c,u,h,d,g,x,v=0;for(d=0;d<=ni;d++)n.bl_count[d]=0;for(e[n.heap[n.heap_max]*2+1]=0,c=n.heap_max+1;c<ld;c++)u=n.heap[c],d=e[e[u*2+1]*2+1]+1,d>l&&(d=l,v++),e[u*2+1]=d,!(u>i)&&(n.bl_count[d]++,g=0,u>=a&&(g=o[u-a]),x=e[u*2],n.opt_len+=x*(d+g),s&&(n.static_len+=x*(r[u*2+1]+g)));if(v!==0){do{for(d=l-1;n.bl_count[d]===0;)d--;n.bl_count[d]--,n.bl_count[d+1]+=2,n.bl_count[l]--,v-=2}while(v>0);for(d=l;d!==0;d--)for(u=n.bl_count[d];u!==0;)h=n.heap[--c],!(h>i)&&(e[h*2+1]!==d&&(n.opt_len+=(d-e[h*2+1])*e[h*2],e[h*2+1]=d),u--)}},yd=(n,t,e)=>{let i=new Array(ni+1),r=0,s,o;for(s=1;s<=ni;s++)r=r+e[s-1]<<1,i[s]=r;for(o=0;o<=t;o++){let a=n[o*2+1];a!==0&&(n[o*2]=_d(i[a]++,a))}},Cx=()=>{let n,t,e,i,r,s=new Array(ni+1);for(e=0,i=0;i<dl-1;i++)for(gl[i]=e,n=0;n<1<<rl[i];n++)es[e++]=i;for(es[e-1]=i,r=0,i=0;i<16;i++)for(Io[i]=r,n=0;n<1<<Co[i];n++)ts[r++]=i;for(r>>=7;i<Di;i++)for(Io[i]=r<<7,n=0;n<1<<Co[i]-7;n++)ts[256+r++]=i;for(t=0;t<=ni;t++)s[t]=0;for(n=0;n<=143;)dn[n*2+1]=8,n++,s[8]++;for(;n<=255;)dn[n*2+1]=9,n++,s[9]++;for(;n<=279;)dn[n*2+1]=7,n++,s[7]++;for(;n<=287;)dn[n*2+1]=8,n++,s[8]++;for(yd(dn,Qr+1,s),n=0;n<Di;n++)Jr[n*2+1]=5,Jr[n*2]=_d(n,5);pd=new Xc(dn,rl,os+1,Qr,ni),md=new Xc(Jr,Co,0,Di,ni),gd=new Xc(new Array(0),Ex,0,pl,Sx)},vd=n=>{let t;for(t=0;t<Qr;t++)n.dyn_ltree[t*2]=0;for(t=0;t<Di;t++)n.dyn_dtree[t*2]=0;for(t=0;t<pl;t++)n.bl_tree[t*2]=0;n.dyn_ltree[ml*2]=1,n.opt_len=n.static_len=0,n.sym_next=n.matches=0},bd=n=>{n.bi_valid>8?ns(n,n.bi_buf):n.bi_valid>0&&(n.pending_buf[n.pending++]=n.bi_buf),n.bi_buf=0,n.bi_valid=0},Mf=(n,t,e,i)=>{let r=t*2,s=e*2;return n[r]<n[s]||n[r]===n[s]&&i[t]<=i[e]},qc=(n,t,e)=>{let i=n.heap[e],r=e<<1;for(;r<=n.heap_len&&(r<n.heap_len&&Mf(t,n.heap[r+1],n.heap[r],n.depth)&&r++,!Mf(t,i,n.heap[r],n.depth));)n.heap[e]=n.heap[r],e=r,r<<=1;n.heap[e]=i},wf=(n,t,e)=>{let i,r,s=0,o,a;if(n.sym_next!==0)do i=n.pending_buf[n.sym_buf+s++]&255,i+=(n.pending_buf[n.sym_buf+s++]&255)<<8,r=n.pending_buf[n.sym_buf+s++],i===0?nn(n,r,t):(o=es[r],nn(n,o+os+1,t),a=rl[o],a!==0&&(r-=gl[o],pe(n,r,a)),i--,o=xd(i),nn(n,o,e),a=Co[o],a!==0&&(i-=Io[o],pe(n,i,a)));while(s<n.sym_next);nn(n,ml,t)},sl=(n,t)=>{let e=t.dyn_tree,i=t.stat_desc.static_tree,r=t.stat_desc.has_stree,s=t.stat_desc.elems,o,a,l=-1,c;for(n.heap_len=0,n.heap_max=ld,o=0;o<s;o++)e[o*2]!==0?(n.heap[++n.heap_len]=l=o,n.depth[o]=0):e[o*2+1]=0;for(;n.heap_len<2;)c=n.heap[++n.heap_len]=l<2?++l:0,e[c*2]=1,n.depth[c]=0,n.opt_len--,r&&(n.static_len-=i[c*2+1]);for(t.max_code=l,o=n.heap_len>>1;o>=1;o--)qc(n,e,o);c=s;do o=n.heap[1],n.heap[1]=n.heap[n.heap_len--],qc(n,e,1),a=n.heap[1],n.heap[--n.heap_max]=o,n.heap[--n.heap_max]=a,e[c*2]=e[o*2]+e[a*2],n.depth[c]=(n.depth[o]>=n.depth[a]?n.depth[o]:n.depth[a])+1,e[o*2+1]=e[a*2+1]=c,n.heap[1]=c++,qc(n,e,1);while(n.heap_len>=2);n.heap[--n.heap_max]=n.heap[1],Rx(n,t),yd(e,l,n.bl_count)},Sf=(n,t,e)=>{let i,r=-1,s,o=t[1],a=0,l=7,c=4;for(o===0&&(l=138,c=3),t[(e+1)*2+1]=65535,i=0;i<=e;i++)s=o,o=t[(i+1)*2+1],!(++a<l&&s===o)&&(a<c?n.bl_tree[s*2]+=a:s!==0?(s!==r&&n.bl_tree[s*2]++,n.bl_tree[ud*2]++):a<=10?n.bl_tree[hd*2]++:n.bl_tree[fd*2]++,a=0,r=s,o===0?(l=138,c=3):s===o?(l=6,c=3):(l=7,c=4))},Ef=(n,t,e)=>{let i,r=-1,s,o=t[1],a=0,l=7,c=4;for(o===0&&(l=138,c=3),i=0;i<=e;i++)if(s=o,o=t[(i+1)*2+1],!(++a<l&&s===o)){if(a<c)do nn(n,s,n.bl_tree);while(--a!==0);else s!==0?(s!==r&&(nn(n,s,n.bl_tree),a--),nn(n,ud,n.bl_tree),pe(n,a-3,2)):a<=10?(nn(n,hd,n.bl_tree),pe(n,a-3,3)):(nn(n,fd,n.bl_tree),pe(n,a-11,7));a=0,r=s,o===0?(l=138,c=3):s===o?(l=6,c=3):(l=7,c=4)}},Ix=n=>{let t;for(Sf(n,n.dyn_ltree,n.l_desc.max_code),Sf(n,n.dyn_dtree,n.d_desc.max_code),sl(n,n.bl_desc),t=pl-1;t>=3&&n.bl_tree[dd[t]*2+1]===0;t--);return n.opt_len+=3*(t+1)+5+5+4,t},Px=(n,t,e,i)=>{let r;for(pe(n,t-257,5),pe(n,e-1,5),pe(n,i-4,4),r=0;r<i;r++)pe(n,n.bl_tree[dd[r]*2+1],3);Ef(n,n.dyn_ltree,t-1),Ef(n,n.dyn_dtree,e-1)},Nx=n=>{let t=4093624447,e;for(e=0;e<=31;e++,t>>>=1)if(t&1&&n.dyn_ltree[e*2]!==0)return 0;if(n.dyn_ltree[18]!==0||n.dyn_ltree[20]!==0||n.dyn_ltree[26]!==0)return 1;for(e=32;e<os;e++)if(n.dyn_ltree[e*2]!==0)return 1;return 0},Af=!1,Lx=n=>{Af||(Cx(),Af=!0),n.l_desc=new $c(n.dyn_ltree,pd),n.d_desc=new $c(n.dyn_dtree,md),n.bl_desc=new $c(n.bl_tree,gd),n.bi_buf=0,n.bi_valid=0,vd(n)},Md=(n,t,e,i)=>{pe(n,(vx<<1)+(i?1:0),3),bd(n),ns(n,e),ns(n,~e),e&&n.pending_buf.set(n.window.subarray(t,t+e),n.pending),n.pending+=e},Dx=n=>{pe(n,cd<<1,3),nn(n,ml,dn),Tx(n)},Ux=(n,t,e,i)=>{let r,s,o=0;n.level>0?(n.strm.data_type===2&&(n.strm.data_type=Nx(n)),sl(n,n.l_desc),sl(n,n.d_desc),o=Ix(n),r=n.opt_len+3+7>>>3,s=n.static_len+3+7>>>3,s<=r&&(r=s)):r=s=e+5,e+4<=r&&t!==-1?Md(n,t,e,i):n.strategy===4||s===r?(pe(n,(cd<<1)+(i?1:0),3),wf(n,dn,Jr)):(pe(n,(bx<<1)+(i?1:0),3),Px(n,n.l_desc.max_code+1,n.d_desc.max_code+1,o+1),wf(n,n.dyn_ltree,n.dyn_dtree)),vd(n),i&&bd(n)},Bx=(n,t,e)=>(n.pending_buf[n.sym_buf+n.sym_next++]=t,n.pending_buf[n.sym_buf+n.sym_next++]=t>>8,n.pending_buf[n.sym_buf+n.sym_next++]=e,t===0?n.dyn_ltree[e*2]++:(n.matches++,t--,n.dyn_ltree[(es[e]+os+1)*2]++,n.dyn_dtree[xd(t)*2]++),n.sym_next===n.sym_end),Fx=Lx,Ox=Md,kx=Ux,zx=Bx,Vx=Dx,Hx={_tr_init:Fx,_tr_stored_block:Ox,_tr_flush_block:kx,_tr_tally:zx,_tr_align:Vx},Gx=(n,t,e,i)=>{let r=n&65535|0,s=n>>>16&65535|0,o=0;for(;e!==0;){o=e>2e3?2e3:e,e-=o;do r=r+t[i++]|0,s=s+r|0;while(--o);r%=65521,s%=65521}return r|s<<16|0},is=Gx,Wx=()=>{let n,t=[];for(var e=0;e<256;e++){n=e;for(var i=0;i<8;i++)n=n&1?3988292384^n>>>1:n>>>1;t[e]=n}return t},Xx=new Uint32Array(Wx()),$x=(n,t,e,i)=>{let r=Xx,s=i+e;n^=-1;for(let o=i;o<s;o++)n=n>>>8^r[(n^t[o])&255];return n^-1},Kt=$x,si={2:"need dictionary",1:"stream end",0:"","-1":"file error","-2":"stream error","-3":"data error","-4":"insufficient memory","-5":"buffer error","-6":"incompatible version"},ki={Z_NO_FLUSH:0,Z_PARTIAL_FLUSH:1,Z_SYNC_FLUSH:2,Z_FULL_FLUSH:3,Z_FINISH:4,Z_BLOCK:5,Z_TREES:6,Z_OK:0,Z_STREAM_END:1,Z_NEED_DICT:2,Z_ERRNO:-1,Z_STREAM_ERROR:-2,Z_DATA_ERROR:-3,Z_MEM_ERROR:-4,Z_BUF_ERROR:-5,Z_NO_COMPRESSION:0,Z_BEST_SPEED:1,Z_BEST_COMPRESSION:9,Z_DEFAULT_COMPRESSION:-1,Z_FILTERED:1,Z_HUFFMAN_ONLY:2,Z_RLE:3,Z_FIXED:4,Z_DEFAULT_STRATEGY:0,Z_BINARY:0,Z_TEXT:1,Z_UNKNOWN:2,Z_DEFLATED:8},{_tr_init:qx,_tr_stored_block:ol,_tr_flush_block:Yx,_tr_tally:Bn,_tr_align:Zx}=Hx,{Z_NO_FLUSH:Fn,Z_PARTIAL_FLUSH:Jx,Z_FULL_FLUSH:jx,Z_FINISH:Le,Z_BLOCK:Tf,Z_OK:te,Z_STREAM_END:Rf,Z_STREAM_ERROR:rn,Z_DATA_ERROR:Kx,Z_BUF_ERROR:Yc,Z_DEFAULT_COMPRESSION:Qx,Z_FILTERED:t_,Z_HUFFMAN_ONLY:So,Z_RLE:e_,Z_FIXED:n_,Z_DEFAULT_STRATEGY:i_,Z_UNKNOWN:r_,Z_DEFLATED:Lo}=ki,s_=9,o_=15,a_=8,c_=29,l_=256,al=l_+1+c_,u_=30,h_=19,f_=2*al+1,d_=15,vt=3,Un=258,sn=Un+vt+1,p_=32,Bi=42,xl=57,cl=69,ll=73,ul=91,hl=103,ii=113,Yr=666,ae=1,zi=2,oi=3,Vi=4,m_=3,ri=(n,t)=>(n.msg=si[t],t),Cf=n=>n*2-(n>4?9:0),Dn=n=>{let t=n.length;for(;--t>=0;)n[t]=0},g_=n=>{let t,e,i,r=n.w_size;t=n.hash_size,i=t;do e=n.head[--i],n.head[i]=e>=r?e-r:0;while(--t);t=r,i=t;do e=n.prev[--i],n.prev[i]=e>=r?e-r:0;while(--t)},_l=(n,t,e)=>(t<<n.hash_shift^e)&n.hash_mask,ai=(n,t)=>{let e;if(n.legacy_hash)e=n.ins_h=_l(n,n.ins_h,n.window[t+vt-1]);else{let r=n.window,s=r[t]|r[t+1]<<8|r[t+2]<<16|r[t+3]<<24;e=n.ins_h=Math.imul(s,66521)+66521>>>16&n.hash_mask}let i=n.prev[t&n.w_mask]=n.head[e];return n.head[e]=t,i},ve=n=>{let t=n.state,e=t.pending;e>n.avail_out&&(e=n.avail_out),e!==0&&(n.output.set(t.pending_buf.subarray(t.pending_out,t.pending_out+e),n.next_out),n.next_out+=e,t.pending_out+=e,n.total_out+=e,n.avail_out-=e,t.pending-=e,t.pending===0&&(t.pending_out=0))},be=(n,t)=>{Yx(n,n.block_start>=0?n.block_start:-1,n.strstart-n.block_start,t),n.block_start=n.strstart,ve(n.strm)},Mt=(n,t)=>{n.pending_buf[n.pending++]=t},qr=(n,t)=>{n.pending_buf[n.pending++]=t>>>8&255,n.pending_buf[n.pending++]=t&255},fl=(n,t,e,i)=>{let r=n.avail_in;return r>i&&(r=i),r===0?0:(n.avail_in-=r,t.set(n.input.subarray(n.next_in,n.next_in+r),e),n.state.wrap===1?n.adler=is(n.adler,t,r,e):n.state.wrap===2&&(n.adler=Kt(n.adler,t,r,e)),n.next_in+=r,n.total_in+=r,r)},wd=(n,t)=>{let e=n.max_chain_length,i=n.strstart,r,s,o=n.prev_length,a=n.nice_match,l=n.strstart>n.w_size-sn?n.strstart-(n.w_size-sn):0,c=n.window,u=n.w_mask,h=n.prev,d=n.strstart+Un,g=c[i+o-1],x=c[i+o];n.prev_length>=n.good_match&&(e>>=2),a>n.lookahead&&(a=n.lookahead);do if(r=t,!(c[r+o]!==x||c[r+o-1]!==g||c[r]!==c[i]||c[++r]!==c[i+1])){i+=2,r++;do;while(c[++i]===c[++r]&&c[++i]===c[++r]&&c[++i]===c[++r]&&c[++i]===c[++r]&&c[++i]===c[++r]&&c[++i]===c[++r]&&c[++i]===c[++r]&&c[++i]===c[++r]&&i<d);if(s=Un-(d-i),i=d-Un,s>o){if(n.match_start=t,o=s,s>=a)break;g=c[i+o-1],x=c[i+o]}}while((t=h[t&u])>l&&--e!==0);return o<=n.lookahead?o:n.lookahead},Fi=n=>{let t=n.w_size,e,i,r;do{if(i=n.window_size-n.lookahead-n.strstart,n.strstart>=t+(t-sn)&&(n.window.set(n.window.subarray(t,t+t-i),0),n.match_start-=t,n.strstart-=t,n.block_start-=t,n.insert>n.strstart&&(n.insert=n.strstart),g_(n),i+=t),n.strm.avail_in===0)break;if(e=fl(n.strm,n.window,n.strstart+n.lookahead,i),n.lookahead+=e,n.legacy_hash){if(n.lookahead+n.insert>=vt)for(r=n.strstart-n.insert,n.ins_h=n.window[r],n.ins_h=_l(n,n.ins_h,n.window[r+1]);n.insert&&(ai(n,r),r++,n.insert--,!(n.lookahead+n.insert<vt)););}else if(n.lookahead+n.insert>vt)for(r=n.strstart-n.insert;n.insert&&(ai(n,r),r++,n.insert--,!(n.lookahead+n.insert<=vt)););}while(n.lookahead<sn&&n.strm.avail_in!==0)},Sd=(n,t)=>{let e=n.pending_buf_size-5>n.w_size?n.w_size:n.pending_buf_size-5,i,r,s,o=0,a=n.strm.avail_in;do{if(i=65535,s=n.bi_valid+42>>3,n.strm.avail_out<s||(s=n.strm.avail_out-s,r=n.strstart-n.block_start,i>r+n.strm.avail_in&&(i=r+n.strm.avail_in),i>s&&(i=s),i<e&&(i===0&&t!==Le||t===Fn||i!==r+n.strm.avail_in)))break;o=t===Le&&i===r+n.strm.avail_in?1:0,ol(n,0,0,o),n.pending_buf[n.pending-4]=i,n.pending_buf[n.pending-3]=i>>8,n.pending_buf[n.pending-2]=~i,n.pending_buf[n.pending-1]=~i>>8,ve(n.strm),r&&(r>i&&(r=i),n.strm.output.set(n.window.subarray(n.block_start,n.block_start+r),n.strm.next_out),n.strm.next_out+=r,n.strm.avail_out-=r,n.strm.total_out+=r,n.block_start+=r,i-=r),i&&(fl(n.strm,n.strm.output,n.strm.next_out,i),n.strm.next_out+=i,n.strm.avail_out-=i,n.strm.total_out+=i)}while(o===0);return a-=n.strm.avail_in,a&&(a>=n.w_size?(n.matches=2,n.window.set(n.strm.input.subarray(n.strm.next_in-n.w_size,n.strm.next_in),0),n.strstart=n.w_size,n.insert=n.strstart):(n.window_size-n.strstart<=a&&(n.strstart-=n.w_size,n.window.set(n.window.subarray(n.w_size,n.w_size+n.strstart),0),n.matches<2&&n.matches++,n.insert>n.strstart&&(n.insert=n.strstart)),n.window.set(n.strm.input.subarray(n.strm.next_in-a,n.strm.next_in),n.strstart),n.strstart+=a,n.insert+=a>n.w_size-n.insert?n.w_size-n.insert:a),n.block_start=n.strstart),n.high_water<n.strstart&&(n.high_water=n.strstart),o?Vi:t!==Fn&&t!==Le&&n.strm.avail_in===0&&n.strstart===n.block_start?zi:(s=n.window_size-n.strstart,n.strm.avail_in>s&&n.block_start>=n.w_size&&(n.block_start-=n.w_size,n.strstart-=n.w_size,n.window.set(n.window.subarray(n.w_size,n.w_size+n.strstart),0),n.matches<2&&n.matches++,s+=n.w_size,n.insert>n.strstart&&(n.insert=n.strstart)),s>n.strm.avail_in&&(s=n.strm.avail_in),s&&(fl(n.strm,n.window,n.strstart,s),n.strstart+=s,n.insert+=s>n.w_size-n.insert?n.w_size-n.insert:s),n.high_water<n.strstart&&(n.high_water=n.strstart),s=n.bi_valid+42>>3,s=n.pending_buf_size-s>65535?65535:n.pending_buf_size-s,e=s>n.w_size?n.w_size:s,r=n.strstart-n.block_start,(r>=e||(r||t===Le)&&t!==Fn&&n.strm.avail_in===0&&r<=s)&&(i=r>s?s:r,o=t===Le&&n.strm.avail_in===0&&i===r?1:0,ol(n,n.block_start,i,o),n.block_start+=i,ve(n.strm)),o?oi:ae)},Zc=(n,t)=>{let e,i;for(;;){if(n.lookahead<sn){if(Fi(n),n.lookahead<sn&&t===Fn)return ae;if(n.lookahead===0)break}if(e=0,n.lookahead>=vt&&(e=ai(n,n.strstart)),e!==0&&n.strstart-e<=n.w_size-sn&&(n.match_length=wd(n,e)),n.match_length>=vt)if(i=Bn(n,n.strstart-n.match_start,n.match_length-vt),n.lookahead-=n.match_length,n.match_length<=n.max_lazy_match&&n.lookahead>=vt){n.match_length--;do n.strstart++,e=ai(n,n.strstart);while(--n.match_length!==0);n.strstart++}else n.strstart+=n.match_length,n.match_length=0,n.legacy_hash&&(n.ins_h=n.window[n.strstart],n.ins_h=_l(n,n.ins_h,n.window[n.strstart+1]));else i=Bn(n,0,n.window[n.strstart]),n.lookahead--,n.strstart++;if(i&&(be(n,!1),n.strm.avail_out===0))return ae}return n.insert=n.strstart<vt-1?n.strstart:vt-1,t===Le?(be(n,!0),n.strm.avail_out===0?oi:Vi):n.sym_next&&(be(n,!1),n.strm.avail_out===0)?ae:zi},Ni=(n,t)=>{let e,i,r;for(;;){if(n.lookahead<sn){if(Fi(n),n.lookahead<sn&&t===Fn)return ae;if(n.lookahead===0)break}if(e=0,n.lookahead>=vt&&(e=ai(n,n.strstart)),n.prev_length=n.match_length,n.prev_match=n.match_start,n.match_length=vt-1,e!==0&&n.prev_length<n.max_lazy_match&&n.strstart-e<=n.w_size-sn&&(n.match_length=wd(n,e),n.match_length<=5&&(n.strategy===t_||n.match_length===vt&&n.strstart-n.match_start>4096)&&(n.match_length=vt-1)),n.prev_length>=vt&&n.match_length<=n.prev_length){r=n.strstart+n.lookahead-vt,i=Bn(n,n.strstart-1-n.prev_match,n.prev_length-vt),n.lookahead-=n.prev_length-1,n.prev_length-=2;do++n.strstart<=r&&(e=ai(n,n.strstart));while(--n.prev_length!==0);if(n.match_available=0,n.match_length=vt-1,n.strstart++,i&&(be(n,!1),n.strm.avail_out===0))return ae}else if(n.match_available){if(i=Bn(n,0,n.window[n.strstart-1]),i&&be(n,!1),n.strstart++,n.lookahead--,n.strm.avail_out===0)return ae}else n.match_available=1,n.strstart++,n.lookahead--}return n.match_available&&(i=Bn(n,0,n.window[n.strstart-1]),n.match_available=0),n.insert=n.strstart<vt-1?n.strstart:vt-1,t===Le?(be(n,!0),n.strm.avail_out===0?oi:Vi):n.sym_next&&(be(n,!1),n.strm.avail_out===0)?ae:zi},x_=(n,t)=>{let e,i,r,s,o=n.window;for(;;){if(n.lookahead<=Un){if(Fi(n),n.lookahead<=Un&&t===Fn)return ae;if(n.lookahead===0)break}if(n.match_length=0,n.lookahead>=vt&&n.strstart>0&&(r=n.strstart-1,i=o[r],i===o[++r]&&i===o[++r]&&i===o[++r])){s=n.strstart+Un;do;while(i===o[++r]&&i===o[++r]&&i===o[++r]&&i===o[++r]&&i===o[++r]&&i===o[++r]&&i===o[++r]&&i===o[++r]&&r<s);n.match_length=Un-(s-r),n.match_length>n.lookahead&&(n.match_length=n.lookahead)}if(n.match_length>=vt?(e=Bn(n,1,n.match_length-vt),n.lookahead-=n.match_length,n.strstart+=n.match_length,n.match_length=0):(e=Bn(n,0,n.window[n.strstart]),n.lookahead--,n.strstart++),e&&(be(n,!1),n.strm.avail_out===0))return ae}return n.insert=0,t===Le?(be(n,!0),n.strm.avail_out===0?oi:Vi):n.sym_next&&(be(n,!1),n.strm.avail_out===0)?ae:zi},__=(n,t)=>{let e;for(;;){if(n.lookahead===0&&(Fi(n),n.lookahead===0)){if(t===Fn)return ae;break}if(n.match_length=0,e=Bn(n,0,n.window[n.strstart]),n.lookahead--,n.strstart++,e&&(be(n,!1),n.strm.avail_out===0))return ae}return n.insert=0,t===Le?(be(n,!0),n.strm.avail_out===0?oi:Vi):n.sym_next&&(be(n,!1),n.strm.avail_out===0)?ae:zi};Zr=[new tn(0,0,0,0,Sd),new tn(4,4,8,4,Zc),new tn(4,5,16,8,Zc),new tn(4,6,32,32,Zc),new tn(4,4,16,16,Ni),new tn(8,16,32,32,Ni),new tn(8,16,128,128,Ni),new tn(8,32,128,256,Ni),new tn(32,128,258,1024,Ni),new tn(32,258,258,4096,Ni)],y_=n=>{n.window_size=2*n.w_size,Dn(n.head),n.max_lazy_match=Zr[n.level].max_lazy,n.good_match=Zr[n.level].good_length,n.nice_match=Zr[n.level].nice_length,n.max_chain_length=Zr[n.level].max_chain,n.strstart=0,n.block_start=0,n.lookahead=0,n.insert=0,n.match_length=n.prev_length=vt-1,n.match_available=0,n.ins_h=0};as=n=>{if(!n)return 1;let t=n.state;return!t||t.strm!==n||t.status!==Bi&&t.status!==xl&&t.status!==cl&&t.status!==ll&&t.status!==ul&&t.status!==hl&&t.status!==ii&&t.status!==Yr?1:0},Ed=n=>{if(as(n))return ri(n,rn);n.total_in=n.total_out=0,n.data_type=r_;let t=n.state;return t.pending=0,t.pending_out=0,t.wrap<0&&(t.wrap=-t.wrap),t.status=t.wrap===2?xl:t.wrap?Bi:ii,n.adler=t.wrap===2?0:1,t.last_flush=-2,qx(t),te},Ad=n=>{let t=Ed(n);return t===te&&y_(n.state),t},b_=(n,t)=>as(n)||n.state.wrap!==2?rn:(n.state.gzhead=t,te),Td=(n,t,e,i,r,s,o)=>{if(!n)return rn;let a=1;if(t===Qx&&(t=6),i<0?(a=0,i=-i):i>15&&(a=2,i-=16),r<1||r>s_||e!==Lo||i<8||i>15||t<0||t>9||s<0||s>n_||i===8&&a!==1)return ri(n,rn);i===8&&(i=9);let l=new v_;return n.state=l,l.strm=n,l.status=Bi,l.wrap=a,l.gzhead=null,l.w_bits=i,l.w_size=1<<l.w_bits,l.w_mask=l.w_size-1,l.legacy_hash=o?1:0,l.hash_bits=r+7,!l.legacy_hash&&l.hash_bits<15&&(l.hash_bits=15),l.hash_size=1<<l.hash_bits,l.hash_mask=l.hash_size-1,l.hash_shift=~~((l.hash_bits+vt-1)/vt),l.window=new Uint8Array(l.w_size*2),l.head=new Uint16Array(l.hash_size),l.prev=new Uint16Array(l.w_size),l.lit_bufsize=1<<r+6,l.pending_buf_size=l.lit_bufsize*4,l.pending_buf=new Uint8Array(l.pending_buf_size),l.sym_buf=l.lit_bufsize,l.sym_end=(l.lit_bufsize-1)*3,l.level=t,l.strategy=s,l.method=e,Ad(n)},M_=(n,t)=>Td(n,t,Lo,o_,a_,i_),w_=(n,t)=>{if(as(n)||t>Tf||t<0)return n?ri(n,rn):rn;let e=n.state;if(!n.output||n.avail_in!==0&&!n.input||e.status===Yr&&t!==Le)return ri(n,n.avail_out===0?Yc:rn);let i=e.last_flush;if(e.last_flush=t,e.pending!==0){if(ve(n),n.avail_out===0)return e.last_flush=-1,te}else if(n.avail_in===0&&Cf(t)<=Cf(i)&&t!==Le)return ri(n,Yc);if(e.status===Yr&&n.avail_in!==0)return ri(n,Yc);if(e.status===Bi&&e.wrap===0&&(e.status=ii),e.status===Bi){let r=Lo+(e.w_bits-8<<4)<<8,s=-1;if(e.strategy>=So||e.level<2?s=0:e.level<6?s=1:e.level===6?s=2:s=3,r|=s<<6,e.strstart!==0&&(r|=p_),r+=31-r%31,qr(e,r),e.strstart!==0&&(qr(e,n.adler>>>16),qr(e,n.adler&65535)),n.adler=1,e.status=ii,ve(n),e.pending!==0)return e.last_flush=-1,te}if(e.status===xl){if(n.adler=0,Mt(e,31),Mt(e,139),Mt(e,8),e.gzhead)Mt(e,(e.gzhead.text?1:0)+(e.gzhead.hcrc?2:0)+(e.gzhead.extra?4:0)+(e.gzhead.name?8:0)+(e.gzhead.comment?16:0)),Mt(e,e.gzhead.time&255),Mt(e,e.gzhead.time>>8&255),Mt(e,e.gzhead.time>>16&255),Mt(e,e.gzhead.time>>24&255),Mt(e,e.level===9?2:e.strategy>=So||e.level<2?4:0),Mt(e,e.gzhead.os&255),e.gzhead.extra&&e.gzhead.extra.length&&(Mt(e,e.gzhead.extra.length&255),Mt(e,e.gzhead.extra.length>>8&255)),e.gzhead.hcrc&&(n.adler=Kt(n.adler,e.pending_buf,e.pending,0)),e.gzindex=0,e.status=cl;else if(Mt(e,0),Mt(e,0),Mt(e,0),Mt(e,0),Mt(e,0),Mt(e,e.level===9?2:e.strategy>=So||e.level<2?4:0),Mt(e,m_),e.status=ii,ve(n),e.pending!==0)return e.last_flush=-1,te}if(e.status===cl){if(e.gzhead.extra){let r=e.pending,s=(e.gzhead.extra.length&65535)-e.gzindex;for(;e.pending+s>e.pending_buf_size;){let a=e.pending_buf_size-e.pending;if(e.pending_buf.set(e.gzhead.extra.subarray(e.gzindex,e.gzindex+a),e.pending),e.pending=e.pending_buf_size,e.gzhead.hcrc&&e.pending>r&&(n.adler=Kt(n.adler,e.pending_buf,e.pending-r,r)),e.gzindex+=a,ve(n),e.pending!==0)return e.last_flush=-1,te;r=0,s-=a}let o=new Uint8Array(e.gzhead.extra);e.pending_buf.set(o.subarray(e.gzindex,e.gzindex+s),e.pending),e.pending+=s,e.gzhead.hcrc&&e.pending>r&&(n.adler=Kt(n.adler,e.pending_buf,e.pending-r,r)),e.gzindex=0}e.status=ll}if(e.status===ll){if(e.gzhead.name){let r=e.pending,s;do{if(e.pending===e.pending_buf_size){if(e.gzhead.hcrc&&e.pending>r&&(n.adler=Kt(n.adler,e.pending_buf,e.pending-r,r)),ve(n),e.pending!==0)return e.last_flush=-1,te;r=0}e.gzindex<e.gzhead.name.length?s=e.gzhead.name.charCodeAt(e.gzindex++)&255:s=0,Mt(e,s)}while(s!==0);e.gzhead.hcrc&&e.pending>r&&(n.adler=Kt(n.adler,e.pending_buf,e.pending-r,r)),e.gzindex=0}e.status=ul}if(e.status===ul){if(e.gzhead.comment){let r=e.pending,s;do{if(e.pending===e.pending_buf_size){if(e.gzhead.hcrc&&e.pending>r&&(n.adler=Kt(n.adler,e.pending_buf,e.pending-r,r)),ve(n),e.pending!==0)return e.last_flush=-1,te;r=0}e.gzindex<e.gzhead.comment.length?s=e.gzhead.comment.charCodeAt(e.gzindex++)&255:s=0,Mt(e,s)}while(s!==0);e.gzhead.hcrc&&e.pending>r&&(n.adler=Kt(n.adler,e.pending_buf,e.pending-r,r))}e.status=hl}if(e.status===hl){if(e.gzhead.hcrc){if(e.pending+2>e.pending_buf_size&&(ve(n),e.pending!==0))return e.last_flush=-1,te;Mt(e,n.adler&255),Mt(e,n.adler>>8&255),n.adler=0}if(e.status=ii,ve(n),e.pending!==0)return e.last_flush=-1,te}if(n.avail_in!==0||e.lookahead!==0||t!==Fn&&e.status!==Yr){let r=e.level===0?Sd(e,t):e.strategy===So?__(e,t):e.strategy===e_?x_(e,t):Zr[e.level].func(e,t);if((r===oi||r===Vi)&&(e.status=Yr),r===ae||r===oi)return n.avail_out===0&&(e.last_flush=-1),te;if(r===zi&&(t===Jx?Zx(e):t!==Tf&&(ol(e,0,0,!1),t===jx&&(Dn(e.head),e.lookahead===0&&(e.strstart=0,e.block_start=0,e.insert=0))),ve(n),n.avail_out===0))return e.last_flush=-1,te}return t!==Le?te:e.wrap<=0?Rf:(e.wrap===2?(Mt(e,n.adler&255),Mt(e,n.adler>>8&255),Mt(e,n.adler>>16&255),Mt(e,n.adler>>24&255),Mt(e,n.total_in&255),Mt(e,n.total_in>>8&255),Mt(e,n.total_in>>16&255),Mt(e,n.total_in>>24&255)):(qr(e,n.adler>>>16),qr(e,n.adler&65535)),ve(n),e.wrap>0&&(e.wrap=-e.wrap),e.pending!==0?te:Rf)},S_=n=>{if(as(n))return rn;let t=n.state.status;return n.state=null,t===ii?ri(n,Kx):te},E_=(n,t)=>{let e=t.length;if(as(n))return rn;let i=n.state,r=i.wrap;if(r===2||r===1&&i.status!==Bi||i.lookahead)return rn;if(r===1&&(n.adler=is(n.adler,t,e,0)),i.wrap=0,e>=i.w_size){r===0&&(Dn(i.head),i.strstart=0,i.block_start=0,i.insert=0);let l=new Uint8Array(i.w_size);l.set(t.subarray(e-i.w_size,e),0),t=l,e=i.w_size}let s=n.avail_in,o=n.next_in,a=n.input;for(n.avail_in=e,n.next_in=0,n.input=t,Fi(i);i.lookahead>=vt;){let l=i.strstart,c=i.lookahead-(vt-1);do ai(i,l),l++;while(--c);i.strstart=l,i.lookahead=vt-1,Fi(i)}return i.strstart+=i.lookahead,i.block_start=i.strstart,i.insert=i.lookahead,i.lookahead=0,i.match_length=i.prev_length=vt-1,i.match_available=0,n.next_in=o,n.input=a,n.avail_in=s,i.wrap=r,te},A_=M_,T_=Td,R_=Ad,C_=Ed,I_=b_,P_=w_,N_=S_,L_=E_,D_="pako deflate (from Nodeca project)",jr={deflateInit:A_,deflateInit2:T_,deflateReset:R_,deflateResetKeep:C_,deflateSetHeader:I_,deflate:P_,deflateEnd:N_,deflateSetDictionary:L_,deflateInfo:D_},U_=(n,t)=>Object.prototype.hasOwnProperty.call(n,t),B_=function(n){let t=Array.prototype.slice.call(arguments,1);for(;t.length;){let e=t.shift();if(e){if(typeof e!="object")throw new TypeError(e+"must be non-object");for(let i in e)U_(e,i)&&(n[i]=e[i])}}return n},F_=n=>{let t=0;for(let i=0,r=n.length;i<r;i++)t+=n[i].length;let e=new Uint8Array(t);for(let i=0,r=0,s=n.length;i<s;i++){let o=n[i];e.set(o,r),r+=o.length}return e},Do={assign:B_,flattenChunks:F_},Rd=!0;try{String.fromCharCode.apply(null,new Uint8Array(1))}catch{Rd=!1}rs=new Uint8Array(256);for(let n=0;n<256;n++)rs[n]=n>=252?6:n>=248?5:n>=240?4:n>=224?3:n>=192?2:1;rs[254]=rs[255]=1;O_=n=>{if(typeof TextEncoder=="function"&&TextEncoder.prototype.encode)return new TextEncoder().encode(n);let t,e,i,r,s,o=n.length,a=0;for(r=0;r<o;r++)e=n.charCodeAt(r),(e&64512)===55296&&r+1<o&&(i=n.charCodeAt(r+1),(i&64512)===56320&&(e=65536+(e-55296<<10)+(i-56320),r++)),a+=e<128?1:e<2048?2:e<65536?3:4;for(t=new Uint8Array(a),s=0,r=0;s<a;r++)e=n.charCodeAt(r),(e&64512)===55296&&r+1<o&&(i=n.charCodeAt(r+1),(i&64512)===56320&&(e=65536+(e-55296<<10)+(i-56320),r++)),e<128?t[s++]=e:e<2048?(t[s++]=192|e>>>6,t[s++]=128|e&63):e<65536?(t[s++]=224|e>>>12,t[s++]=128|e>>>6&63,t[s++]=128|e&63):(t[s++]=240|e>>>18,t[s++]=128|e>>>12&63,t[s++]=128|e>>>6&63,t[s++]=128|e&63);return t},k_=(n,t)=>{if(t<65534&&n.subarray&&Rd)return String.fromCharCode.apply(null,n.length===t?n:n.subarray(0,t));let e="";for(let i=0;i<t;i++)e+=String.fromCharCode(n[i]);return e},z_=(n,t)=>{let e=t||n.length;if(typeof TextDecoder=="function"&&TextDecoder.prototype.decode)return new TextDecoder().decode(n.subarray(0,t));let i,r,s=new Array(e*2);for(r=0,i=0;i<e;){let o=n[i++];if(o<128){s[r++]=o;continue}let a=rs[o];if(a>4){s[r++]=65533,i+=a-1;continue}for(o&=a===2?31:a===3?15:7;a>1&&i<e;)o=o<<6|n[i++]&63,a--;if(a>1){s[r++]=65533;continue}o<65536?s[r++]=o:(o-=65536,s[r++]=55296|o>>10&1023,s[r++]=56320|o&1023)}return k_(s,r)},V_=(n,t)=>{t=t||n.length,t>n.length&&(t=n.length);let e=t-1;for(;e>=0&&(n[e]&192)===128;)e--;return e<0||e===0?t:e+rs[n[e]]>t?e:t},ss={string2buf:O_,buf2string:z_,utf8border:V_};Cd=H_,Id=Object.prototype.toString,{Z_NO_FLUSH:G_,Z_SYNC_FLUSH:W_,Z_FULL_FLUSH:X_,Z_FINISH:$_,Z_OK:Po,Z_STREAM_END:q_,Z_DEFAULT_COMPRESSION:Y_,Z_DEFAULT_STRATEGY:Z_,Z_DEFLATED:J_}=ki,j_={level:Y_,method:J_,chunkSize:16384,windowBits:15,memLevel:8,strategy:Z_,legacyHash:!0};cs.prototype.push=function(n,t){let e=this.strm,i=this.options.chunkSize,r,s;if(this.ended)return!1;for(t===~~t?s=t:s=t===!0?$_:G_,typeof n=="string"?e.input=ss.string2buf(n):Id.call(n)==="[object ArrayBuffer]"?e.input=new Uint8Array(n):e.input=n,e.next_in=0,e.avail_in=e.input.length;;){if(e.avail_out===0&&(e.output=new Uint8Array(i),e.next_out=0,e.avail_out=i),(s===W_||s===X_)&&e.avail_out<=6){this.onData(e.output.subarray(0,e.next_out)),e.avail_out=0;continue}if(r=jr.deflate(e,s),r===q_)return e.next_out>0&&this.onData(e.output.subarray(0,e.next_out)),r=jr.deflateEnd(this.strm),this.onEnd(r),this.ended=!0,r===Po;if(e.avail_out===0){this.onData(e.output);continue}if(s>0&&e.next_out>0){this.onData(e.output.subarray(0,e.next_out)),e.avail_out=0;continue}if(e.avail_in===0)break}return!0};cs.prototype.onData=function(n){this.chunks.push(n)};cs.prototype.onEnd=function(n){n===Po&&(this.result=Do.flattenChunks(this.chunks)),this.chunks=[],this.err=n,this.msg=this.strm.msg};ty=cs,ey=yl,ny=K_,iy=Q_,ry=ki,sy={Deflate:ty,deflate:ey,deflateRaw:ny,gzip:iy,constants:ry},Eo=16209,oy=16191,ay=function(n,t){let e,i,r,s,o,a,l,c,u,h,d,g,x,v,y,w,M,m,f,_,p,R,E,b,S=n.state;e=n.next_in,E=n.input,i=e+(n.avail_in-5),r=n.next_out,b=n.output,s=r-(t-n.avail_out),o=r+(n.avail_out-257),a=S.dmax,l=S.wsize,c=S.whave,u=S.wnext,h=S.window,d=S.hold,g=S.bits,x=S.lencode,v=S.distcode,y=(1<<S.lenbits)-1,w=(1<<S.distbits)-1;t:do{g<15&&(d+=E[e++]<<g,g+=8,d+=E[e++]<<g,g+=8),M=x[d&y];e:for(;;){if(m=M>>>24,d>>>=m,g-=m,m=M>>>16&255,m===0)b[r++]=M&65535;else if(m&16){f=M&65535,m&=15,m&&(g<m&&(d+=E[e++]<<g,g+=8),f+=d&(1<<m)-1,d>>>=m,g-=m),g<15&&(d+=E[e++]<<g,g+=8,d+=E[e++]<<g,g+=8),M=v[d&w];n:for(;;){if(m=M>>>24,d>>>=m,g-=m,m=M>>>16&255,m&16){if(_=M&65535,m&=15,g<m&&(d+=E[e++]<<g,g+=8,g<m&&(d+=E[e++]<<g,g+=8)),_+=d&(1<<m)-1,_>a){n.msg="invalid distance too far back",S.mode=Eo;break t}if(d>>>=m,g-=m,m=r-s,_>m){if(m=_-m,m>c&&S.sane){n.msg="invalid distance too far back",S.mode=Eo;break t}if(p=0,R=h,u===0){if(p+=l-m,m<f){f-=m;do b[r++]=h[p++];while(--m);p=r-_,R=b}}else if(u<m){if(p+=l+u-m,m-=u,m<f){f-=m;do b[r++]=h[p++];while(--m);if(p=0,u<f){m=u,f-=m;do b[r++]=h[p++];while(--m);p=r-_,R=b}}}else if(p+=u-m,m<f){f-=m;do b[r++]=h[p++];while(--m);p=r-_,R=b}for(;f>2;)b[r++]=R[p++],b[r++]=R[p++],b[r++]=R[p++],f-=3;f&&(b[r++]=R[p++],f>1&&(b[r++]=R[p++]))}else{p=r-_;do b[r++]=b[p++],b[r++]=b[p++],b[r++]=b[p++],f-=3;while(f>2);f&&(b[r++]=b[p++],f>1&&(b[r++]=b[p++]))}}else if((m&64)===0){M=v[(M&65535)+(d&(1<<m)-1)];continue n}else{n.msg="invalid distance code",S.mode=Eo;break t}break}}else if((m&64)===0){M=x[(M&65535)+(d&(1<<m)-1)];continue e}else if(m&32){S.mode=oy;break t}else{n.msg="invalid literal/length code",S.mode=Eo;break t}break}}while(e<i&&r<o);f=g>>3,e-=f,g-=f<<3,d&=(1<<g)-1,n.next_in=e,n.next_out=r,n.avail_in=e<i?5+(i-e):5-(e-i),n.avail_out=r<o?257+(o-r):257-(r-o),S.hold=d,S.bits=g},Li=15,If=852,Pf=592,Nf=0,Jc=1,Lf=2,cy=new Uint16Array([3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258,0,0]),ly=new Uint8Array([16,16,16,16,16,16,16,16,17,17,17,17,18,18,18,18,19,19,19,19,20,20,20,20,21,21,21,21,16,199,75]),uy=new Uint16Array([1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577,0,0]),hy=new Uint8Array([16,16,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24,25,25,26,26,27,27,28,28,29,29,64,64]),fy=(n,t,e,i,r,s,o,a)=>{let l=a.bits,c=0,u=0,h=0,d=0,g=0,x=0,v=0,y=0,w=0,M=0,m,f,_,p,R,E=null,b,S=new Uint16Array(Li+1),A=new Uint16Array(Li+1),T=null,C,P,N;for(c=0;c<=Li;c++)S[c]=0;for(u=0;u<i;u++)S[t[e+u]]++;for(g=l,d=Li;d>=1&&S[d]===0;d--);if(g>d&&(g=d),d===0)return r[s++]=1<<24|64<<16|0,r[s++]=1<<24|64<<16|0,a.bits=1,0;for(h=1;h<d&&S[h]===0;h++);for(g<h&&(g=h),y=1,c=1;c<=Li;c++)if(y<<=1,y-=S[c],y<0)return-1;if(y>0&&(n===Nf||d!==1))return-1;for(A[1]=0,c=1;c<Li;c++)A[c+1]=A[c]+S[c];for(u=0;u<i;u++)t[e+u]!==0&&(o[A[t[e+u]]++]=u);if(n===Nf?(E=T=o,b=20):n===Jc?(E=cy,T=ly,b=257):(E=uy,T=hy,b=0),M=0,u=0,c=h,R=s,x=g,v=0,_=-1,w=1<<g,p=w-1,n===Jc&&w>If||n===Lf&&w>Pf)return 1;for(;;){C=c-v,o[u]+1<b?(P=0,N=o[u]):o[u]>=b?(P=T[o[u]-b],N=E[o[u]-b]):(P=96,N=0),m=1<<c-v,f=1<<x,h=f;do f-=m,r[R+(M>>v)+f]=C<<24|P<<16|N|0;while(f!==0);for(m=1<<c-1;M&m;)m>>=1;if(m!==0?(M&=m-1,M+=m):M=0,u++,--S[c]===0){if(c===d)break;c=t[e+o[u]]}if(c>g&&(M&p)!==_){for(v===0&&(v=g),R+=h,x=c-v,y=1<<x;x+v<d&&(y-=S[x+v],!(y<=0));)x++,y<<=1;if(w+=1<<x,n===Jc&&w>If||n===Lf&&w>Pf)return 1;_=M&p,r[_]=g<<24|x<<16|R-s|0}}return M!==0&&(r[R+M]=c-v<<24|64<<16|0),a.bits=g,0},Kr=fy,dy=0,Pd=1,Nd=2,{Z_FINISH:Df,Z_BLOCK:py,Z_TREES:Ao,Z_OK:ci,Z_STREAM_END:my,Z_NEED_DICT:gy,Z_STREAM_ERROR:We,Z_DATA_ERROR:Ld,Z_MEM_ERROR:Dd,Z_BUF_ERROR:xy,Z_DEFLATED:Uf}=ki,Uo=16180,Bf=16181,Ff=16182,Of=16183,kf=16184,zf=16185,Vf=16186,Hf=16187,Gf=16188,Wf=16189,No=16190,fn=16191,jc=16192,Xf=16193,Kc=16194,$f=16195,qf=16196,Yf=16197,Zf=16198,To=16199,Ro=16200,Jf=16201,jf=16202,Kf=16203,Qf=16204,td=16205,Qc=16206,ed=16207,nd=16208,Vt=16209,Ud=16210,Bd=16211,_y=852,yy=592,vy=15,by=vy,id=n=>(n>>>24&255)+(n>>>8&65280)+((n&65280)<<8)+((n&255)<<24);li=n=>{if(!n)return 1;let t=n.state;return!t||t.strm!==n||t.mode<Uo||t.mode>Bd?1:0},Fd=n=>{if(li(n))return We;let t=n.state;return n.total_in=n.total_out=t.total=0,n.msg="",t.wrap&&(n.adler=t.wrap&1),t.mode=Uo,t.last=0,t.havedict=0,t.flags=-1,t.dmax=32768,t.head=null,t.hold=0,t.bits=0,t.lencode=t.lendyn=new Int32Array(_y),t.distcode=t.distdyn=new Int32Array(yy),t.sane=1,t.back=-1,ci},Od=n=>{if(li(n))return We;let t=n.state;return t.wsize=0,t.whave=0,t.wnext=0,Fd(n)},kd=(n,t)=>{let e;if(li(n))return We;let i=n.state;return t<0?(e=0,t=-t):(e=(t>>4)+5,t<48&&(t&=15)),t&&(t<8||t>15)?We:(i.window!==null&&i.wbits!==t&&(i.window=null),i.wrap=e,i.wbits=t,Od(n))},zd=(n,t)=>{if(!n)return We;let e=new My;n.state=e,e.strm=n,e.window=null,e.mode=Uo;let i=kd(n,t);return i!==ci&&(n.state=null),i},wy=n=>zd(n,by),rd=!0,Sy=n=>{if(rd){tl=new Int32Array(512),el=new Int32Array(32);let t=0;for(;t<144;)n.lens[t++]=8;for(;t<256;)n.lens[t++]=9;for(;t<280;)n.lens[t++]=7;for(;t<288;)n.lens[t++]=8;for(Kr(Pd,n.lens,0,288,tl,0,n.work,{bits:9}),t=0;t<32;)n.lens[t++]=5;Kr(Nd,n.lens,0,32,el,0,n.work,{bits:5}),rd=!1}n.lencode=tl,n.lenbits=9,n.distcode=el,n.distbits=5},Vd=(n,t,e,i)=>{let r,s=n.state;return s.window===null&&(s.window=new Uint8Array(1<<s.wbits)),s.wsize===0&&(s.wsize=1<<s.wbits,s.wnext=0,s.whave=0),i>=s.wsize?(s.window.set(t.subarray(e-s.wsize,e),0),s.wnext=0,s.whave=s.wsize):(r=s.wsize-s.wnext,r>i&&(r=i),s.window.set(t.subarray(e-i,e-i+r),s.wnext),i-=r,i?(s.window.set(t.subarray(e-i,e),0),s.wnext=i,s.whave=s.wsize):(s.wnext+=r,s.wnext===s.wsize&&(s.wnext=0),s.whave<s.wsize&&(s.whave+=r))),0},Ey=(n,t)=>{let e,i,r,s,o,a,l,c,u,h,d,g,x,v,y=0,w,M,m,f,_,p,R,E,b=new Uint8Array(4),S,A,T=new Uint8Array([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]);if(li(n)||!n.output||!n.input&&n.avail_in!==0)return We;e=n.state,e.mode===fn&&(e.mode=jc),o=n.next_out,r=n.output,l=n.avail_out,s=n.next_in,i=n.input,a=n.avail_in,c=e.hold,u=e.bits,h=a,d=l,E=ci;t:for(;;)switch(e.mode){case Uo:if(e.wrap===0){e.mode=jc;break}for(;u<16;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if(e.wrap&2&&c===35615){e.wbits===0&&(e.wbits=15),e.check=0,b[0]=c&255,b[1]=c>>>8&255,e.check=Kt(e.check,b,2,0),c=0,u=0,e.mode=Bf;break}if(e.head&&(e.head.done=!1),!(e.wrap&1)||(((c&255)<<8)+(c>>8))%31){n.msg="incorrect header check",e.mode=Vt;break}if((c&15)!==Uf){n.msg="unknown compression method",e.mode=Vt;break}if(c>>>=4,u-=4,R=(c&15)+8,e.wbits===0&&(e.wbits=R),R>15||R>e.wbits){n.msg="invalid window size",e.mode=Vt;break}e.dmax=1<<e.wbits,e.flags=0,n.adler=e.check=1,e.mode=c&512?Wf:fn,c=0,u=0;break;case Bf:for(;u<16;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if(e.flags=c,(e.flags&255)!==Uf){n.msg="unknown compression method",e.mode=Vt;break}if(e.flags&57344){n.msg="unknown header flags set",e.mode=Vt;break}e.head&&(e.head.text=c>>8&1),e.flags&512&&e.wrap&4&&(b[0]=c&255,b[1]=c>>>8&255,e.check=Kt(e.check,b,2,0)),c=0,u=0,e.mode=Ff;case Ff:for(;u<32;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}e.head&&(e.head.time=c),e.flags&512&&e.wrap&4&&(b[0]=c&255,b[1]=c>>>8&255,b[2]=c>>>16&255,b[3]=c>>>24&255,e.check=Kt(e.check,b,4,0)),c=0,u=0,e.mode=Of;case Of:for(;u<16;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}e.head&&(e.head.xflags=c&255,e.head.os=c>>8),e.flags&512&&e.wrap&4&&(b[0]=c&255,b[1]=c>>>8&255,e.check=Kt(e.check,b,2,0)),c=0,u=0,e.mode=kf;case kf:if(e.flags&1024){for(;u<16;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}e.length=c,e.head&&(e.head.extra_len=c),e.flags&512&&e.wrap&4&&(b[0]=c&255,b[1]=c>>>8&255,e.check=Kt(e.check,b,2,0)),c=0,u=0}else e.head&&(e.head.extra=null);e.mode=zf;case zf:if(e.flags&1024&&(g=e.length,g>a&&(g=a),g&&(e.head&&(R=e.head.extra_len-e.length,e.head.extra||(e.head.extra=new Uint8Array(e.head.extra_len)),e.head.extra.set(i.subarray(s,s+g),R)),e.flags&512&&e.wrap&4&&(e.check=Kt(e.check,i,g,s)),a-=g,s+=g,e.length-=g),e.length))break t;e.length=0,e.mode=Vf;case Vf:if(e.flags&2048){if(a===0)break t;g=0;do R=i[s+g++],e.head&&R&&e.length<65536&&(e.head.name+=String.fromCharCode(R));while(R&&g<a);if(e.flags&512&&e.wrap&4&&(e.check=Kt(e.check,i,g,s)),a-=g,s+=g,R)break t}else e.head&&(e.head.name=null);e.length=0,e.mode=Hf;case Hf:if(e.flags&4096){if(a===0)break t;g=0;do R=i[s+g++],e.head&&R&&e.length<65536&&(e.head.comment+=String.fromCharCode(R));while(R&&g<a);if(e.flags&512&&e.wrap&4&&(e.check=Kt(e.check,i,g,s)),a-=g,s+=g,R)break t}else e.head&&(e.head.comment=null);e.mode=Gf;case Gf:if(e.flags&512){for(;u<16;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if(e.wrap&4&&c!==(e.check&65535)){n.msg="header crc mismatch",e.mode=Vt;break}c=0,u=0}e.head&&(e.head.hcrc=e.flags>>9&1,e.head.done=!0),n.adler=e.check=0,e.mode=fn;break;case Wf:for(;u<32;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}n.adler=e.check=id(c),c=0,u=0,e.mode=No;case No:if(e.havedict===0)return n.next_out=o,n.avail_out=l,n.next_in=s,n.avail_in=a,e.hold=c,e.bits=u,gy;n.adler=e.check=1,e.mode=fn;case fn:if(t===py||t===Ao)break t;case jc:if(e.last){c>>>=u&7,u-=u&7,e.mode=Qc;break}for(;u<3;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}switch(e.last=c&1,c>>>=1,u-=1,c&3){case 0:e.mode=Xf;break;case 1:if(Sy(e),e.mode=To,t===Ao){c>>>=2,u-=2;break t}break;case 2:e.mode=qf;break;case 3:n.msg="invalid block type",e.mode=Vt}c>>>=2,u-=2;break;case Xf:for(c>>>=u&7,u-=u&7;u<32;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if((c&65535)!==(c>>>16^65535)){n.msg="invalid stored block lengths",e.mode=Vt;break}if(e.length=c&65535,c=0,u=0,e.mode=Kc,t===Ao)break t;case Kc:e.mode=$f;case $f:if(g=e.length,g){if(g>a&&(g=a),g>l&&(g=l),g===0)break t;r.set(i.subarray(s,s+g),o),a-=g,s+=g,l-=g,o+=g,e.length-=g;break}e.mode=fn;break;case qf:for(;u<14;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if(e.nlen=(c&31)+257,c>>>=5,u-=5,e.ndist=(c&31)+1,c>>>=5,u-=5,e.ncode=(c&15)+4,c>>>=4,u-=4,e.nlen>286||e.ndist>30){n.msg="too many length or distance symbols",e.mode=Vt;break}e.have=0,e.mode=Yf;case Yf:for(;e.have<e.ncode;){for(;u<3;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}e.lens[T[e.have++]]=c&7,c>>>=3,u-=3}for(;e.have<19;)e.lens[T[e.have++]]=0;if(e.lencode=e.lendyn,e.lenbits=7,S={bits:e.lenbits},E=Kr(dy,e.lens,0,19,e.lencode,0,e.work,S),e.lenbits=S.bits,E){n.msg="invalid code lengths set",e.mode=Vt;break}e.have=0,e.mode=Zf;case Zf:for(;e.have<e.nlen+e.ndist;){for(;y=e.lencode[c&(1<<e.lenbits)-1],w=y>>>24,M=y>>>16&255,m=y&65535,!(w<=u);){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if(m<16)c>>>=w,u-=w,e.lens[e.have++]=m;else{if(m===16){for(A=w+2;u<A;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if(c>>>=w,u-=w,e.have===0){n.msg="invalid bit length repeat",e.mode=Vt;break}R=e.lens[e.have-1],g=3+(c&3),c>>>=2,u-=2}else if(m===17){for(A=w+3;u<A;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}c>>>=w,u-=w,R=0,g=3+(c&7),c>>>=3,u-=3}else{for(A=w+7;u<A;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}c>>>=w,u-=w,R=0,g=11+(c&127),c>>>=7,u-=7}if(e.have+g>e.nlen+e.ndist){n.msg="invalid bit length repeat",e.mode=Vt;break}for(;g--;)e.lens[e.have++]=R}}if(e.mode===Vt)break;if(e.lens[256]===0){n.msg="invalid code -- missing end-of-block",e.mode=Vt;break}if(e.lenbits=9,S={bits:e.lenbits},E=Kr(Pd,e.lens,0,e.nlen,e.lencode,0,e.work,S),e.lenbits=S.bits,E){n.msg="invalid literal/lengths set",e.mode=Vt;break}if(e.distbits=6,e.distcode=e.distdyn,S={bits:e.distbits},E=Kr(Nd,e.lens,e.nlen,e.ndist,e.distcode,0,e.work,S),e.distbits=S.bits,E){n.msg="invalid distances set",e.mode=Vt;break}if(e.mode=To,t===Ao)break t;case To:e.mode=Ro;case Ro:if(a>=6&&l>=258){n.next_out=o,n.avail_out=l,n.next_in=s,n.avail_in=a,e.hold=c,e.bits=u,ay(n,d),o=n.next_out,r=n.output,l=n.avail_out,s=n.next_in,i=n.input,a=n.avail_in,c=e.hold,u=e.bits,e.mode===fn&&(e.back=-1);break}for(e.back=0;y=e.lencode[c&(1<<e.lenbits)-1],w=y>>>24,M=y>>>16&255,m=y&65535,!(w<=u);){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if(M&&(M&240)===0){for(f=w,_=M,p=m;y=e.lencode[p+((c&(1<<f+_)-1)>>f)],w=y>>>24,M=y>>>16&255,m=y&65535,!(f+w<=u);){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}c>>>=f,u-=f,e.back+=f}if(c>>>=w,u-=w,e.back+=w,e.length=m,M===0){e.mode=td;break}if(M&32){e.back=-1,e.mode=fn;break}if(M&64){n.msg="invalid literal/length code",e.mode=Vt;break}e.extra=M&15,e.mode=Jf;case Jf:if(e.extra){for(A=e.extra;u<A;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}e.length+=c&(1<<e.extra)-1,c>>>=e.extra,u-=e.extra,e.back+=e.extra}e.was=e.length,e.mode=jf;case jf:for(;y=e.distcode[c&(1<<e.distbits)-1],w=y>>>24,M=y>>>16&255,m=y&65535,!(w<=u);){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if((M&240)===0){for(f=w,_=M,p=m;y=e.distcode[p+((c&(1<<f+_)-1)>>f)],w=y>>>24,M=y>>>16&255,m=y&65535,!(f+w<=u);){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}c>>>=f,u-=f,e.back+=f}if(c>>>=w,u-=w,e.back+=w,M&64){n.msg="invalid distance code",e.mode=Vt;break}e.offset=m,e.extra=M&15,e.mode=Kf;case Kf:if(e.extra){for(A=e.extra;u<A;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}e.offset+=c&(1<<e.extra)-1,c>>>=e.extra,u-=e.extra,e.back+=e.extra}if(e.offset>e.dmax){n.msg="invalid distance too far back",e.mode=Vt;break}e.mode=Qf;case Qf:if(l===0)break t;if(g=d-l,e.offset>g){if(g=e.offset-g,g>e.whave&&e.sane){n.msg="invalid distance too far back",e.mode=Vt;break}g>e.wnext?(g-=e.wnext,x=e.wsize-g):x=e.wnext-g,g>e.length&&(g=e.length),v=e.window}else v=r,x=o-e.offset,g=e.length;g>l&&(g=l),l-=g,e.length-=g;do r[o++]=v[x++];while(--g);e.length===0&&(e.mode=Ro);break;case td:if(l===0)break t;r[o++]=e.length,l--,e.mode=Ro;break;case Qc:if(e.wrap){for(;u<32;){if(a===0)break t;a--,c|=i[s++]<<u,u+=8}if(d-=l,n.total_out+=d,e.total+=d,e.wrap&4&&d&&(n.adler=e.check=e.flags?Kt(e.check,r,d,o-d):is(e.check,r,d,o-d)),d=l,e.wrap&4&&(e.flags?c:id(c))!==e.check){n.msg="incorrect data check",e.mode=Vt;break}c=0,u=0}e.mode=ed;case ed:if(e.wrap&&e.flags){for(;u<32;){if(a===0)break t;a--,c+=i[s++]<<u,u+=8}if(e.wrap&4&&c!==(e.total&4294967295)){n.msg="incorrect length check",e.mode=Vt;break}c=0,u=0}e.mode=nd;case nd:E=my;break t;case Vt:E=Ld;break t;case Ud:return Dd;case Bd:default:return We}return n.next_out=o,n.avail_out=l,n.next_in=s,n.avail_in=a,e.hold=c,e.bits=u,(e.wsize||d!==n.avail_out&&e.mode<Vt&&(e.mode<Qc||t!==Df))&&Vd(n,n.output,n.next_out,d-n.avail_out),h-=n.avail_in,d-=n.avail_out,n.total_in+=h,n.total_out+=d,e.total+=d,e.wrap&4&&d&&(n.adler=e.check=e.flags?Kt(e.check,r,d,n.next_out-d):is(e.check,r,d,n.next_out-d)),n.data_type=e.bits+(e.last?64:0)+(e.mode===fn?128:0)+(e.mode===To||e.mode===Kc?256:0),(h===0&&d===0||t===Df)&&E===ci&&(E=xy),E},Ay=n=>{if(li(n))return We;let t=n.state;return t.window&&(t.window=null),n.state=null,ci},Ty=(n,t)=>{if(li(n))return We;let e=n.state;return(e.wrap&2)===0?We:(e.head=t,t.done=!1,ci)},Ry=(n,t)=>{let e=t.length,i,r,s;return li(n)||(i=n.state,i.wrap!==0&&i.mode!==No)?We:i.mode===No&&(r=1,r=is(r,t,e,0),r!==i.check)?Ld:(s=Vd(n,t,e,e),s?(i.mode=Ud,Dd):(i.havedict=1,ci))},Cy=Od,Iy=kd,Py=Fd,Ny=wy,Ly=zd,Dy=Ey,Uy=Ay,By=Ty,Fy=Ry,Oy="pako inflate (from Nodeca project)",en={inflateReset:Cy,inflateReset2:Iy,inflateResetKeep:Py,inflateInit:Ny,inflateInit2:Ly,inflate:Dy,inflateEnd:Uy,inflateGetHeader:By,inflateSetDictionary:Fy,inflateInfo:Oy};zy=ky,Hd=Object.prototype.toString,{Z_NO_FLUSH:Vy,Z_FINISH:sd,Z_OK:Ui,Z_STREAM_END:nl,Z_NEED_DICT:il,Z_STREAM_ERROR:Hy,Z_DATA_ERROR:od,Z_MEM_ERROR:Gy,Z_BUF_ERROR:ad}=ki,Wy={chunkSize:1024*64,windowBits:15,to:""};ls.prototype.push=function(n,t){let e=this.strm,i=this.options.chunkSize,r=this.options.dictionary,s,o,a;if(this.ended)return!1;for(t===~~t?o=t:o=t===!0?sd:Vy,Hd.call(n)==="[object ArrayBuffer]"?e.input=new Uint8Array(n):e.input=n,e.next_in=0,e.avail_in=e.input.length;;){for(e.avail_out===0&&(e.output=new Uint8Array(i),e.next_out=0,e.avail_out=i),s=en.inflate(e,o),s===il&&r&&(s=en.inflateSetDictionary(e,r),s===Ui?s=en.inflate(e,o):s===od&&(s=il));e.avail_in>0&&s===nl&&e.state.wrap&2&&e.state.flags!==0&&e.input[e.next_in]!==0;)en.inflateReset(e),s=en.inflate(e,o);switch(s){case Hy:case od:case il:case Gy:return this.onEnd(s),this.ended=!0,!1}if(a=e.avail_out,e.next_out&&(e.avail_out===0||s===nl||o>0))if(this.options.to==="string"){let l=ss.utf8border(e.output,e.next_out),c=e.next_out-l,u=ss.buf2string(e.output,l);e.next_out=c,e.avail_out=i-c,c&&e.output.set(e.output.subarray(l,l+c),0),this.onData(u)}else this.onData(e.output.length===e.next_out?e.output:e.output.subarray(0,e.next_out)),e.avail_out=0,e.next_out=0;if(!((s===Ui||s===ad)&&a===0)){if(s===nl)return s=en.inflateEnd(this.strm),this.onEnd(s),this.ended=!0,!0;if(e.avail_in===0){if(o===sd)return s=en.inflateEnd(this.strm),this.onEnd(s===Ui?ad:s),this.ended=!0,!1;break}}}return!0};ls.prototype.onData=function(n){this.chunks.push(n)};ls.prototype.onEnd=function(n){n===Ui&&(this.options.to==="string"?this.result=this.chunks.join(""):this.result=Do.flattenChunks(this.chunks)),this.chunks=[],this.err=n,this.msg=this.strm.msg};$y=ls,qy=vl,Yy=Xy,Zy=vl,Jy=ki,jy={Inflate:$y,inflate:qy,inflateRaw:Yy,ungzip:Zy,constants:Jy},{Deflate:KE,deflate:QE,deflateRaw:tA,gzip:eA}=sy,{Inflate:Ky,inflate:nA,inflateRaw:iA,ungzip:rA}=jy,Qy=Ky;});function $d(n,t,e,i){switch(n){case 0:return t^e^i;case 1:return t&e|~t&i;case 2:return(t|~e)^i;default:return t&i|e&~i}}function bl(n,t,e,i){for(let d=0;d<16;d++){let g=i+d*4;t[d]=e[g]|e[g+1]<<8|e[g+2]<<16|e[g+3]<<24}let r=n[0],s=n[1],o=n[2],a=n[3],l=n[4],c=n[5],u=n[6],h=n[7];for(let d=0;d<64;d++){let g=d>>>4,x=qd(r+$d(g,s,o,a)+t[tv[d]]+rv[g],nv[d]);r=a,a=o,o=s,s=x,x=qd(l+$d(3-g,c,u,h)+t[ev[d]]+sv[g],iv[d]),l=h,h=u,u=c,c=x,d===15?(x=r,r=l,l=x):d===31?(x=s,s=c,c=x):d===47?(x=o,o=u,u=x):d===63&&(x=a,a=h,h=x)}n[0]+=r,n[1]+=s,n[2]+=o,n[3]+=a,n[4]+=l,n[5]+=c,n[6]+=u,n[7]+=h}function ov(n){if(!(n instanceof Uint8Array))throw new TypeError("RIPEMD-256 input must be a Uint8Array")}function av(){let n=new Int32Array([1732584193,4023233417,2562383102,271733878,1985229328,4275878552,2309737967,19088743]),t=new Int32Array(16),e=new Uint8Array(64),i=0,r=0,s=null,o=Object.freeze({update(a){if(ov(a),s)throw new Error("RIPEMD-256 has already been finalized");if(!Number.isSafeInteger(r+a.length))throw new RangeError("RIPEMD-256 input is too long");r+=a.length;let l=0;if(i){let c=Math.min(64-i,a.length);e.set(a.subarray(0,c),i),i+=c,l+=c,i===64&&(bl(n,t,e,0),i=0)}for(;l+64<=a.length;)bl(n,t,a,l),l+=64;return l<a.length&&(e.set(a.subarray(l),i),i+=a.length-l),o},digest(){if(!s){let a=new Uint8Array(i<56?64:128);a.set(e.subarray(0,i)),a[i]=128;let l=new DataView(a.buffer);l.setUint32(a.length-8,r*8>>>0,!0),l.setUint32(a.length-4,Math.floor(r/536870912)>>>0,!0);for(let u=0;u<a.length;u+=64)bl(n,t,a,u);s=new Uint8Array(32);let c=new DataView(s.buffer);for(let u=0;u<8;u++)c.setUint32(u*4,n[u],!0)}return s.slice()}});return o}function Yd(n){return av().update(n).digest()}var tv,ev,nv,iv,rv,sv,qd,Zd=Qe(()=>{tv=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,7,4,13,1,10,6,15,3,12,0,9,5,2,14,11,8,3,10,14,4,9,15,8,1,2,7,0,6,13,11,5,12,1,9,11,10,0,8,12,4,13,3,7,15,14,5,6,2],ev=[5,14,7,0,9,2,11,4,13,6,15,8,1,10,3,12,6,11,3,7,0,13,5,10,14,15,8,12,4,9,1,2,15,5,1,3,7,14,6,9,11,8,12,2,10,0,4,13,8,6,4,1,3,11,15,0,5,12,2,13,9,7,10,14],nv=[11,14,15,12,5,8,7,9,11,13,14,15,6,7,9,8,7,6,8,13,11,9,7,15,7,12,15,9,11,7,13,12,11,13,6,7,14,9,13,15,14,8,13,6,5,12,7,5,11,12,14,15,14,15,9,8,9,14,5,6,8,6,5,12],iv=[8,9,9,11,13,15,15,5,7,7,8,11,14,14,12,6,9,13,15,7,12,8,9,11,7,7,12,7,6,15,13,11,9,7,15,11,8,6,6,14,12,13,5,14,13,13,7,5,15,5,8,11,14,14,6,14,6,9,12,9,12,5,15,8],rv=[0,1518500249,1859775393,2400959708],sv=[1352829926,1548603684,1836072691,0];qd=(n,t)=>n<<t|n>>>32-t});function hv(n){if(!(n instanceof Uint8Array)||n.length>15)throw Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u043A\u043B\u044E\u0447 \u0444\u043E\u0440\u043C\u0430\u0442\u0430 PRO100.");let t=new Uint8Array(15);t.set(n);let e=new Uint8Array(60),i=new Uint8Array(60);for(let a=0;a<60;a++)e[a]=t[a%15];let r=11,s=0;for(let a=0;a<9;a++){for(let l=0;l<3;l++)i[s++]=t[r],r=(r+1)%15;if(i[s++]=t[r],r=(r+9)%15,r===12)break;i[s++]=t[r++],i[s++]=t[r++],i[s++]=t[r],r=(r+9)%15}if(s!==60)throw Error("\u041E\u0448\u0438\u0431\u043A\u0430 \u0442\u0430\u0431\u043B\u0438\u0446\u044B \u0444\u043E\u0440\u043C\u0430\u0442\u0430 PRO100.");function o(a,l,c,u,h){let d=a[l],g=a[l+1],x=a[l+2],v=a[l+3],y=a[l+4],w=a[l+5],M=a[l+6],m=a[l+7],f=0;for(let _=0;_<8;_++,f+=7)y^=De[d^h[f]],w^=De[g^h[f+1]],M^=De[x^h[f+2]],m^=De[v^h[f+3]],g^=De[y^h[f+4]],x^=De[w^y],v^=De[M^h[f+5]],d^=De[m^h[f+6]];y^=De[d^h[f]],w^=De[g^h[f+1]],M^=De[x^h[f+2]],m^=De[v^h[f+3]],c[u]=d,c[u+1]=g,c[u+2]=x,c[u+3]=v,c[u+4]=y,c[u+5]=w,c[u+6]=M,c[u+7]=m}return{encode(a,l,c,u=0){o(a,l,c,u,e)},decode(a,l,c,u=0){o(a,l,c,u,i)}}}function Jd(n,{onProgress:t=()=>{}}={}){let e=n instanceof Uint8Array?n:n instanceof ArrayBuffer?new Uint8Array(n):null;if(!e||e.length<12)throw Error("\u0424\u0430\u0439\u043B PRO100 \u043F\u0443\u0441\u0442 \u0438\u043B\u0438 \u043E\u0431\u0440\u0435\u0437\u0430\u043D.");if(e.length>cv)throw Error("\u0424\u0430\u0439\u043B PRO100 \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0435\u0442 64 \u041C\u0411.");if(new DataView(e.buffer,e.byteOffset,e.byteLength).getUint32(0,!0)!==lv)throw Error("\u042D\u0442\u043E\u0442 \u0444\u0430\u0439\u043B \u043D\u0435 \u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u043C \u043F\u0440\u043E\u0435\u043A\u0442\u043E\u043C PRO100 (.sto).");let i=hv(Yd(uv).subarray(0,15)),r=new Uint8Array(8),s=new Uint8Array(8),o=new Uint8Array(8).fill(255);i.encode(o,0,r);let a=e.subarray(4),l=new Uint8Array(a.length),c=a.length-a.length%8;for(let u=0;u<c;u+=8){i.decode(a,u,s);for(let h=0;h<8;h++)l[u+h]=s[h]^r[h],r[h]^=a[u+h];u%65536===0&&t({percent:5+u/a.length*45,message:"\u0427\u0438\u0442\u0430\u0435\u043C \u0434\u0430\u043D\u043D\u044B\u0435 \u043F\u0440\u043E\u0435\u043A\u0442\u0430 PRO100\u2026"})}if(c<a.length){i.encode(r,0,s);for(let u=0;u<a.length-c;u++)l[c+u]=a[c+u]^s[u]}return l}var cv,lv,uv,De,jd=Qe(()=>{Zd();cv=64*1024*1024,lv=54477866,uv=Uint8Array.from([178,97,227,209,204,139,124,95,227,65,202,80,23,66,12,174,153,174,188,76,64,223,9,43,148,50,171,233,239,2,94,231]),De=Uint8Array.from([32,137,239,188,102,125,221,72,212,68,81,37,86,237,147,149,70,229,17,124,115,207,33,20,122,143,25,215,51,183,138,142,146,211,110,173,1,228,189,14,103,78,162,36,253,167,116,255,158,45,185,50,98,168,250,235,54,141,195,247,240,63,148,2,224,169,214,180,62,22,117,108,19,172,161,159,160,47,43,171,194,175,178,56,196,112,23,220,89,21,164,130,157,8,85,251,216,44,94,179,226,38,90,119,40,202,34,206,35,69,231,246,29,109,74,71,176,6,60,145,65,13,77,151,12,127,95,199,57,101,5,232,150,210,129,24,181,10,121,187,48,193,139,252,219,64,88,233,96,128,80,53,191,144,218,11,106,132,155,104,91,136,31,42,243,66,126,135,30,26,87,186,182,154,242,123,82,166,208,39,152,190,113,205,114,105,225,84,73,163,99,111,204,61,200,217,170,15,198,28,192,254,134,234,222,7,236,248,201,41,177,156,92,131,67,249,245,184,203,9,241,0,27,46,133,174,75,18,93,209,100,120,76,213,16,83,4,107,140,52,58,55,3,244,97,197,238,227,118,49,79,230,223,165,153,59])});function Kd(n,t="nativeElastic"){(!n||typeof n!="object"||Array.isArray(n)||Object.keys(n).some(a=>!["planes","sizeMin","sizeMax","sizeStep"].includes(a)))&&pn(t+": \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0441\u0445\u0435\u043C\u0430"),(!Array.isArray(n.planes)||n.planes.length>Bo.planesPerGroup)&&pn(t+": \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u0435\u0439");let e=new Set,i=n.planes.map((a,l)=>{(!a||typeof a!="object"||Object.keys(a).some(d=>!["axis","position","weight"].includes(d))||!fv.includes(a.axis))&&pn(t+".planes["+l+"]: \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u044C");let c=wl(a.position,t+".position"),u=wl(a.weight,t+".weight");u>0||pn(t+": \u0432\u0435\u0441 \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u043F\u043E\u043B\u043E\u0436\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u043C");let h=a.axis+":"+c;return e.has(h)&&pn(t+": \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u044E\u0449\u0438\u0435 \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u0438"),e.add(h),{axis:a.axis,position:c,weight:u}}),r=Ml(n.sizeMin,t+".sizeMin"),s=Ml(n.sizeMax,t+".sizeMax"),o=Ml(n.sizeStep,t+".sizeStep");for(let a=0;a<3;a++)(r[a]<0||s[a]<=0||r[a]>s[a]||o[a]<0)&&pn(t+": \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0440\u0435\u0447\u0438\u0432\u044B\u0435 \u043F\u0440\u0435\u0434\u0435\u043B\u044B \u0440\u0430\u0437\u043C\u0435\u0440\u043E\u0432");return!i.length&&!r.every((a,l)=>a===s[l])&&pn(t+": \u043F\u0443\u0441\u0442\u044B\u0435 \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u0438 \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u0438 \u043F\u043E\u043B\u043D\u043E\u0441\u0442\u044C\u044E \u0444\u0438\u043A\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u043E\u043C \u0440\u0430\u0437\u043C\u0435\u0440\u0435"),{planes:i,sizeMin:r,sizeMax:s,sizeStep:o}}var Bo,fv,pn,wl,Ml,Qd=Qe(()=>{Bo=Object.freeze({planesPerGroup:512,totalPlanes:16e3,axisWork:4e6,work:2e7,coordinate:1e7,minGap:.001}),fv=["x","y","z"],pn=n=>{throw new Error("PRO100: \u044D\u043B\u0430\u0441\u0442\u0438\u0447\u043D\u043E\u0441\u0442\u044C: "+n)},wl=(n,t)=>((typeof n!="number"||!Number.isFinite(n)||Math.abs(n)>Bo.coordinate)&&pn(t+": \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0447\u0438\u0441\u043B\u043E"),Object.is(n,-0)?0:n),Ml=(n,t)=>((!Array.isArray(n)||n.length!==3)&&pn(t+": \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0432\u0435\u043A\u0442\u043E\u0440 XYZ"),n.map((e,i)=>wl(e,t+"["+i+"]")))});function Q(n){throw new Error(`PRO100: ${n}`)}function Ue(n,t){return(!n||typeof n!="object"||Array.isArray(n))&&Q(`${t}: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043E\u0431\u044A\u0435\u043A\u0442`),n}function Be(n,t,e=""){return n==null?e:((typeof n!="string"||n.length>Tt.stringLength||n.includes("\0"))&&Q(`${t}: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430`),n)}function On(n,t,e=!1){return(typeof n!="number"||!Number.isFinite(n)||Math.abs(n)>Tt.coordinate||e&&n<=0)&&Q(`${t}: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E`),Object.is(n,-0)?0:n}function tp(n,t){(typeof n!="string"&&typeof n!="number"||typeof n=="number"&&!Number.isSafeInteger(n))&&Q(`${t}: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 ID`);let e=String(n);return(!e.trim()||e.length>200||e.includes("\0"))&&Q(`${t}: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 ID`),e}function Fo(n,t,e){let i=n===void 0?e:n;return(!Array.isArray(i)||i.length!==3)&&Q(`${t}: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0432\u0435\u043A\u0442\u043E\u0440 \u0438\u0437 \u0442\u0440\u0451\u0445 \u0447\u0438\u0441\u0435\u043B`),i.map((r,s)=>On(r,`${t}[${s}]`))}function dv(n,t){let e=Fo(n.normal,`${t}.normal`,[0,0,1]),i=Fo(n.up,`${t}.up`,[0,1,0]),r=Math.hypot(...e),s=Math.hypot(...i);(r<1e-9||s<1e-9)&&Q(`${t}: \u043D\u0443\u043B\u0435\u0432\u0430\u044F \u043E\u0441\u044C \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u0430`);let o=e.map(h=>h/r),a=i.map(h=>h/s),l=o.reduce((h,d,g)=>h+d*a[g],0);Math.abs(l)>1e-5&&Q(`${t}: \u043E\u0441\u0438 normal \u0438 up \u0434\u043E\u043B\u0436\u043D\u044B \u0431\u044B\u0442\u044C \u043F\u0435\u0440\u043F\u0435\u043D\u0434\u0438\u043A\u0443\u043B\u044F\u0440\u043D\u044B`);let c=a.map((h,d)=>h-l*o[d]),u=Math.hypot(...c);return{normal:o,up:c.map(h=>h/u)}}function ep(n,t){(!Array.isArray(n)||n.length<3||n.length>Tt.verticesPerPanel)&&Q(`${t}: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043E\u0442 3 \u0434\u043E ${Tt.verticesPerPanel} \u0432\u0435\u0440\u0448\u0438\u043D`);let e=n.map((s,o)=>((!Array.isArray(s)||s.length!==2)&&Q(`${t}[${o}]: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0442\u043E\u0447\u043A\u0430 XY`),s.map((a,l)=>On(a,`${t}[${o}][${l}]`))));e.length>3&&e[0][0]===e.at(-1)[0]&&e[0][1]===e.at(-1)[1]&&e.pop();let i=0,r=e[0];for(let s=0;s<e.length;s++){let o=e[s],a=e[(s+1)%e.length];o[0]===a[0]&&o[1]===a[1]&&Q(`${t}: \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u044E\u0449\u0438\u0435 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u0435 \u0432\u0435\u0440\u0448\u0438\u043D\u044B`),i+=(o[0]-r[0])*(a[1]-r[1])-(o[1]-r[1])*(a[0]-r[0])}return(!Number.isFinite(i)||Math.abs(i)<1e-8)&&Q(`${t}: \u043D\u0443\u043B\u0435\u0432\u0430\u044F \u043F\u043B\u043E\u0449\u0430\u0434\u044C \u043A\u043E\u043D\u0442\u0443\u0440\u0430`),e}function pv(n,t){let e=Ue(n,t);e.sourceUnknownThickness!==void 0&&typeof e.sourceUnknownThickness!="boolean"&&Q(`${t}.sourceUnknownThickness: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435`);let i=e.sourceUnknownThickness===!0,r=On(e.thickness,`${t}.thickness`);(i?r!==0:r<=0)&&Q(`${t}.thickness: \u043D\u0443\u043B\u0435\u0432\u0430\u044F \u0442\u043E\u043B\u0449\u0438\u043D\u0430 \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u044F\u0432\u043D\u043E \u043E\u0431\u043E\u0437\u043D\u0430\u0447\u0435\u043D\u043D\u043E\u0433\u043E \u043C\u0435\u0441\u0442\u0430 \u043A\u0440\u043E\u043C\u043A\u0438 \u0431\u0435\u0437 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0439 \u0442\u043E\u043B\u0449\u0438\u043D\u044B`);let s={name:Be(e.name,`${t}.name`),thickness:r};for(let o of["width","overhung","allowance"])s[o]=e[o]===void 0?0:On(e[o],`${t}.${o}`),s[o]<0&&Q(`${t}.${o}: \u0447\u0438\u0441\u043B\u043E \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u043D\u0435\u043E\u0442\u0440\u0438\u0446\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u043C`);s.sign=Be(e.sign,`${t}.sign`);for(let o of["isTape","clipPanel"])e[o]!==void 0&&typeof e[o]!="boolean"&&Q(`${t}.${o}: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435`);return s.isTape=e.isTape??!0,s.clipPanel=e.clipPanel??!1,i&&(s.clipPanel&&Q(`${t}.clipPanel: \u043C\u0435\u0441\u0442\u043E \u043A\u0440\u043E\u043C\u043A\u0438 \u0431\u0435\u0437 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0439 \u0442\u043E\u043B\u0449\u0438\u043D\u044B \u043D\u0435 \u0434\u043E\u043B\u0436\u043D\u043E \u043F\u043E\u0434\u0440\u0435\u0437\u0430\u0442\u044C \u043F\u0430\u043D\u0435\u043B\u044C`),s.sourceUnknownThickness=!0),s}function np(n,t,e,i){(!Array.isArray(n)||n.length>2)&&Q(`${i}: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A`);let r=new Set,s=new Set(e.map(o=>o.index));return n.map((o,a)=>{let l=Ue(o,`${i}[${a}]`);(!["x","y"].includes(l.axis)||r.has(l.axis))&&Q(`${i}[${a}].axis: \u043D\u0435\u0432\u0435\u0440\u043D\u0430\u044F \u0438\u043B\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u0430\u044F \u043E\u0441\u044C`),r.add(l.axis),l.count!==1&&l.count!==2&&Q(`${i}[${a}].count: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F 1 \u0438\u043B\u0438 2`),["resolved","choice-required","unsupported-contour"].includes(l.status)||Q(`${i}[${a}].status: \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u043E\u0435 \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435`);let c=l.candidateEdgeIndexes;return(!Array.isArray(c)||c.length>2||c.some(u=>!Number.isInteger(u)||u<0||u>=t)||new Set(c).size!==c.length)&&Q(`${i}[${a}].candidateEdgeIndexes: \u043D\u0435\u0432\u0435\u0440\u043D\u044B\u0435 \u0438\u043B\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u044B\u0435 \u0438\u043D\u0434\u0435\u043A\u0441\u044B`),l.status!=="unsupported-contour"&&c.length!==2&&Q(`${i}[${a}]: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0434\u0432\u0435 \u0432\u043E\u0437\u043C\u043E\u0436\u043D\u044B\u0435 \u0441\u0442\u043E\u0440\u043E\u043D\u044B \u043A\u043E\u043D\u0442\u0443\u0440\u0430`),l.status==="choice-required"&&l.count!==1&&Q(`${i}[${a}]: \u0432\u044B\u0431\u043E\u0440 \u0441\u0442\u043E\u0440\u043E\u043D\u044B \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u043E\u0434\u043D\u043E\u0439 \u043A\u0440\u043E\u043C\u043A\u0438`),l.status==="resolved"&&c.filter(u=>s.has(u)).length!==l.count&&Q(`${i}[${a}]: \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043A\u0440\u043E\u043C\u043E\u043A \u043D\u0435 \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0442 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u043C\u0443 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u0443`),{axis:l.axis,count:l.count,candidateEdgeIndexes:c.slice(),status:l.status}})}function mv(n,t){(!Array.isArray(n.vertices)||n.vertices.length<3||n.vertices.length>Tt.meshVertices)&&Q(`${t}.vertices: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u0432\u0435\u0440\u0448\u0438\u043D`),(!Array.isArray(n.triangles)||!n.triangles.length||n.triangles.length>Tt.meshTriangles)&&Q(`${t}.triangles: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432`);let e=n.vertices.map((r,s)=>Fo(r,`${t}.vertices[${s}]`)),i=n.triangles.map((r,s)=>((!Array.isArray(r)||r.length!==3||r.some(o=>!Number.isInteger(o)||o<0||o>=e.length)||new Set(r).size!==3)&&Q(`${t}.triangles[${s}]: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0435 \u0438\u043D\u0434\u0435\u043A\u0441\u044B \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u0430`),r.slice()));return{vertices:e,triangles:i}}function gv(n,t,e){return(!Array.isArray(n)||n.length!==t)&&Q(`${e}: UV \u0434\u043E\u043B\u0436\u043D\u044B \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u043E\u0432\u0430\u0442\u044C \u043A\u0430\u0436\u0434\u043E\u043C\u0443 \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u0443`),n.map((i,r)=>((!Array.isArray(i)||i.length!==3)&&Q(`${e}[${r}]: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0442\u0440\u0438 UV-\u0442\u043E\u0447\u043A\u0438`),i.map((s,o)=>((!Array.isArray(s)||s.length!==2||s.some(a=>typeof a!="number"||!Number.isFinite(a)||!Number.isFinite(Math.fround(a))))&&Q(`${e}[${r}][${o}]: \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F UV-\u0442\u043E\u0447\u043A\u0430`),s.slice()))))}function xv(n,t){let e=Ue(n,t);(!Array.isArray(e.matrix)||e.matrix.length!==16)&&Q(`${t}.matrix: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043C\u0430\u0442\u0440\u0438\u0446\u0430 \u0438\u0437 16 \u0447\u0438\u0441\u0435\u043B`);let i=e.matrix.map((r,s)=>((typeof r!="number"||!Number.isFinite(r))&&Q(`${t}.matrix[${s}]: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E`),r));return(!Number.isInteger(e.rotation)||e.rotation<0||e.rotation>255)&&Q(`${t}.rotation: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0439 \u0431\u0430\u0439\u0442`),(!Array.isArray(e.alignment)||e.alignment.length!==2||e.alignment.some(r=>!Number.isInteger(r)||r<0||r>255))&&Q(`${t}.alignment: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0434\u0432\u0430 \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0445 \u0431\u0430\u0439\u0442\u0430`),{matrix:i,rotation:e.rotation,alignment:e.alignment.slice()}}function ip(n,t){let e=n==null?{}:Ue(n,t);return{name:Be(e.name,`${t}.name`),texturePath:Be(e.texturePath,`${t}.texturePath`),...e.sourceTexture===void 0?{}:{sourceTexture:xv(e.sourceTexture,`${t}.sourceTexture`)}}}function _v(n,t){let e=Ue(n,t),i=Be(e.code,`${t}.code`),r=Be(e.message,`${t}.message`);(!/^[a-z][a-z0-9.-]{0,99}$/.test(i)||!r||!["info","approximation","attention"].includes(e.severity))&&Q(`${t}: \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0435`);let s={code:i,severity:e.severity,message:r};return e.count!==void 0&&((!Number.isSafeInteger(e.count)||e.count<0||e.count>1e9)&&Q(`${t}.count: \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E`),s.count=e.count),e.toleranceMm!==void 0&&(s.toleranceMm=On(e.toleranceMm,`${t}.toleranceMm`,!0)),s}function Sl(n,t,e=!0){(!Array.isArray(n)||!n.length||n.length>Tt.verticesPerPanel)&&Q(`${t}: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432`);let i=(o,a)=>((!Array.isArray(o)||o.length!==2)&&Q(`${a}: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0442\u043E\u0447\u043A\u0430 XY`),o.map((l,c)=>On(l,`${a}[${c}]`))),r=(o,a)=>Math.hypot(o[0]-a[0],o[1]-a[1])<=1e-6,s=n.map((o,a)=>{let l=Ue(o,`${t}[${a}]`);l.type!=="line"&&l.type!=="arc"&&Q(`${t}[${a}]: \u043D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u044D\u043B\u0435\u043C\u0435\u043D\u0442 \u043A\u043E\u043D\u0442\u0443\u0440\u0430`);let c={type:l.type,from:i(l.from,`${t}[${a}].from`),to:i(l.to,`${t}[${a}].to`)};if(r(c.from,c.to)&&Q(`${t}[${a}]: \u043D\u0443\u043B\u0435\u0432\u0430\u044F \u0434\u043B\u0438\u043D\u0430 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430 \u043A\u043E\u043D\u0442\u0443\u0440\u0430`),l.type==="arc"){c.center=i(l.center,`${t}[${a}].center`),typeof l.ccw!="boolean"&&Q(`${t}[${a}].ccw: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435`),c.ccw=l.ccw;let u=Math.hypot(c.from[0]-c.center[0],c.from[1]-c.center[1]),h=Math.hypot(c.to[0]-c.center[0],c.to[1]-c.center[1]);(u<=1e-6||Math.abs(u-h)>Math.max(1e-6,u*1e-7))&&Q(`${t}[${a}]: \u043D\u0435\u0441\u043E\u0432\u043F\u0430\u0434\u0430\u044E\u0449\u0438\u0435 \u0440\u0430\u0434\u0438\u0443\u0441\u044B \u0434\u0443\u0433\u0438`)}return c});for(let o=0;o<s.length-(e?0:1);o++)r(s[o].to,s[(o+1)%s.length].from)||Q(`${t}: \u043A\u043E\u043D\u0442\u0443\u0440 \u043D\u0435 \u0437\u0430\u043C\u043A\u043D\u0443\u0442 \u0438\u043B\u0438 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u0442 \u0440\u0430\u0437\u0440\u044B\u0432`);return!e&&r(s.at(-1).to,s[0].from)&&Q(`${t}: \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u044F \u0434\u043E\u043B\u0436\u043D\u0430 \u0431\u044B\u0442\u044C \u043D\u0435\u0437\u0430\u043C\u043A\u043D\u0443\u0442\u043E\u0439`),s}function yv(n,t,e,i){(!Array.isArray(n)||n.length>Tt.nativeCutsPerPanel)&&Q(`${e}: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u043F\u0430\u0437\u043E\u0432`),(i.cuts+=n.length)>Tt.totalNativeCuts&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u043E \u043E\u0431\u0449\u0435\u0435 \u0447\u0438\u0441\u043B\u043E \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u043F\u0430\u0437\u043E\u0432");let r=(s,o,a)=>{(!Array.isArray(s)||(i.segments+=s.length)>Tt.totalNativeCutSegments)&&Q(`${o}: \u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u043E \u0447\u0438\u0441\u043B\u043E \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u043F\u0430\u0437\u043E\u0432`);for(let[l,c]of s.entries()){Ue(c,`${o}[${l}]`);let u=c.type==="arc"?["type","from","to","center","ccw"]:["type","from","to"];Object.keys(c).some(h=>!u.includes(h))&&Q(`${o}[${l}]: \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430 \u043F\u0430\u0437\u0430`)}return Sl(s,o,a)};return n.map((s,o)=>{let a=`${e}[${o}]`,l=Ue(s,a);Object.keys(l).some(m=>!["name","sign","front","section","trajectories"].includes(m))&&Q(`${a}: \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u043F\u0430\u0437\u0430`),typeof l.front!="boolean"&&Q(`${a}.front: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435`);let c=r(l.section,`${a}.section`,!0),u=c[0].from,h=[],d=0,g=m=>(m%(2*Math.PI)+2*Math.PI)%(2*Math.PI);for(let m of c){let f=m.from.map((p,R)=>p-u[R]),_=m.to.map((p,R)=>p-u[R]);if(h.push(m.from,m.to),m.type==="line")d+=f[0]*_[1]-f[1]*_[0];else{let p=m.center.map((A,T)=>A-u[T]),R=Math.hypot(f[0]-p[0],f[1]-p[1]),E=Math.atan2(f[1]-p[1],f[0]-p[0]),b=Math.atan2(_[1]-p[1],_[0]-p[0]),S=m.ccw?g(b-E):-g(E-b);d+=p[0]*(_[1]-f[1])-p[1]*(_[0]-f[0])+R*R*S;for(let A of[0,Math.PI/2,Math.PI,3*Math.PI/2])(m.ccw?g(A-E):g(E-A))<=Math.abs(S)+1e-10&&h.push([m.center[0]+R*Math.cos(A),m.center[1]+R*Math.sin(A)])}}(!Number.isFinite(d)||Math.abs(d)<1e-8)&&Q(`${a}.section: \u043D\u0443\u043B\u0435\u0432\u0430\u044F \u043F\u043B\u043E\u0449\u0430\u0434\u044C \u0441\u0435\u0447\u0435\u043D\u0438\u044F`);let x=Math.min(...h.map(m=>m[1])),v=Math.max(...h.map(m=>m[1]));(h.some(m=>m.some(f=>!Number.isFinite(f)||Math.abs(f)>Tt.coordinate))||Math.min(t,v)-Math.max(0,x)<=1e-6)&&Q(`${a}.section: \u0441\u0435\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u043F\u0435\u0440\u0435\u0441\u0435\u043A\u0430\u0435\u0442 \u0442\u043E\u043B\u0449\u0438\u043D\u0443 \u043F\u0430\u043D\u0435\u043B\u0438`),(!Array.isArray(l.trajectories)||!l.trajectories.length||l.trajectories.length>Tt.nativeCutPaths)&&Q(`${a}.trajectories: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u0439`),(i.paths+=l.trajectories.length)>Tt.totalNativeCutPaths&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u043E \u043E\u0431\u0449\u0435\u0435 \u0447\u0438\u0441\u043B\u043E \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u0439 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u043F\u0430\u0437\u043E\u0432");let y=l.trajectories.map((m,f)=>r(m,`${a}.trajectories[${f}]`,!1)),w=y.reduce((m,f)=>m+f.length,0);(i.work+=w*w+c.length*w)>Tt.nativeCutWork&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u0430 \u0441\u043B\u043E\u0436\u043D\u043E\u0441\u0442\u044C \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u043F\u0430\u0437\u043E\u0432");let M=(m,f)=>Math.hypot(m[0]-f[0],m[1]-f[1])<=.04;for(let m=0;m<y.length;m++){for(let f of y[m]){let _=Math.hypot(f.to[0]-f.from[0],f.to[1]-f.from[1]);if(f.type==="arc"){let p=Math.hypot(f.from[0]-f.center[0],f.from[1]-f.center[1]),R=Math.atan2(f.from[1]-f.center[1],f.from[0]-f.center[0]),E=Math.atan2(f.to[1]-f.center[1],f.to[0]-f.center[0]),b=f.ccw?g(E-R):g(R-E);_=2*p*Math.sin(b/Math.max(4,Math.ceil(b/(Math.PI/24)))/2)}_<=.04&&Q(`${a}.trajectories[${m}]: \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0439 \u0443\u0447\u0430\u0441\u0442\u043E\u043A \u0434\u043B\u044F \u0442\u043E\u0447\u043D\u043E\u0433\u043E \u043F\u043E\u0441\u0442\u0440\u043E\u0435\u043D\u0438\u044F \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u0438`)}M(y[m].at(-1).to,y[m][0].from)&&Q(`${a}.trajectories[${m}]: \u043D\u0435\u043E\u0434\u043D\u043E\u0437\u043D\u0430\u0447\u043D\u043E \u0437\u0430\u043C\u043A\u043D\u0443\u0442\u0430\u044F \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u044F`);for(let f=0;f<m;f++)y[m].some(_=>y[f].some(p=>M(_.to,p.from)||M(p.to,_.from)))&&Q(`${a}.trajectories: \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u0438 \u0441\u043E\u0435\u0434\u0438\u043D\u044F\u044E\u0442\u0441\u044F; \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043E\u0434\u043D\u0430 \u044F\u0432\u043D\u0430\u044F \u0441\u0432\u044F\u0437\u0430\u043D\u043D\u0430\u044F \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u044F`)}return{name:Be(l.name,`${a}.name`),sign:Be(l.sign,`${a}.sign`),front:l.front,section:c,trajectories:y}})}function El(n){let t=n[0];return n.reduce((e,i,r)=>{let s=n[(r+1)%n.length];return e+(i[0]-t[0])*(s[1]-t[1])-(i[1]-t[1])*(s[0]-t[0])},0)}function vv(n,t,e,i){let r=t[0]-n[0],s=t[1]-n[1],o=i[0]-e[0],a=i[1]-e[1],l=e[0]-n[0],c=e[1]-n[1],u=r*a-s*o;if(Math.abs(u)<=1e-12*Math.hypot(r,s)*Math.hypot(o,a))return null;let h=(l*a-c*o)/u,d=(l*s-c*r)/u;return h<=1e-9||h>=1-1e-9||d<=1e-9||d>=1-1e-9?null:[n[0]+h*r,n[1]+h*s]}function rp(n,t,e,i,r){let s=u=>El(u)/2,o=new Set(n.sourceSegments.map(u=>u.start)),a=Math.sign(s(n.contour)),l=[],c=t.map(u=>{let h=u.sourceSegments,d=h.length,g;for(let x=0;x<d;x++){let v=h[x],y=h[(x+1)%d],w=h[(x+2)%d];if(v.kind!==0||y.kind!==0||w.kind!==0||!o.has(y.start)&&!o.has(w.start))continue;let M=h[(x+3)%d],m=vv(v.start,y.start,w.start,M.start);if(!m)continue;let f=e([{...v,start:m},y,w]);if(s(f.contour)*a<=1e-8)continue;let _=[{...w,start:m}];for(let R=3;R<=d;R++)_.push(h[(x+R)%d]);let p=e(_);if(!(s(p.contour)*a>=-1e-8)){if(g)throw new Error(`\u041D\u0435\u043E\u0434\u043D\u043E\u0437\u043D\u0430\u0447\u043D\u044B\u0439 \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${i}\xBB.`);g=p,l.push({contour:f.contour.slice().reverse()})}}return g??u});return l.length&&sp(n.contour,[...c,...l],`\u0434\u0435\u0442\u0430\u043B\u044C \xAB${i}\xBB, \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0439 \u043A\u043E\u043D\u0442\u0443\u0440`,r),{holes:c,repairs:l.length}}function sp(n,t,e,i){let s=(u,h,d)=>(h[0]-u[0])*(d[1]-u[1])-(h[1]-u[1])*(d[0]-u[0]),o=(u,h,d)=>{let g=s(u,h,d),x=1e-7*Math.max(1,Math.hypot(h[0]-u[0],h[1]-u[1]));return Math.abs(g)<=x?0:Math.sign(g)},a=(u,h)=>{let d=!1;for(let g=0;g<h.length;g++){let x=h[g],v=h[(g+1)%h.length];if(o(x,v,u)===0&&u[0]>=Math.min(x[0],v[0])-1e-7&&u[0]<=Math.max(x[0],v[0])+1e-7&&u[1]>=Math.min(x[1],v[1])-1e-7&&u[1]<=Math.max(x[1],v[1])+1e-7)return 0;x[1]>u[1]!=v[1]>u[1]&&u[0]<(v[0]-x[0])*(u[1]-x[1])/(v[1]-x[1])+x[0]&&(d=!d)}return d?1:-1},l=(u,h,d=!1)=>{for(let g=0;g<u.length;g++)for(let x=d?g+1:0;x<h.length;x++){if(i&&++i.checks>Tt.contourIntersectionChecks&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u0430 \u0441\u043B\u043E\u0436\u043D\u043E\u0441\u0442\u044C \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0445 \u043A\u043E\u043D\u0442\u0443\u0440\u043E\u0432"),d&&(x===g+1||g===0&&x===u.length-1))continue;let v=u[g],y=u[(g+1)%u.length],w=h[x],M=h[(x+1)%h.length];if(Math.max(v[0],y[0])<Math.min(w[0],M[0])-1e-7||Math.max(w[0],M[0])<Math.min(v[0],y[0])-1e-7||Math.max(v[1],y[1])<Math.min(w[1],M[1])-1e-7||Math.max(w[1],M[1])<Math.min(v[1],y[1])-1e-7)continue;let m=o(v,y,w),f=o(v,y,M),_=o(w,M,v),p=o(w,M,y);if(m*f<0&&_*p<0)return!0;if(m===0&&f===0&&_===0&&p===0){let R=Math.abs(y[0]-v[0])>=Math.abs(y[1]-v[1])?0:1;if(Math.min(Math.max(v[R],y[R]),Math.max(w[R],M[R]))-Math.max(Math.min(v[R],y[R]),Math.min(w[R],M[R]))>1e-7)return!0}}return!1},c=Math.sign(El(n));for(let u=0;u<t.length;u++){let h=t[u].contour;Math.sign(El(h))===c&&Q(`${e}[${u}]: \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0435\u0433\u043E \u043A\u043E\u043D\u0442\u0443\u0440\u0430 \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u043F\u043E\u043B\u043E\u0436\u043D\u043E \u0432\u043D\u0435\u0448\u043D\u0435\u043C\u0443`),(h.some(d=>a(d,n)<0)||l(n,h)||l(h,h,!0))&&Q(`${e}[${u}]: \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u043F\u0430\u043D\u0435\u043B\u044C \u0438\u043B\u0438 \u043F\u0435\u0440\u0435\u0441\u0435\u043A\u0430\u0435\u0442\u0441\u044F`);for(let d=0;d<u;d++){let g=t[d].contour;(l(h,g)||h.some(x=>a(x,g)>0)||g.some(x=>a(x,h)>0))&&Q(`${e}[${u}]: \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0435 \u043A\u043E\u043D\u0442\u0443\u0440\u044B \u043F\u0435\u0440\u0435\u043A\u0440\u044B\u0432\u0430\u044E\u0442\u0441\u044F`)}}}function op(n){let t=Ue(n,"\u043F\u0440\u043E\u0435\u043A\u0442");(!Array.isArray(t.objects)||t.objects.length===0||t.objects.length>Tt.objects)&&Q(`\u0447\u0438\u0441\u043B\u043E \u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432 \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u043E\u0442 1 \u0434\u043E ${Tt.objects}`);let e=new Set,i=new Map,r=new Set(["edge-unknown-thickness","edge-side-choice","edge-unmapped-contour","polygonal-objects","texture-files-local"]),s=new Set;if(t.notices!==void 0&&((!Array.isArray(t.notices)||t.notices.length>1e3)&&Q("notices: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A"),t.notices.forEach((N,D)=>{let U=_v(N,`notices[${D}]`);r.has(U.code)?s.add(U.message):i.set(U.code,U)})),t.warnings!==void 0){(!Array.isArray(t.warnings)||t.warnings.length>1e3)&&Q("warnings: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A");for(let N of t.warnings){let D=Be(N,"warnings[]");s.has(D)||e.add(D)}}let o=0,a=0,l=0,c=0,u=0,h=0,d=0,g=0,x=0,v={checks:0},y={cuts:0,segments:0,paths:0,work:0},w=new WeakMap,M=new WeakMap,m=0,f=t.objects.map((N,D)=>{let U=`objects[${D}]`,B=Ue(N,U);B.kind!=="group"&&B.kind!=="panel"&&B.kind!=="mesh"&&Q(`${U}: \u043D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u0442\u0438\u043F ${String(B.kind)}`);let F={id:tp(B.id,`${U}.id`),parentId:B.parentId===null||B.parentId===void 0?null:tp(B.parentId,`${U}.parentId`),kind:B.kind,name:Be(B.name,`${U}.name`),position:Fo(B.position,`${U}.position`,[0,0,0]),...dv(B,U)};B.sourceLocks!==void 0&&((!Array.isArray(B.sourceLocks)||B.sourceLocks.length!==3||B.sourceLocks.some($=>typeof $!="boolean"))&&Q(`${U}.sourceLocks: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0442\u0440\u0438 \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F XYZ`),F.sourceLocks=B.sourceLocks.slice());for(let $ of["sourceEditingLocked","sourcePositionLocked"])B[$]!==void 0&&(typeof B[$]!="boolean"&&Q(`${U}.${$}: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435`),F[$]=B[$]);B.sourceUid!==void 0&&(F.sourceUid=Be(B.sourceUid,`${U}.sourceUid`)),B.sourceEntityType!==void 0&&((B.kind!=="mesh"||!["TMeshedShape","TDiagonal"].includes(B.sourceEntityType))&&Q(`${U}.sourceEntityType: \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C \u0442\u043E\u043B\u044C\u043A\u043E \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0439 TMeshedShape \u0438\u043B\u0438 TDiagonal \u0443 \u043F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u043E\u0431\u044A\u0435\u043A\u0442\u0430`),F.sourceEntityType=B.sourceEntityType),B.sourceBounds!==void 0&&((!Array.isArray(B.sourceBounds)||B.sourceBounds.length!==6)&&Q(`${U}.sourceBounds: \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0448\u0435\u0441\u0442\u044C \u0447\u0438\u0441\u0435\u043B`),F.sourceBounds=B.sourceBounds.map(($,W)=>On($,`${U}.sourceBounds[${W}]`))),B.nativeElastic!==void 0&&(B.kind!=="group"&&Q(`${U}.nativeElastic: \u044D\u043B\u0430\u0441\u0442\u0438\u0447\u043D\u043E\u0441\u0442\u044C \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0443 \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u043D\u043E\u0439 \u0433\u0440\u0443\u043F\u043F\u044B`),F.nativeElastic=Kd(B.nativeElastic,`${U}.nativeElastic`),m+=F.nativeElastic.planes.length,m>Bo.totalPlanes&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u043E \u043E\u0431\u0449\u0435\u0435 \u0447\u0438\u0441\u043B\u043E \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u0435\u0439 \u044D\u043B\u0430\u0441\u0442\u0438\u0447\u043D\u043E\u0441\u0442\u0438")),B.kind!=="panel"&&B.nativeCuts!==void 0&&(!Array.isArray(B.nativeCuts)||B.nativeCuts.length)&&Q(`${U}.nativeCuts: \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u043F\u0430\u0437\u044B \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u043F\u0430\u043D\u0435\u043B\u0438`);for(let $ of["holes","cuts","cutouts","drillings"])B[$]!==void 0&&(!Array.isArray(B[$])||B[$].length)&&Q(`${U}.${$}: \u043F\u0435\u0440\u0435\u043D\u043E\u0441 \u044D\u0442\u043E\u0439 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F`);if(B.kind==="panel"){F.contour=ep(B.contour,`${U}.contour`),B.contourSegments!==void 0&&(F.contourSegments=Sl(B.contourSegments,`${U}.contourSegments`)),o+=F.contour.length,a+=F.contourSegments?.length??F.contour.length,B.contourHoles!==void 0&&((!Array.isArray(B.contourHoles)||B.contourHoles.length>Tt.contourHolesPerPanel)&&Q(`${U}.contourHoles: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A`),F.contourHoles=B.contourHoles.map((W,H)=>{let j=`${U}.contourHoles[${H}]`,st=Ue(W,j),q={contour:ep(st.contour,`${j}.contour`)};return st.contourSegments!==void 0&&(q.contourSegments=Sl(st.contourSegments,`${j}.contourSegments`)),o+=q.contour.length,a+=q.contourSegments?.length??q.contour.length,(o>Tt.totalVertices||a>Tt.totalVertices)&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u043E \u043E\u0431\u0449\u0435\u0435 \u0447\u0438\u0441\u043B\u043E \u0432\u0435\u0440\u0448\u0438\u043D \u0438\u043B\u0438 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432 \u043A\u043E\u043D\u0442\u0443\u0440\u0430"),q}),sp(F.contour,F.contourHoles,`${U}.contourHoles`,v)),(o>Tt.totalVertices||a>Tt.totalVertices)&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u043E \u043E\u0431\u0449\u0435\u0435 \u0447\u0438\u0441\u043B\u043E \u0432\u0435\u0440\u0448\u0438\u043D \u0438\u043B\u0438 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u043E\u0432 \u043A\u043E\u043D\u0442\u0443\u0440\u0430"),F.thickness=On(B.thickness,`${U}.thickness`,!0),B.nativeCuts!==void 0&&(F.nativeCuts=yv(B.nativeCuts,F.thickness,`${U}.nativeCuts`,y)),F.material=ip(B.material,`${U}.material`),F.material.name||e.add("\u0423 \u0447\u0430\u0441\u0442\u0438 \u043F\u0430\u043D\u0435\u043B\u0435\u0439 \u0432 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u043C \u043F\u0440\u043E\u0435\u043A\u0442\u0435 \u043D\u0435 \u0437\u0430\u0434\u0430\u043D\u043E \u0438\u043C\u044F \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u0430."),B.edges!==void 0&&(!Array.isArray(B.edges)||B.edges.length>Tt.edgesPerPanel)&&Q(`${U}.edges: \u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A`);let $=new Set;F.edges=(B.edges??[]).map((W,H)=>(Ue(W,`${U}.edges[${H}]`),(!Number.isInteger(W.index)||W.index<0||W.index>=(F.contourSegments?.length??F.contour.length)||$.has(W.index))&&Q(`${U}.edges[${H}]: \u043D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u0438\u043B\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u044B\u0439 \u0438\u043D\u0434\u0435\u043A\u0441 \u043A\u0440\u043E\u043C\u043A\u0438`),$.add(W.index),{index:W.index,material:pv(W.material,`${U}.edges[${H}].material`)})),B.sourceEdging!==void 0&&(F.sourceEdging=np(B.sourceEdging,F.contourSegments?.length??F.contour.length,F.edges,`${U}.sourceEdging`)),l++}else if(B.kind==="mesh"){let $=Array.isArray(B.vertices)?w.get(B.vertices):null,W=$?.get(B.triangles);if(W||(W=mv(B,U),d+=W.vertices.length,g+=W.triangles.length,(d>Tt.uniqueMeshVertices||g>Tt.uniqueMeshTriangles)&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u0440\u0430\u0437\u043C\u0435\u0440 \u0443\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u043E\u0439 \u043F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0439 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438"),$||($=new WeakMap,w.set(B.vertices,$)),$.set(B.triangles,W),x++),Object.assign(F,W),B.triangleUvs!==void 0){let H=Array.isArray(B.triangleUvs)?M.get(B.triangleUvs):null;H||(H=gv(B.triangleUvs,F.triangles.length,`${U}.triangleUvs`),M.set(B.triangleUvs,H)),H.length!==F.triangles.length&&Q(`${U}.triangleUvs: UV \u0434\u043E\u043B\u0436\u043D\u044B \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u043E\u0432\u0430\u0442\u044C \u043A\u0430\u0436\u0434\u043E\u043C\u0443 \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u0443`),F.triangleUvs=H}u+=F.vertices.length,h+=F.triangles.length,(u>Tt.totalMeshVertices||h>Tt.totalMeshTriangles)&&Q("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u043E\u0431\u0449\u0438\u0439 \u0440\u0430\u0437\u043C\u0435\u0440 \u043F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0439 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438"),F.material=ip(B.material,`${U}.material`),B.sourceEdging!==void 0&&(F.sourceEdging=np(B.sourceEdging,0,[],`${U}.sourceEdging`),F.sourceEdging.some(H=>H.status!=="unsupported-contour")&&Q(`${U}.sourceEdging: \u043F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u0430\u044F \u0434\u0435\u0442\u0430\u043B\u044C \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043A\u0440\u043E\u043C\u043A\u0438 \u043D\u0430 \u0440\u0451\u0431\u0440\u0430 \u0441\u0435\u0442\u043A\u0438`)),c++}return F});l===0&&c===0&&Q("\u043F\u0440\u043E\u0435\u043A\u0442 \u043D\u0435 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u0442 \u043F\u0430\u043D\u0435\u043B\u0435\u0439 \u0438\u043B\u0438 \u043F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0445 \u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432");let _=new Map;for(let N of f)_.has(N.id)&&Q(`\u043F\u043E\u0432\u0442\u043E\u0440\u043D\u044B\u0439 ID ${N.id}`),_.set(N.id,N);let p=new Map,R=[];function E(N,D){if(D>Tt.hierarchyDepth&&Q("\u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u0430\u044F \u0433\u043B\u0443\u0431\u0438\u043D\u0430 \u0433\u0440\u0443\u043F\u043F"),p.get(N.id)!==2){if(p.get(N.id)===1&&Q("\u0446\u0438\u043A\u043B\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0441\u0442\u044C \u0433\u0440\u0443\u043F\u043F"),p.set(N.id,1),N.parentId!==null){let U=_.get(N.parentId);(!U||U.kind!=="group")&&Q(`\u043E\u0431\u044A\u0435\u043A\u0442 ${N.id}: \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u0433\u0440\u0443\u043F\u043F\u0430-\u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446 ${N.parentId}`),E(U,D+1)}p.set(N.id,2),R.push(N)}}for(let N of f)E(N,0);let b=new Map;for(let N of R){let D=N.parentId===null?1:b.get(N.parentId)+1;D>Tt.hierarchyDepth&&Q("\u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u0430\u044F \u0433\u043B\u0443\u0431\u0438\u043D\u0430 \u0433\u0440\u0443\u043F\u043F"),b.set(N.id,D)}let S=(N,D,U,B)=>i.set(N,{code:N,severity:D,message:U,count:B}),A=f.reduce((N,D)=>N+(D.edges??[]).filter(U=>U.material.sourceUnknownThickness).length,0),T=f.reduce((N,D)=>N+(D.sourceEdging??[]).filter(U=>U.status==="choice-required").length,0),C=f.filter(N=>N.sourceEdging?.some(D=>D.status==="unsupported-contour")).length,P=f.filter(N=>N.material?.texturePath).length;A&&S("edge-unknown-thickness","attention","\u041C\u0435\u0441\u0442\u0430 \u043A\u0440\u043E\u043C\u043A\u0438 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u044B \u0431\u0435\u0437 \u0437\u0430\u0434\u0430\u043D\u043D\u043E\u0439 \u0432 PRO100 \u0442\u043E\u043B\u0449\u0438\u043D\u044B; \u043F\u043E\u0434\u0440\u0435\u0437\u043A\u0430 \u043F\u0430\u043D\u0435\u043B\u0435\u0439 \u043E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u0430.",A),T&&S("edge-side-choice","attention",`\u0414\u043B\u044F ${T} \u043A\u0440\u043E\u043C\u043E\u043A PRO100 \u0445\u0440\u0430\u043D\u0438\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \xAB\u043E\u0434\u043D\u0430 \u0438\u0437 \u0434\u0432\u0443\u0445 \u0441\u0442\u043E\u0440\u043E\u043D\xBB. \u041D\u0443\u0436\u0435\u043D \u0432\u044B\u0431\u043E\u0440 \u0441\u0442\u043E\u0440\u043E\u043D\u044B.`,T),C&&S("edge-unmapped-contour","attention",`\u0423 ${C} \u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432 \u0435\u0441\u0442\u044C \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043A\u0440\u043E\u043C\u043E\u043A, \u043D\u043E \u0444\u0438\u0433\u0443\u0440\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0438\u043B\u0438 \u0441\u0435\u0442\u043A\u0430 \u043D\u0435 \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u044E\u0442 \u0442\u043E\u0447\u043D\u043E \u0441\u043E\u043F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u043E\u0440\u043E\u043D\u044B. \u042D\u0442\u0438 \u043A\u0440\u043E\u043C\u043A\u0438 \u0442\u0440\u0435\u0431\u0443\u044E\u0442 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438.`,C),c&&S("polygonal-objects","info",`\u041F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0435 \u043E\u0431\u044A\u0435\u043A\u0442\u044B (${c}) \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B 3D-\u0441\u0435\u0442\u043A\u0430\u043C\u0438. \u042D\u0442\u043E \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044F \u0444\u043E\u0440\u043C\u044B, \u0430 \u043D\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u043F\u0430\u043D\u0435\u043B\u0438 \u0438\u043B\u0438 \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u0438 \u043F\u0440\u0438\u0441\u0430\u0434\u043A\u0438.`,c),P&&S("texture-files-local","info","\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u0435 \u043F\u0443\u0442\u0438 \u0442\u0435\u043A\u0441\u0442\u0443\u0440. \u0414\u043B\u044F \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0439 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B; \u043F\u0443\u0442\u0438 \u0441\u0430\u043C\u0438 \u043F\u043E \u0441\u0435\u0431\u0435 \u043D\u0435 \u0437\u0430\u0433\u0440\u0443\u0436\u0430\u044E\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F.",P),i.size>1e3&&Q("notices: \u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D\u043E \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0439");for(let N of i.values())N.severity==="attention"&&e.add(N.message);return{name:Be(t.name,"name","\u0418\u043C\u043F\u043E\u0440\u0442 PRO100"),objects:R,warnings:[...e].filter(Boolean),notices:[...i.values()],panelCount:l,groupCount:f.length-l-c,meshCount:c,meshGeometryCount:x,nativeCutCount:y.cuts,nativeElasticGroupCount:f.filter(N=>N.nativeElastic).length}}var Tt,Al=Qe(()=>{Qd();Tt=Object.freeze({objects:3e4,verticesPerPanel:4096,totalVertices:2e5,contourHolesPerPanel:1024,nativeCutsPerPanel:256,nativeCutPaths:256,totalNativeCutPaths:1024,nativeCutWork:2e5,totalNativeCuts:4096,totalNativeCutSegments:1e5,contourIntersectionChecks:25e6,edgesPerPanel:4096,hierarchyDepth:128,stringLength:16384,coordinate:1e7,meshVertices:1e6,meshTriangles:1e6,totalMeshVertices:3e6,totalMeshTriangles:3e6,uniqueMeshVertices:1e6,uniqueMeshTriangles:2e6,scriptCharacters:80*1024*1024})});function ps(n,t,e=2){let i=t&&t.length,r=i?t[0]*e:n.length,s=cp(n,0,r,e,!0),o=[];if(!s||s.next===s.prev)return o;let a,l,c;if(i&&(s=Ev(n,t,s,e)),n.length>80*e){a=n[0],l=n[1];let u=a,h=l;for(let d=e;d<r;d+=e){let g=n[d],x=n[d+1];g<a&&(a=g),x<l&&(l=x),g>u&&(u=g),x>h&&(h=x)}c=Math.max(u-a,h-l),c=c!==0?32767/c:0}return hs(s,o,e,a,l,c,0),o}function cp(n,t,e,i,r){let s;if(r===Bv(n,t,e,i)>0)for(let o=t;o<e;o+=i)s=ap(o/i|0,n[o],n[o+1],s);else for(let o=e-i;o>=t;o-=i)s=ap(o/i|0,n[o],n[o+1],s);return s&&Hi(s,s.next)&&(ds(s),s=s.next),s}function ui(n,t){if(!n)return n;t||(t=n);let e=n,i;do if(i=!1,!e.steiner&&(Hi(e,e.next)||Gt(e.prev,e,e.next)===0)){if(ds(e),e=t=e.prev,e===e.next)break;i=!0}else e=e.next;while(i||e!==t);return t}function hs(n,t,e,i,r,s,o){if(!n)return;!o&&s&&Iv(n,i,r,s);let a=n;for(;n.prev!==n.next;){let l=n.prev,c=n.next;if(s?Mv(n,i,r,s):bv(n)){t.push(l.i,n.i,c.i),ds(n),n=c.next,a=c.next;continue}if(n=c,n===a){o?o===1?(n=wv(ui(n),t),hs(n,t,e,i,r,s,2)):o===2&&Sv(n,t,e,i,r,s):hs(ui(n),t,e,i,r,s,1);break}}}function bv(n){let t=n.prev,e=n,i=n.next;if(Gt(t,e,i)>=0)return!1;let r=t.x,s=e.x,o=i.x,a=t.y,l=e.y,c=i.y,u=Math.min(r,s,o),h=Math.min(a,l,c),d=Math.max(r,s,o),g=Math.max(a,l,c),x=i.next;for(;x!==t;){if(x.x>=u&&x.x<=d&&x.y>=h&&x.y<=g&&us(r,a,s,l,o,c,x.x,x.y)&&Gt(x.prev,x,x.next)>=0)return!1;x=x.next}return!0}function Mv(n,t,e,i){let r=n.prev,s=n,o=n.next;if(Gt(r,s,o)>=0)return!1;let a=r.x,l=s.x,c=o.x,u=r.y,h=s.y,d=o.y,g=Math.min(a,l,c),x=Math.min(u,h,d),v=Math.max(a,l,c),y=Math.max(u,h,d),w=Tl(g,x,t,e,i),M=Tl(v,y,t,e,i),m=n.prevZ,f=n.nextZ;for(;m&&m.z>=w&&f&&f.z<=M;){if(m.x>=g&&m.x<=v&&m.y>=x&&m.y<=y&&m!==r&&m!==o&&us(a,u,l,h,c,d,m.x,m.y)&&Gt(m.prev,m,m.next)>=0||(m=m.prevZ,f.x>=g&&f.x<=v&&f.y>=x&&f.y<=y&&f!==r&&f!==o&&us(a,u,l,h,c,d,f.x,f.y)&&Gt(f.prev,f,f.next)>=0))return!1;f=f.nextZ}for(;m&&m.z>=w;){if(m.x>=g&&m.x<=v&&m.y>=x&&m.y<=y&&m!==r&&m!==o&&us(a,u,l,h,c,d,m.x,m.y)&&Gt(m.prev,m,m.next)>=0)return!1;m=m.prevZ}for(;f&&f.z<=M;){if(f.x>=g&&f.x<=v&&f.y>=x&&f.y<=y&&f!==r&&f!==o&&us(a,u,l,h,c,d,f.x,f.y)&&Gt(f.prev,f,f.next)>=0)return!1;f=f.nextZ}return!0}function wv(n,t){let e=n;do{let i=e.prev,r=e.next.next;!Hi(i,r)&&up(i,e,e.next,r)&&fs(i,r)&&fs(r,i)&&(t.push(i.i,e.i,r.i),ds(e),ds(e.next),e=n=r),e=e.next}while(e!==n);return ui(e)}function Sv(n,t,e,i,r,s){let o=n;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&Lv(o,a)){let l=hp(o,a);o=ui(o,o.next),l=ui(l,l.next),hs(o,t,e,i,r,s,0),hs(l,t,e,i,r,s,0);return}a=a.next}o=o.next}while(o!==n)}function Ev(n,t,e,i){let r=[];for(let s=0,o=t.length;s<o;s++){let a=t[s]*i,l=s<o-1?t[s+1]*i:n.length,c=cp(n,a,l,i,!1);c===c.next&&(c.steiner=!0),r.push(Nv(c))}r.sort(Av);for(let s=0;s<r.length;s++)e=Tv(r[s],e);return e}function Av(n,t){let e=n.x-t.x;if(e===0&&(e=n.y-t.y,e===0)){let i=(n.next.y-n.y)/(n.next.x-n.x),r=(t.next.y-t.y)/(t.next.x-t.x);e=i-r}return e}function Tv(n,t){let e=Rv(n,t);if(!e)return t;let i=hp(e,n);return ui(i,i.next),ui(e,e.next)}function Rv(n,t){let e=t,i=n.x,r=n.y,s=-1/0,o;if(Hi(n,e))return e;do{if(Hi(n,e.next))return e.next;if(r<=e.y&&r>=e.next.y&&e.next.y!==e.y){let h=e.x+(r-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(h<=i&&h>s&&(s=h,o=e.x<e.next.x?e:e.next,h===i))return o}e=e.next}while(e!==t);if(!o)return null;let a=o,l=o.x,c=o.y,u=1/0;e=o;do{if(i>=e.x&&e.x>=l&&i!==e.x&&lp(r<c?i:s,r,l,c,r<c?s:i,r,e.x,e.y)){let h=Math.abs(r-e.y)/(i-e.x);fs(e,n)&&(h<u||h===u&&(e.x>o.x||e.x===o.x&&Cv(o,e)))&&(o=e,u=h)}e=e.next}while(e!==a);return o}function Cv(n,t){return Gt(n.prev,n,t.prev)<0&&Gt(t.next,n,n.next)<0}function Iv(n,t,e,i){let r=n;do r.z===0&&(r.z=Tl(r.x,r.y,t,e,i)),r.prevZ=r.prev,r.nextZ=r.next,r=r.next;while(r!==n);r.prevZ.nextZ=null,r.prevZ=null,Pv(r)}function Pv(n){let t,e=1;do{let i=n,r;n=null;let s=null;for(t=0;i;){t++;let o=i,a=0;for(let c=0;c<e&&(a++,o=o.nextZ,!!o);c++);let l=e;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||i.z<=o.z)?(r=i,i=i.nextZ,a--):(r=o,o=o.nextZ,l--),s?s.nextZ=r:n=r,r.prevZ=s,s=r;i=o}s.nextZ=null,e*=2}while(t>1);return n}function Tl(n,t,e,i,r){return n=(n-e)*r|0,t=(t-i)*r|0,n=(n|n<<8)&16711935,n=(n|n<<4)&252645135,n=(n|n<<2)&858993459,n=(n|n<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,n|t<<1}function Nv(n){let t=n,e=n;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==n);return e}function lp(n,t,e,i,r,s,o,a){return(r-o)*(t-a)>=(n-o)*(s-a)&&(n-o)*(i-a)>=(e-o)*(t-a)&&(e-o)*(s-a)>=(r-o)*(i-a)}function us(n,t,e,i,r,s,o,a){return!(n===o&&t===a)&&lp(n,t,e,i,r,s,o,a)}function Lv(n,t){return n.next.i!==t.i&&n.prev.i!==t.i&&!Dv(n,t)&&(fs(n,t)&&fs(t,n)&&Uv(n,t)&&(Gt(n.prev,n,t.prev)||Gt(n,t.prev,t))||Hi(n,t)&&Gt(n.prev,n,n.next)>0&&Gt(t.prev,t,t.next)>0)}function Gt(n,t,e){return(t.y-n.y)*(e.x-t.x)-(t.x-n.x)*(e.y-t.y)}function Hi(n,t){return n.x===t.x&&n.y===t.y}function up(n,t,e,i){let r=ko(Gt(n,t,e)),s=ko(Gt(n,t,i)),o=ko(Gt(e,i,n)),a=ko(Gt(e,i,t));return!!(r!==s&&o!==a||r===0&&Oo(n,e,t)||s===0&&Oo(n,i,t)||o===0&&Oo(e,n,i)||a===0&&Oo(e,t,i))}function Oo(n,t,e){return t.x<=Math.max(n.x,e.x)&&t.x>=Math.min(n.x,e.x)&&t.y<=Math.max(n.y,e.y)&&t.y>=Math.min(n.y,e.y)}function ko(n){return n>0?1:n<0?-1:0}function Dv(n,t){let e=n;do{if(e.i!==n.i&&e.next.i!==n.i&&e.i!==t.i&&e.next.i!==t.i&&up(e,e.next,n,t))return!0;e=e.next}while(e!==n);return!1}function fs(n,t){return Gt(n.prev,n,n.next)<0?Gt(n,t,n.next)>=0&&Gt(n,n.prev,t)>=0:Gt(n,t,n.prev)<0||Gt(n,n.next,t)<0}function Uv(n,t){let e=n,i=!1,r=(n.x+t.x)/2,s=(n.y+t.y)/2;do e.y>s!=e.next.y>s&&e.next.y!==e.y&&r<(e.next.x-e.x)*(s-e.y)/(e.next.y-e.y)+e.x&&(i=!i),e=e.next;while(e!==n);return i}function hp(n,t){let e=Rl(n.i,n.x,n.y),i=Rl(t.i,t.x,t.y),r=n.next,s=t.prev;return n.next=t,t.prev=n,e.next=r,r.prev=e,i.next=e,e.prev=i,s.next=i,i.prev=s,i}function ap(n,t,e,i){let r=Rl(n,t,e);return i?(r.next=i.next,r.prev=i,i.next.prev=r,i.next=r):(r.prev=r,r.next=r),r}function ds(n){n.next.prev=n.prev,n.prev.next=n.next,n.prevZ&&(n.prevZ.nextZ=n.nextZ),n.nextZ&&(n.nextZ.prevZ=n.prevZ)}function Rl(n,t,e){return{i:n,x:t,y:e,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Bv(n,t,e,i){let r=0;for(let s=t,o=e-i;s<e;s+=i)r+=(n[o]-n[s])*(n[s+1]+n[o+1]),o=s;return r}var fp=Qe(()=>{});var dp={};vo(dp,{readPro100Meshes:()=>kv});function Wi(n,t,e){return(!Number.isInteger(n)||n<0||n>t)&&ne(`\u043D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E ${e} \u0432 \u0441\u0435\u0442\u043A\u0435`),n}function Cl(n,t,e,i){n===0&&t===-1||(n<0||t<n||t>=e)&&ne(`\u043D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D ${i} \u0443\u0440\u043E\u0432\u043D\u044F \u0434\u0435\u0442\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u0438`)}function Ov(n,t){let e=t?Math.floor((n.length-n.offset)/32):Gi.vertices,i=Wi(n.u32(),e,"\u0432\u0435\u0440\u0448\u0438\u043D"),r=Wi(n.u32(),Gi.triangles,"\u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432"),s=Wi(n.u32(),Gi.quads,"\u0447\u0435\u0442\u044B\u0440\u0451\u0445\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432"),o=Wi(n.u32(),Gi.windows,"\u0443\u0440\u043E\u0432\u043D\u0435\u0439 \u0434\u0435\u0442\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u0438");(!i||!o||!r&&!s)&&ne("\u043F\u0443\u0441\u0442\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u0441\u0435\u0442\u043E\u0447\u043D\u043E\u0439 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438");let a=i*32,l=r*12,c=s*16,u=a+l+c+o*32;Number.isFinite(n.length)&&Number.isFinite(n.offset)&&u>n.length-n.offset&&ne("\u0441\u0435\u0442\u043E\u0447\u043D\u0430\u044F \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044F \u043E\u0431\u0440\u0435\u0437\u0430\u043D\u0430");let h=n.bytes(u);(!(h instanceof Uint8Array)||h.byteLength!==u)&&ne("\u0441\u0435\u0442\u043E\u0447\u043D\u0430\u044F \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044F \u043E\u0431\u0440\u0435\u0437\u0430\u043D\u0430");let d=new DataView(h.buffer,h.byteOffset,h.byteLength),g=a+l+c,x=null,v=0;for(let F=0;F<o;F+=1){let $=g+F*32,W=Array.from({length:6},(j,st)=>d.getInt32($+st*4,!0)),H=d.getFloat64($+24,!0);Number.isFinite(H)||ne("\u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u0434\u0435\u0442\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u0438 \u0441\u0435\u0442\u043A\u0438"),Cl(W[0],W[1],i,"\u0432\u0435\u0440\u0448\u0438\u043D"),Cl(W[2],W[3],r,"\u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432"),Cl(W[4],W[5],s,"\u0447\u0435\u0442\u044B\u0440\u0451\u0445\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432"),x||(x={ranges:W,lod:H}),H>=v&&(x={ranges:W,lod:H},v=H)}let[y,w,M,m,f,_]=x.ranges,p=[],R=[],E=[],b=new Map,S=new Map,A=0,T=0,C=0,P=0;function N(F){if((F<y||F>w)&&ne("\u0438\u043D\u0434\u0435\u043A\u0441 \u0433\u0440\u0430\u043D\u0438 \u0432\u043D\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0433\u043E \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D\u0430 \u0432\u0435\u0440\u0448\u0438\u043D"),!b.has(F)){let $=[0,1,2].map(H=>d.getFloat32(F*32+H*4,!0));$.some(H=>!Number.isFinite(H))&&ne("\u043D\u0435\u0447\u0438\u0441\u043B\u043E\u0432\u044B\u0435 \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u0441\u0435\u0442\u043A\u0438");let W=$.join(",");S.has(W)||(Wi(p.length+1,Gi.vertices,"\u0432\u0435\u0440\u0448\u0438\u043D"),S.set(W,p.length),p.push($)),b.set(F,S.get(W))}return b.get(F)}function D(F){let $=F.map(Fv);if($.some(j=>j<y||j>w)&&ne("\u0438\u043D\u0434\u0435\u043A\u0441 \u0433\u0440\u0430\u043D\u0438 \u0432\u043D\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0433\u043E \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D\u0430 \u0432\u0435\u0440\u0448\u0438\u043D"),new Set($).size!==3){A+=1,T+=1;return}let W=$.map(N);if(new Set(W).size!==3){A+=1,C+=1;return}R.push(W);let H=$.map(j=>[d.getFloat32(j*32+24,!0),d.getFloat32(j*32+28,!0)]);H.some(j=>j.some(st=>!Number.isFinite(st)))&&P++,E.push(H)}for(let F=M;F<=m;F+=1){let $=a+F*12;D([0,1,2].map(W=>d.getInt32($+W*4,!0)))}for(let F=f;F<=_;F+=1){let $=a+l+F*16,[W,H,j,st]=[0,1,2,3].map(q=>d.getInt32($+q*4,!0));D([W,H,j]),D([W,j,st])}(p.length<3||!R.length)&&ne("\u0441\u0435\u0442\u043A\u0430 \u043D\u0435 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u0442 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0445 \u0433\u0440\u0430\u043D\u0435\u0439");let U=new Map,B=[];for(let F of R)for(let $=0;$<3;$+=1){let W=F[$];U.has(W)||(U.set(W,B.length),B.push(p[W])),F[$]=U.get(W)}return{vertices:B,triangles:R,...P?{}:{triangleUvs:E},lod:x.lod,degenerateFaces:A,repeatedIndexFaces:T,coincidentPositionFaces:C,invalidUvFaces:P}}function kv(n,t={}){let e=t.meshDataRegistry||=new Map;e instanceof Map||ne("\u043D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u0440\u0435\u0435\u0441\u0442\u0440 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438 \u043F\u0440\u043E\u0435\u043A\u0442\u0430");let i=Wi(n.u32(),Gi.meshes,"\u0441\u0435\u0442\u043E\u043A");i||ne("\u043E\u0431\u044A\u0435\u043A\u0442 \u043D\u0435 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u0442 \u0441\u0435\u0442\u043E\u0447\u043D\u043E\u0439 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438");let r=[];for(let c=0;c<i;c+=1){let u=n.string();u!=="TMesh"&&ne(`\u043D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u0442\u0438\u043F \u0441\u0435\u0442\u043A\u0438 ${u}`);let h=n.u32(),d=e.get(h);if(!d){h!==e.size&&ne("\u043D\u0435\u0432\u0435\u0440\u043D\u0430\u044F \u0441\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u043E\u0431\u0449\u0443\u044E \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044E \u043F\u0440\u043E\u0435\u043A\u0442\u0430");let g=n.string();g!=="TMeshData"&&ne(`\u043D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u0441\u0435\u0442\u043A\u0438 ${g}`),d=Ov(n,t.forViewer),e.set(h,d)}r.push(d)}let s=n.u32();s>=r.length&&ne("\u043D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442 \u0441\u0435\u0442\u043A\u0438");let o=[...new Set(r)].reduce((c,u)=>c+u.degenerateFaces,0),a=o?[{code:"mesh-empty-faces",severity:"info",message:`\u0418\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u0433\u0440\u0430\u043D\u0438 \u0441 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u044E\u0449\u0438\u043C\u0438 \u0432\u0435\u0440\u0448\u0438\u043D\u0430\u043C\u0438: ${o}. \u041E\u043D\u0438 \u043D\u0435 \u043E\u0431\u0440\u0430\u0437\u0443\u044E\u0442 \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u044C; \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0433\u0440\u0430\u043D\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B.`,count:o}]:[],l=[...new Set(r)].reduce((c,u)=>c+u.invalidUvFaces,0);return l&&a.push({code:"mesh-invalid-uv",severity:"attention",message:`\u0412 \u0441\u0435\u0442\u043A\u0430\u0445 \u043D\u0430\u0439\u0434\u0435\u043D\u044B \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0435 UV-\u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B: ${l} \u0433\u0440\u0430\u043D\u0435\u0439. \u0413\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430, \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u0442\u0435\u043A\u0441\u0442\u0443\u0440 \u044D\u0442\u0438\u0445 \u0441\u0435\u0442\u043E\u043A \u043D\u0435 \u043F\u0440\u0438\u043C\u0435\u043D\u0435\u043D\u044B.`,count:l}),{meshes:r,selectedIndex:s,warnings:a.filter(c=>c.severity==="attention").map(c=>c.message),notices:a,end:n.offset}}var Gi,ne,Fv,pp=Qe(()=>{Gi=Object.freeze({meshes:1e4,vertices:2e5,triangles:4e5,quads:2e5,windows:4096}),ne=n=>{throw new Error(`PRO100: ${n}`)};Fv=n=>n<0?-n-1:n});var Sp={};vo(Sp,{CONTOUR_TOLERANCE_MM:()=>on,Pro100Reader:()=>Go,normalizeDiagonalShape:()=>vp,normalizeFlatShape:()=>Mp,parsePro100:()=>jv,parsePro100Payload:()=>wp,readClosedShape:()=>_p,readCommonEntity:()=>xs,readDiagonalShape:()=>yp,readPartData:()=>Ho});function xs(n,t,{layerIndex:e=!1,finalFlag:i=!0,taggedStrings:r=!0,properties:s=!0}={}){let o=n.offset,a=()=>n.string({ansi:!r}),l={type:t,name:a(),flags:r?[...n.bytes(3)]:[0,...n.bytes(2)],color:n.u32(),flags2:[...n.bytes(2)],constraintBounds:n.vec(6),priceId:a()};l.tagFlag=r?n.u8():0,l.libraryPath=a(),l.flags3=r?[...n.bytes(2)]:[0,n.u8()];let c=n.bytes(16);if(l.uid=[...c].map(u=>u.toString(16).padStart(2,"0")).join(""),n.bytes(16),l.rotation=n.vec(3),l.properties=Object.create(null),s){if(n.string()!==xp)throw new Error(`\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 \u0441\u0432\u043E\u0439\u0441\u0442\u0432 PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${n.offset}.`);for(let u=0,h=n.count("\u0441\u0432\u043E\u0439\u0441\u0442\u0432",2e4);u<h;u++){let d=n.string(),g=n.u8(),x=n.string(),v=n.u8();if(g!==1)throw new Error(`\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0442\u0438\u043F \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 PRO100: ${g}.`);l.properties[d]=x}}return l.finalFlag=i?n.u8():0,e&&(l.sourceLayerIndex=n.i32()),l.sourceOffset=o,l}function Il(n,t){n.offset=t;try{return n.count("\u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432 \u043F\u0440\u043E\u0435\u043A\u0442\u0430",5e4)?["TGroup","TFlatShape","TMeshedShape","TDiagonal"].includes(n.string()):n.offset===n.length?!0:(n.vec(6),["TRoom","TProjectInfo"].includes(n.string()))}catch{return!1}}function Hv(n,t){let e=n.offset,i;try{i={name:n.string(),flag:n.u8(),signature:n.string()}}catch{i=null}if(n.offset=e,i?.signature!==Vv){let r=!1,s=!1,o=!1;try{xs(n,"project",{finalFlag:!1});let a=n.offset;r=Il(n,a),s=Il(n,a+1)}catch{}finally{n.offset=e}try{xs(n,"project",{taggedStrings:!1,properties:!1,finalFlag:!1}),o=Il(n,n.offset)}catch{}finally{n.offset=e}if([r,s,o].filter(Boolean).length>1)throw new Error(`\u041D\u0435\u043E\u0434\u043D\u043E\u0437\u043D\u0430\u0447\u043D\u0430\u044F \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 \u043F\u0440\u043E\u0435\u043A\u0442\u0430 PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${e}.`);return o?{name:"direct-ansi-legacy",entity:{taggedStrings:!1,properties:!1,finalFlag:!1},part:{legacy:!0,taggedStrings:!1,legacyGrainOrder:Number(t.slice(7))<550},shape:{}}:r?{name:"direct-legacy",entity:{finalFlag:!1},part:{legacy:!0,legacyGrainOrder:Number(t.slice(7))<550},shape:{}}:{name:"direct",entity:{},part:{},shape:{}}}if(n.string(),n.u8(),n.string(),i.name!==""||i.flag!==0||n.u32()!==0||n.u32()!==0||n.i32()!==-1)throw new Error(`\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0430 PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${e}.`);return{name:"wrapped",entity:{layerIndex:!0},part:{},shape:{wrapped:!0,selectedFlag:!1}}}function Ho(n,{legacy:t=!1,legacyGrainOrder:e=t,taggedStrings:i=!0}={}){let r=n.vec(6).map(v=>v/10),s=n.string({ansi:!i}),o=i?[...n.bytes(30)]:[0,...n.bytes(29)],a=t?void 0:n.vec(16),l=t?0:n.u8(),c=n.vec(16),u=t?n.f64():void 0,h=t?[]:[...n.bytes(2)],d=new DataView(Uint8Array.from(o).buffer),g=[d.getUint32(22,!0),d.getUint32(26,!0)],x=t?d.getInt32(1,!0)&3:void 0;if(e&&x&1&&g.reverse(),g.some(v=>v>2))throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u043A\u0440\u043E\u043C\u043E\u043A PRO100.");return{sourceBounds:r,texturePath:s,materialFlags:o,textureMatrix:a,materialRotation:l,matrix:c,alignment:h,cutVeneer:g,...t?{sourceLegacyBaseValue:u,sourceLegacyMaterialRotation:x}:{}}}function ms(n){if(n.flags===void 0)return{};let t=n.flags[1];if(!Number.isInteger(t)||t<0||t>7)throw new Error("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u043C\u0430\u0441\u043A\u0430 \u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u043E\u043A \u0440\u0430\u0437\u043C\u0435\u0440\u043E\u0432 PRO100.");return{sourceLocks:[1,2,4].map(e=>!!(t&e)),...n.flags2?{sourceEditingLocked:!!n.flags2[1]}:{},...n.flags3?{sourcePositionLocked:!!n.flags3[1]}:{}}}function Dl(n,t){let e={name:n.properties[".material.default.id"]||t.texturePath.split(/[\\/]/).at(-1)?.replace(/\.[^.]+$/,"")||"\u041C\u0430\u0442\u0435\u0440\u0438\u0430\u043B PRO100",texturePath:t.texturePath};return t.textureMatrix&&(e.sourceTexture={matrix:t.textureMatrix.slice(),rotation:t.materialRotation,alignment:t.alignment.slice()}),e}function gs(n,t){let e=t.cutVeneer||[0,0];if(!e.some(Boolean))return;let i=n.kind==="panel"?n.contourSegments:void 0,r=i?.length===4&&i.every(a=>a.type==="line"),s={x:[],y:[]},o=!!r;if(r){let a=i.flatMap(x=>[x.from[0],x.to[0]]),l=i.flatMap(x=>[x.from[1],x.to[1]]),c=Math.min(...a),u=Math.max(...a),h=Math.min(...l),d=Math.max(...l),g=1e-7;(u-c<=g||d-h<=g)&&(o=!1),i.forEach((x,v)=>{let y=Math.abs(x.to[0]-x.from[0]),w=Math.abs(x.to[1]-x.from[1]);w<=g&&Math.abs(y-(u-c))<=g&&(Math.abs(x.from[1]-h)<=g||Math.abs(x.from[1]-d)<=g)?s.x.push({index:v,label:Math.abs(x.from[1]-h)<=g?"\u041D\u0438\u0437":"\u0412\u0435\u0440\u0445",from:x.from,to:x.to}):y<=g&&Math.abs(w-(d-h))<=g&&(Math.abs(x.from[0]-c)<=g||Math.abs(x.from[0]-u)<=g)?s.y.push({index:v,label:Math.abs(x.from[0]-c)<=g?"\u0421\u043B\u0435\u0432\u0430":"\u0421\u043F\u0440\u0430\u0432\u0430",from:x.from,to:x.to}):o=!1}),(s.x.length!==2||s.y.length!==2)&&(o=!1)}n.sourceEdging=[];for(let[a,l]of[[0,"y"],[1,"x"]]){let c=e[a];if(!c)continue;let u=o?s[l]:[],h=o?c===1?"choice-required":"resolved":"unsupported-contour";if(n.sourceEdging.push({id:`${n.id}:${l}`,axis:l,count:c,status:h,candidateEdgeIndexes:u.map(d=>d.index),candidates:u}),h==="resolved")for(let d of u)(n.edges||=[]).push({index:d.index,material:{name:"\u041A\u0440\u043E\u043C\u043A\u0430 PRO100 (\u0442\u043E\u043B\u0449\u0438\u043D\u0430 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u0430)",thickness:0,clipPanel:!1,sourceUnknownThickness:!0}})}}function _p(n,{wrapped:t=!1,selectedFlag:e=!0}={}){if(t){if(n.string()!=="CShape")throw new Error(`\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u043E\u0431\u043E\u043B\u043E\u0447\u043A\u0430 \u043A\u043E\u043D\u0442\u0443\u0440\u0430 PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${n.offset}.`);let r=n.count("\u043A\u043E\u043D\u0442\u0443\u0440\u043E\u0432 \u0434\u0435\u0442\u0430\u043B\u0438",2e4);if(r!==1)throw new Error(`\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u043A\u043E\u043D\u0442\u0443\u0440\u043E\u0432 \u0434\u0435\u0442\u0430\u043B\u0438 PRO100: ${r}.`)}if(n.string()!=="TClosedShape")throw new Error(`\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${n.offset}.`);let i=[];for(let r=0,s=n.count("\u0441\u0435\u0433\u043C\u0435\u043D\u0442\u043E\u0432 \u043A\u043E\u043D\u0442\u0443\u0440\u0430",2e4);r<s;r++){let o=n.vec(2),a=n.u8();e&&n.u8();let l=n.u8(),c={start:o,kind:l,conformity:a};if(l===1)c.control1=n.vec(2),c.control2=n.vec(2);else if(l===2)c.angle=n.f64(),c.convex=!!n.u8();else if(l!==0)throw new Error(`\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u0441\u0435\u0433\u043C\u0435\u043D\u0442 PRO100: ${l}.`);i.push(c)}return{segments:i,thin:n.f64()}}function yp(n){let t=n.count("\u0432\u0435\u0440\u0448\u0438\u043D \u043E\u0431\u044A\u0451\u043C\u043D\u043E\u0439 \u0434\u0435\u0442\u0430\u043B\u0438",2e4);if(t<3)throw new Error("\u0412 \u043E\u0431\u044A\u0451\u043C\u043D\u043E\u0439 \u0434\u0435\u0442\u0430\u043B\u0438 PRO100 \u043D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0432\u0435\u0440\u0448\u0438\u043D.");n.require(t*64);let e=[],i=[];for(let r=0;r<t;r++)e.push(n.vec(4)),i.push(n.vec(4));return{top:e,bottom:i}}function vp(n,t,e,{id:i,parentId:r,name:s}={}){let o=()=>{throw new Error(`\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0442\u043E\u0447\u043D\u043E \u043F\u0435\u0440\u0435\u0434\u0430\u0442\u044C \u043E\u0431\u044A\u0451\u043C\u043D\u0443\u044E \u0434\u0435\u0442\u0430\u043B\u044C PRO100 \xAB${n.name||s||"TDiagonal"}\xBB.`)},a=t.matrix;(a.length!==16||a.some(S=>!Number.isFinite(S))||a.slice(12,15).some(S=>Math.abs(S)>1e-12)||Math.abs(a[15]-1)>1e-12)&&o();let l=e.top.length;(l<3||l>2e4||e.bottom.length!==l)&&o();let c=S=>{(S.length!==4||S.some(T=>!Number.isFinite(T))||Math.abs(S[3]-1)>1e-12)&&o();let A=[0,1,2].map(T=>(a[T*4]*S[0]+a[T*4+1]*S[1]+a[T*4+2]*S[2])/10);return A.some(T=>!Number.isFinite(T))&&o(),A},u=e.top.map(c),h=e.bottom.map(c),d=[...u,...h],g=Math.max(...[0,1,2].map(S=>Math.max(...d.map(A=>A[S]))-Math.min(...d.map(A=>A[S]))));g>1e-8&&Number.isFinite(g)||o();let x=S=>{let A=S[0],T=[0,0,0],C=[0,0,0];for(let H=0;H<l;H++){let j=S[H],st=S[(H+1)%l],q=fi(j.map((nt,L)=>nt-A[L]),st.map((nt,L)=>nt-A[L]));for(let nt=0;nt<3;nt++)T[nt]+=q[nt],C[nt]+=j[nt]/l;gn(j.map((nt,L)=>nt-st[L]))<=g*1e-12&&o()}let P=gn(T);P>g*g*1e-12||o();let N=T.map(H=>H/P);S.some(H=>Math.abs(Fe(H.map((j,st)=>j-A[st]),N))>Math.max(1e-7,g*1e-8))&&o();let D=N.map(Math.abs).indexOf(Math.max(...N.map(Math.abs))),U=[0,1,2].filter(H=>H!==D),B=S.map(H=>U.map(j=>H[j]-A[j])),F=ps(B.flat()),$=Math.abs(mn(B)),W=0;for(let H=0;H<F.length;H+=3){let[j,st,q]=F.slice(H,H+3).map(nt=>B[nt]);W+=Math.abs((st[0]-j[0])*(q[1]-j[1])-(st[1]-j[1])*(q[0]-j[0]))/2}return(F.length!==(l-2)*3||$<=g*g*1e-12||Math.abs(W-$)>Math.max(1e-8,$*1e-8))&&o(),{normal:N,center:C,indices:F}},v=x(u),y=x(h),w=v.center.map((S,A)=>S-y.center[A]),M=Fe(v.normal,w),m=Fe(y.normal,w);(Math.abs(M)<=g*1e-10||M*m<=0)&&o();let f=M>0,_=[];for(let[S,A,T,C]of[[u,v,0,f?1:-1],[h,y,l,f?-1:1]])for(let P=0;P<A.indices.length;P+=3){let[N,D,U]=A.indices.slice(P,P+3),B=fi(S[D].map((F,$)=>F-S[N][$]),S[U].map((F,$)=>F-S[N][$]));Fe(B,A.normal)*C<0&&([D,U]=[U,D]),_.push([N+T,D+T,U+T])}for(let S=0;S<l;S++){let A=(S+1)%l,T=[[S,S+l,A+l],[S,A+l,A]],C=fi(h[S].map((N,D)=>N-u[S][D]),h[A].map((N,D)=>N-u[S][D])),P=gn(C);(!(P>g*g*1e-12)||Math.abs(Fe(u[A].map((N,D)=>N-u[S][D]),C))/P>on)&&o(),_.push(...f?T:T.map(([N,D,U])=>[N,U,D]))}let p=0;for(let[S,A,T]of _){let C=d[0];p+=Fe(d[S].map((P,N)=>P-C[N]),fi(d[A].map((P,N)=>P-C[N]),d[T].map((P,N)=>P-C[N])))/6}p>g**3*1e-12||o();let R=[a[3]/10,a[7]/10,a[11]/10],E=[...[0,1,2].map(S=>Math.min(...d.map(A=>A[S]))+R[S]),...[0,1,2].map(S=>Math.max(...d.map(A=>A[S]))+R[S])],b={id:i,parentId:r,kind:"mesh",sourceEntityType:"TDiagonal",name:n.name&&n.name!=="inherited"?n.name:s||"\u041E\u0431\u044A\u0451\u043C\u043D\u0430\u044F \u0434\u0435\u0442\u0430\u043B\u044C",position:R,normal:[0,0,1],up:[0,1,0],vertices:d,triangles:_,material:Dl(n,t),sourceBounds:E,sourceOffset:n.sourceOffset,sourceUid:n.uid,...ms(n)};return gs(b,t),b}function bp(n,t){let e=n.start,i=ce(e,t),r=(n.convex?-1:1)*Math.abs(n.angle);if(i<1e-10)return null;if(Math.abs(r)<1e-10||Math.abs(r)>=Vo-1e-9)throw new Error("\u041A\u043E\u043D\u0442\u0443\u0440 PRO100 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u0442 \u0432\u044B\u0440\u043E\u0436\u0434\u0435\u043D\u043D\u0443\u044E \u0434\u0443\u0433\u0443.");let s=t[0]-e[0],o=t[1]-e[1],a=1/(2*Math.tan(r/2)),l=[(e[0]+t[0])/2-o*a,(e[1]+t[1])/2+s*a];return{from:e,to:t,center:l,sweep:r,radius:ce(e,l),startAngle:Math.atan2(e[1]-l[1],e[0]-l[0])}}function Gv(n,t){return t.sweep>0?gp(n-t.startAngle)<=t.sweep+1e-10:gp(t.startAngle-n)<=-t.sweep+1e-10}function Wv(n,t,e){let i=1-e;return[0,1].map(r=>i*i*i*n.start[r]+3*i*i*e*n.control1[r]+3*i*e*e*n.control2[r]+e*e*e*t[r])}function Xv(n,t){let e=[n.start,t];for(let i=0;i<2;i++){let r=-n.start[i]+3*n.control1[i]-3*n.control2[i]+t[i],s=2*(n.start[i]-2*n.control1[i]+n.control2[i]),o=n.control1[i]-n.start[i],a=Math.abs(r)<1e-15?Math.abs(s)>1e-15?[-o/s]:[]:s*s-4*r*o<0?[]:[(-s+Math.sqrt(s*s-4*r*o))/(2*r),(-s-Math.sqrt(s*s-4*r*o))/(2*r)];for(let l of a)l>0&&l<1&&e.push(Wv(n,t,l))}return e}function $v(n){let t=[];return n.forEach((e,i)=>{let r=n[(i+1)%n.length].start;if(t.push(e.start,r),e.kind===1&&t.push(...Xv(e,r)),e.kind===2){let s=bp(e,r);if(s)for(let o of[0,Math.PI/2,Math.PI,Math.PI*1.5])Gv(o,s)&&t.push([s.center[0]+Math.cos(o)*s.radius,s.center[1]+Math.sin(o)*s.radius])}}),[Math.min(...t.map(e=>e[0])),Math.min(...t.map(e=>e[1])),Math.max(...t.map(e=>e[0])),Math.max(...t.map(e=>e[1]))]}function Nl(n,t,e,i,r,s,o=0){let a=i[0]-n[0],l=i[1]-n[1],c=Math.hypot(a,l),u=w=>{let M=c?Math.max(0,Math.min(1,((w[0]-n[0])*a+(w[1]-n[1])*l)/(c*c))):0;return ce(w,hi(n,i,M))};if(s.length>5e4)throw new Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 PRO100.");if(Math.max(u(t),u(e))<=r){s.push(i);return}if(o>=20)throw new Error("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u0434\u0430\u0442\u044C \u043A\u0440\u0438\u0432\u0443\u044E PRO100 \u0441 \u0437\u0430\u0434\u0430\u043D\u043D\u043E\u0439 \u0442\u043E\u0447\u043D\u043E\u0441\u0442\u044C\u044E.");let h=hi(n,t,.5),d=hi(t,e,.5),g=hi(e,i,.5),x=hi(h,d,.5),v=hi(d,g,.5),y=hi(x,v,.5);Nl(n,h,x,y,r,s,o+1),Nl(y,v,g,i,r,s,o+1)}function Ll(n,t){let e=!1;for(let i=0,r=t.length-1;i<t.length;r=i++){let s=t[i],o=t[r],a=o[0]-s[0],l=o[1]-s[1],c=a*a+l*l,u=c?Math.max(0,Math.min(1,((n[0]-s[0])*a+(n[1]-s[1])*l)/c)):0;if(Math.hypot(n[0]-s[0]-u*a,n[1]-s[1]-u*l)<=1e-6)return!0;s[1]>n[1]!=o[1]>n[1]&&n[0]<a*(n[1]-s[1])/l+s[0]&&(e=!e)}return e}function qv(n){let e=(s,o,a)=>(o[0]-s[0])*(a[1]-s[1])-(o[1]-s[1])*(a[0]-s[0]),i=(s,o)=>o.some((a,l)=>{let c=o[(l+1)%o.length],u=ce(a,c);return u>1e-7&&Math.abs(e(a,c,s))/u<=1e-7&&s.every((h,d)=>h>=Math.min(a[d],c[d])-1e-7&&h<=Math.max(a[d],c[d])+1e-7)}),r=0;for(let s=0;s<n.length;s++)for(let o=s+1;o<n.length;o++){let a=n[s].contour,l=n[o].contour;if((r+=a.length*l.length)>2e6||a.some(c=>Ll(c,l)&&!i(c,l))||l.some(c=>Ll(c,a)&&!i(c,a)))return!1;for(let c=0;c<a.length;c++)for(let u=0;u<l.length;u++){let h=a[c],d=a[(c+1)%a.length],g=l[u],x=l[(u+1)%l.length],v=ce(h,d),y=ce(g,x),w=e(h,d,g),M=e(h,d,x),m=e(g,x,h),f=e(g,x,d);if(w*M<0&&m*f<0&&Math.min(Math.abs(w),Math.abs(M))/v>1e-7&&Math.min(Math.abs(m),Math.abs(f))/y>1e-7)return!1;if(Math.max(Math.abs(w),Math.abs(M))/v<=1e-7){let _=Math.abs(d[0]-h[0])>=Math.abs(d[1]-h[1])?0:1;if(Math.min(Math.max(h[_],d[_]),Math.max(g[_],x[_]))-Math.max(Math.min(h[_],d[_]),Math.min(g[_],x[_]))>1e-7)return!1}}}return!0}function Yv(n){let e=new Map,i=[],r=u=>{let h=Math.floor(u[0]/1e-7),d=Math.floor(u[1]/1e-7);for(let v=-1;v<=1;v++)for(let y=-1;y<=1;y++)for(let w of e.get(`${h+v},${d+y}`)||[])if(ce(u,i[w])<=1e-7)return w;let g=i.length,x=`${h},${d}`;return i.push(u),e.has(x)||e.set(x,[]),e.get(x).push(g),g},s=n.map(u=>r(u.start)),o=[],a=new Map([[s[0],0]]),l=[s[0]],c=[];for(let u=0;u<n.length;u++){let h=s[(u+1)%n.length],d=a.get(h);if(d!==void 0){o.push([...c.slice(d),u].map(g=>({...n[g],start:i[s[g]]})));for(let g=d+1;g<l.length;g++)a.delete(l[g]);l.length=d+1,c.length=d}else c.push(u),a.set(h,l.length),l.push(h)}return o}function Zv(n){if(n.some((a,l)=>a.kind===2&&ce(a.start,n[(l+1)%n.length].start)>1e-7))return!1;let t=n.flatMap(a=>a.kind===1?[a.start,a.control1,a.control2]:[a.start]),e=t[0],i=t.reduce((a,l)=>ce(l,e)>ce(a,e)?l:a,e);if(ce(e,i)<=1e-7)return!0;let r=i[0]-e[0],s=i[1]-e[1],o=ce(e,i);return t.every(a=>Math.abs(r*(a[1]-e[1])-s*(a[0]-e[0]))/o<=1e-7)}function Jv(n,t){if(t.cutVeneer?.some(Boolean)||n.contourHoles?.length||n.contour.length!==4||n.contourSegments?.length!==4||n.contourSegments.some(M=>M.type!=="line"))return!1;let e=[...new Set(n.contour.map(M=>M[0]))],i=[...new Set(n.contour.map(M=>M[1]))];if(e.length!==2||i.length!==2||new Set(n.contour.map(M=>`${M[0]};${M[1]}`)).size!==4||n.contourSegments.some(M=>M.from[0]!==M.to[0]&&M.from[1]!==M.to[1])||Math.abs(Fe(n.normal,n.up))>1e-12)return!1;let r=Math.min(...e),s=Math.max(...e),o=Math.min(...i),a=Math.max(...i),l=s-r,c=a-o,u=n.thickness,h=Math.max(1e-7,Math.max(l,c,u)*1e-9),d=l<c-h&&l<u-h?"x":c<l-h&&c<u-h?"y":null;if(!d)return!1;let g=n.normal,x=n.up,v=fi(x,g),y,w;return d==="x"?(n.position=n.position.map((M,m)=>M+v[m]*r),n.normal=v,n.thickness=l,y=o,w=a):(n.position=n.position.map((M,m)=>M+x[m]*a),n.normal=x.map(M=>-M||0),n.thickness=c,y=r,w=s),n.up=g.slice(),n.contour=[[y,0],[w,0],[w,u],[y,u]],n.contourSegments=n.contour.map((M,m,f)=>({type:"line",from:M,to:f[(m+1)%f.length]})),!0}function Mp(n,t,e,{id:i,parentId:r,name:s,cutoutTopologyBudget:o={checks:0}}={}){if(e.segments.length<2)throw new Error(`\u0423 \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${n.name}\xBB \u043D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0441\u0435\u0433\u043C\u0435\u043D\u0442\u043E\u0432.`);let a=t.matrix,l=[a[0],a[4],a[8]],c=[a[1],a[5],a[9]],u=[a[2],a[6],a[10]],h=zo(l),d=zo(u).map(q=>-q||0),g=zo(c).map(q=>-q||0),x=zo(fi(g,d)),v=Math.abs(Fe(g,d))>1e-5||Math.abs(Fe(h,d))>1e-5||Math.abs(Fe(h,g))>1e-5,y=gn(l)/5e3*(Fe(x,h)<0?-1:1),w=gn(c)/5e3,M=Math.abs(e.thin*1e3*gn(u)/1e4),m=$v(e.segments),f=[(m[0]+m[2])/2,(m[1]+m[3])/2];if(M<1e-6||M>1e5)throw new Error(`\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0442\u043E\u043B\u0449\u0438\u043D\u0430 \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${n.name}\xBB.`);let _=v?Math.hypot(gn(l)/5e3,gn(c)/5e3):1,p=q=>v?[(q[0]-f[0])*_,(q[1]-f[1])*_]:[(q[0]-f[0])*y,(q[1]-f[1])*w],R=q=>{let nt=[],L=[],it=!1,G=!1;q.forEach((J,tt)=>{if(nt.length>5e4)throw new Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 PRO100.");let at=q[(tt+1)%q.length].start,k=p(J.start),z=p(at);if(nt.length||nt.push(k),J.kind===0)nt.push(z),ce(k,z)>1e-8&&L.push({type:"line",from:k,to:z});else if(J.kind===1)it=!0,Nl(k,p(J.control1),p(J.control2),z,on,nt);else{let O=bp(J,at);if(!O)return;let V=v?_:Math.max(Math.abs(y),Math.abs(w)),Z=O.radius*V,Y=Z>on?2*Math.acos(Math.max(-1,1-on/Z)):Math.PI/4,K=Math.max(2,Math.ceil(Math.abs(O.sweep)/Math.min(Math.PI/8,Y)));if(K>2e4)throw new Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u0430\u044F \u0434\u0443\u0433\u0430 \u0432 \u043F\u0440\u043E\u0435\u043A\u0442\u0435 PRO100.");for(let ot=1;ot<=K;ot++){let lt=O.startAngle+O.sweep*ot/K;nt.push(ot===K?z:p([O.center[0]+Math.cos(lt)*O.radius,O.center[1]+Math.sin(lt)*O.radius]))}Math.abs(Math.abs(y)-Math.abs(w))<=1e-7*Math.max(Math.abs(y),Math.abs(w))?L.push({type:"arc",from:k,to:z,center:p(O.center),ccw:O.sweep*y*w>0}):G=!0}}),nt=nt.filter((J,tt)=>!tt||ce(J,nt[tt-1])>1e-8),nt.length>1&&ce(nt[0],nt.at(-1))<1e-8&&nt.pop();let X={contour:nt,hasSpline:it,ellipse:G,sourceSegments:q};return!it&&!G&&(X.contourSegments=L),X},E=Yv(e.segments).map(R),b=[],S=0;for(let q of E)if(Math.abs(mn(q.contour))<=1e-8){if(!Zv(q.sourceSegments))throw new Error(`\u041D\u0435\u043E\u0434\u043D\u043E\u0437\u043D\u0430\u0447\u043D\u044B\u0439 \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${n.name}\xBB.`);S++}else b.push(q);if(!b.length)throw new Error(`\u041D\u0443\u043B\u0435\u0432\u0430\u044F \u043F\u043B\u043E\u0449\u0430\u0434\u044C \u043A\u043E\u043D\u0442\u0443\u0440\u0430 \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${n.name}\xBB.`);b.sort((q,nt)=>Math.abs(mn(nt.contour))-Math.abs(mn(q.contour)));let A=b[0],T=b.slice(1),C=mn(A.contour),P=T.every(q=>mn(q.contour)*C<0&&q.contour.every(nt=>Ll(nt,A.contour))),N=T.length>0&&!P&&qv(b);if(!P&&!N)throw new Error(`\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 \u0440\u0430\u0437\u0434\u0435\u043B\u044C\u043D\u044B\u0445 \u043A\u043E\u043D\u0442\u0443\u0440\u043E\u0432 \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${n.name}\xBB.`);let{holes:D,repairs:U}=P&&T.length?rp(A,T,R,n.name,o):{holes:T,repairs:0},B=q=>({contour:q.contour,...q.contourSegments?{contourSegments:q.contourSegments}:{}}),F=A.contour,$=b.some(q=>q.hasSpline),W=b.some(q=>q.ellipse),H=[a[3]/10,a[7]/10,a[11]/10].map((q,nt)=>q-d[nt]*M/2),j={id:i,parentId:r,kind:"panel",name:n.name&&n.name!=="inherited"?n.name:s||"\u041F\u0430\u043D\u0435\u043B\u044C",position:H,normal:d,up:g,contour:F,thickness:M,material:Dl(n,t),sourceBounds:t.sourceBounds,sourceOffset:n.sourceOffset,sourceUid:n.uid,...ms(n)};if(A.contourSegments&&(j.contourSegments=A.contourSegments),D.length&&!N&&(j.contourHoles=D.map(B),j.sourceGeometryCutoutCount=D.length),N){let q=[],nt=[];for(let it of b){let G=it.contour,X=G.length,J=q.length,tt=ps(G.flat()),at=0;for(let O=0;O<tt.length;O+=3){let[V,Z,Y]=tt.slice(O,O+3).map(K=>G[K]);at+=Math.abs((Z[0]-V[0])*(Y[1]-V[1])-(Z[1]-V[1])*(Y[0]-V[0]))/2}if(!tt.length||Math.abs(at-Math.abs(mn(G)))>Math.max(1e-8,at*1e-8))throw new Error(`\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u0430\u0432\u043D\u043E\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${n.name}\xBB.`);let k=Math.abs(e.thin*1e3);for(let O of[0,M])for(let V of G)q.push(v?[0,1,2].map(Z=>l[Z]*V[0]/_/5e3-c[Z]*V[1]/_/5e3-u[Z]*(O/M-.5)*k/1e4):[0,1,2].map(Z=>x[Z]*V[0]+g[Z]*V[1]+d[Z]*O));for(let O=0;O<tt.length;O+=3){let[V,Z,Y]=tt.slice(O,O+3).map(K=>K+J);nt.push([Y,Z,V],[V+X,Z+X,Y+X])}let z=mn(G)>0;for(let O=0;O<X;O++){let V=J+O,Z=J+(O+1)%X;nt.push(...z?[[V,Z,Z+X],[V,Z+X,V+X]]:[[Z,V,V+X],[Z,V+X,Z+X]])}}if(v&&Pl(l,c,u)<0)for(let it of nt)[it[1],it[2]]=[it[2],it[1]];let L={...j,kind:"mesh",position:v?[a[3]/10,a[7]/10,a[11]/10]:H,normal:[0,0,1],up:[0,1,0],vertices:q,triangles:nt};return delete L.contour,delete L.contourSegments,delete L.thickness,gs(L,t),{object:L,hasSpline:$,ellipse:W,affine:v,compound:!0,cutouts:0,removedBridgeCycles:S}}if(v){let q=[A,...D].map(O=>O.contour),nt=q.flat(),L=nt.length,it=[],G=A.contour.length;for(let O of D)it.push(G),G+=O.contour.length;if(L<3)throw new Error(`\u0412\u044B\u0440\u043E\u0436\u0434\u0435\u043D\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${n.name}\xBB.`);let X=ps(nt.flat(),it),J=[];if(X.length<3)throw new Error(`\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u043E\u0431\u044A\u0451\u043C \u0434\u0435\u0442\u0430\u043B\u0438 \xAB${n.name}\xBB.`);let tt=Math.abs(e.thin*1e3);for(let O of[-tt/2,tt/2])for(let V of nt)J.push([0,1,2].map(Z=>l[Z]*V[0]/_/5e3-c[Z]*V[1]/_/5e3-u[Z]*O/1e4));let at=[];for(let O=0;O<X.length;O+=3){let[V,Z,Y]=X.slice(O,O+3);at.push([Y,Z,V],[V+L,Z+L,Y+L])}let k=0;for(let O=0;O<q.length;O++){let V=q[O],Z=mn(V)*(O===0?1:-1)>0;for(let Y=0;Y<V.length;Y++){let K=k+Y,ot=k+(Y+1)%V.length;at.push(...Z?[[K,ot,ot+L],[K,ot+L,K+L]]:[[ot,K,K+L],[ot,K+L,ot+L]])}k+=V.length}if(Pl(l,c,u)<0)for(let O of at)[O[1],O[2]]=[O[2],O[1]];let z={...j,kind:"mesh",position:[a[3]/10,a[7]/10,a[11]/10],normal:[0,0,1],up:[0,1,0],vertices:J,triangles:at};return delete z.contour,delete z.contourSegments,delete z.contourHoles,delete z.thickness,gs(z,t),{object:z,hasSpline:$,ellipse:!1,affine:!0,cutouts:D.length,removedBridgeCycles:S,cutoutBridgeRepairs:U}}let st=Jv(j,t);return gs(j,t),{object:j,hasSpline:$,ellipse:W,affine:!1,cutouts:D.length,removedBridgeCycles:S,correctedFrame:st,cutoutBridgeRepairs:U}}async function wp(n,{name:t="\u041F\u0440\u043E\u0435\u043A\u0442 PRO100",onProgress:e=()=>{},forViewer:i=!1}={}){let r=new Go(n);if(String.fromCharCode(...r.bytes(4))!=="PSTS")throw new Error("\u0424\u0430\u0439\u043B \u043D\u0435 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u0442 \u043F\u0440\u043E\u0435\u043A\u0442 PRO100.");let o=r.string();if(!/^Version\d{1,6}$/.test(o))throw new Error(`\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0432\u0435\u0440\u0441\u0438\u044F \u043F\u0440\u043E\u0435\u043A\u0442\u0430 PRO100: ${o}.`);let a=Hv(r,o),l=String(t).replace(/\.(?:~?sto(?:\.bin)?|meb)$/i,""),c=xs(r,"project",a.entity),u=[{id:"pro100-root",kind:"group",name:l,position:[0,0,0],...ms(c)}],h=[],d={panels:0,groups:0,meshes:0,sourceMeshes:0,diagonalMeshes:0,splinePanels:0,ellipsePanels:0,affinePanels:0,compoundPanels:0,geometryCutouts:0,panelsWithCutouts:0,sourceBridgeCyclesRemoved:0,cutoutBridgeRepairs:0,correctedPanelFrames:0,sourceVersion:o,decodedBytes:r.length,contourToleranceMm:on,degenerateMeshFaces:0,repeatedIndexMeshFaces:0,coincidentPositionMeshFaces:0,invalidUvMeshFaces:0,sourceUvMeshes:0},g={checks:0},x={meshDataRegistry:new Map,forViewer:i},v=new WeakMap,y=new WeakSet,w=new Set,M=5e4,m,f=R=>{for(let E of Object.keys(R.properties))/^\.block\.cnc$|(?:^|\.)(?:drill\w*|boring|machining|hole\w*)(?:\.|$)/i.test(E)&&w.add(E)};f(c);let _=async(R,E)=>{if(E>128||u.length>M)throw new Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0433\u043B\u0443\u0431\u043E\u043A\u0430\u044F \u0438\u043B\u0438 \u0431\u043E\u043B\u044C\u0448\u0430\u044F \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 PRO100.");let b=r.string(),S=xs(r,b,a.entity),A=`pro100-${S.sourceOffset}`;if(f(S),b==="TGroup"){u.push({id:A,parentId:R,kind:"group",name:S.name&&S.name!=="inherited"?S.name:"\u0413\u0440\u0443\u043F\u043F\u0430",position:[0,0,0],sourceUid:S.uid,...ms(S)}),d.groups++;for(let T=0,C=r.count("\u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432 \u0433\u0440\u0443\u043F\u043F\u044B",M);T<C;T++)await _(A,E+1)}else if(b==="TFlatShape"){let T=Ho(r,a.part),C=_p(r,a.shape),P=Mp(S,T,C,{id:A,parentId:R,name:`\u041F\u0430\u043D\u0435\u043B\u044C ${d.panels+1}`,cutoutTopologyBudget:g});u.push(P.object),P.affine&&d.affinePanels++,P.compound&&d.compoundPanels++,P.object.kind==="mesh"?d.meshes++:d.panels++,P.hasSpline&&d.splinePanels++,P.ellipse&&d.ellipsePanels++,P.correctedFrame&&d.correctedPanelFrames++,P.cutouts&&d.panelsWithCutouts++,d.geometryCutouts+=P.cutouts,d.sourceBridgeCyclesRemoved+=P.removedBridgeCycles,d.cutoutBridgeRepairs+=P.cutoutBridgeRepairs??0}else if(b==="TDiagonal"){let T=Ho(r,a.part),C=yp(r);u.push(vp(S,T,C,{id:A,parentId:R,name:`\u041E\u0431\u044A\u0451\u043C\u043D\u0430\u044F \u0434\u0435\u0442\u0430\u043B\u044C ${d.diagonalMeshes+1}`})),d.meshes++,d.diagonalMeshes++}else if(b==="TMeshedShape"){let T=Ho(r,a.part);m??=await Promise.resolve().then(()=>(pp(),dp));let C=m.readPro100Meshes(r,x),P=T.matrix,N=[P[0],P[4],P[8]],D=[P[1],P[5],P[9]],U=[P[2],P[6],P[10]],B=[...N,...D,...U].join(","),F=Pl(N,D,U)<0,$=[C.meshes[C.selectedIndex]];for(let W=0;W<$.length;W++){let H=$[W];y.has(H)||(y.add(H),d.degenerateMeshFaces+=H.degenerateFaces||0,d.repeatedIndexMeshFaces+=H.repeatedIndexFaces||0,d.coincidentPositionMeshFaces+=H.coincidentPositionFaces||0,d.invalidUvMeshFaces+=H.invalidUvFaces||0);let j=v.get(H.vertices);j||(j=new Map,v.set(H.vertices,j));let st=j.get(B);st||(st={vertices:H.vertices.map(nt=>[0,1,2].map(L=>(N[L]*nt[0]+D[L]*nt[1]+U[L]*nt[2])/10)),triangles:F?H.triangles.map(([nt,L,it])=>[nt,it,L]):H.triangles},H.triangleUvs&&(st.triangleUvs=F?H.triangleUvs.map(([nt,L,it])=>[nt,it,L]):H.triangleUvs),j.set(B,st));let q={id:`${A}-${W}`,parentId:R,kind:"mesh",sourceEntityType:"TMeshedShape",name:S.name&&S.name!=="inherited"?S.name:`\u041E\u0431\u044A\u0435\u043A\u0442 ${d.meshes+1}`,position:[P[3]/10,P[7]/10,P[11]/10],normal:[0,0,1],up:[0,1,0],...st,material:Dl(S,T),sourceBounds:T.sourceBounds,sourceUid:S.uid,...ms(S)};gs(q,T),u.push(q),d.meshes++,d.sourceMeshes++,q.triangleUvs&&d.sourceUvMeshes++}}else throw new Error(`\u0422\u0438\u043F \u043E\u0431\u044A\u0435\u043A\u0442\u0430 \xAB${b}\xBB \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F (\u043F\u043E\u0437\u0438\u0446\u0438\u044F ${S.sourceOffset}).`);u.length%100===0&&e({percent:50+35*r.offset/r.length,message:`\u041E\u0431\u0440\u0430\u0431\u0430\u0442\u044B\u0432\u0430\u0435\u043C \u0434\u0435\u0442\u0430\u043B\u0438: ${d.panels}\u2026`})};for(let R=0,E=r.count("\u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432 \u043F\u0440\u043E\u0435\u043A\u0442\u0430",M);R<E;R++)await _("pro100-root",0);if(d.geometryBytesConsumed=r.offset,d.ignoredProjectMetadataBytes=r.length-r.offset,d.exactEdgePlaces=u.reduce((R,E)=>R+(E.edges?.length||0),0),d.unresolvedEdgingChoices=u.reduce((R,E)=>R+(E.sourceEdging?.filter(b=>b.status==="choice-required").length||0),0),d.unsupportedEdgingContours=u.filter(R=>R.sourceEdging?.some(E=>E.status==="unsupported-contour")).length,d.sourceEdgingPanels=u.filter(R=>R.sourceEdging?.length).length,d.technologyPropertyKeys=[...w],d.ignoredProjectMetadataBytes){let R=r.offset;d.sourceRoomBounds=r.vec(6).map(b=>b/10);let E=r.string();if(!["TRoom","TProjectInfo"].includes(E))throw new Error(`\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u0441\u043B\u0435 \u043C\u043E\u0434\u0435\u043B\u0438 PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${R}: ${E}.`)}let p=(R,E,b,S,A={})=>h.push({code:R,severity:E,message:b,...S===void 0?{}:{count:S},...A});return d.correctedPanelFrames&&p("panel-manufacturing-frame","info",`\u0414\u043B\u044F ${d.correctedPanelFrames} \u043F\u0440\u044F\u043C\u043E\u0443\u0433\u043E\u043B\u044C\u043D\u044B\u0445 \u0434\u0435\u0442\u0430\u043B\u0435\u0439 \u0448\u0438\u0440\u043E\u043A\u0430\u044F \u043F\u043B\u0430\u0441\u0442\u044C \u0438 \u0442\u043E\u043B\u0449\u0438\u043D\u0430 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u044B \u043F\u043E \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0439 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438. \u0424\u043E\u0440\u043C\u0430, \u0440\u0430\u0437\u043C\u0435\u0440\u044B \u0438 \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B.`,d.correctedPanelFrames),d.splinePanels&&p("curve-bezier-polyline","approximation",`\u041A\u0440\u0438\u0432\u044B\u0435 \u0411\u0435\u0437\u044C\u0435 \u0432 ${d.splinePanels} \u0434\u0435\u0442\u0430\u043B\u044F\u0445 \u043F\u0435\u0440\u0435\u0434\u0430\u043D\u044B \u043E\u0442\u0440\u0435\u0437\u043A\u0430\u043C\u0438 \u0441 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0438\u0435\u043C \u043D\u0435 \u0431\u043E\u043B\u0435\u0435 ${on} \u043C\u043C.`,d.splinePanels,{toleranceMm:on}),d.ellipsePanels&&p("curve-ellipse-polyline","approximation",`\u042D\u043B\u043B\u0438\u043F\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0434\u0443\u0433\u0438 \u0432 ${d.ellipsePanels} \u0434\u0435\u0442\u0430\u043B\u044F\u0445 \u043F\u0435\u0440\u0435\u0434\u0430\u043D\u044B \u043E\u0442\u0440\u0435\u0437\u043A\u0430\u043C\u0438 \u0441 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0438\u0435\u043C \u043D\u0435 \u0431\u043E\u043B\u0435\u0435 ${on} \u043C\u043C.`,d.ellipsePanels,{toleranceMm:on}),d.affinePanels&&p("affine-panel-mesh","attention",`${d.affinePanels} \u043D\u0430\u043A\u043B\u043E\u043D\u043D\u044B\u0445 \u0434\u0435\u0442\u0430\u043B\u0435\u0439 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B \u0441\u0435\u0442\u043A\u0430\u043C\u0438 \u0441 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0439 \u0444\u043E\u0440\u043C\u043E\u0439. \u041E\u043D\u0438 \u043D\u0435 \u0431\u0443\u0434\u0443\u0442 \u0440\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C\u0441\u044F \u043A\u0430\u043A \u043E\u0431\u044B\u0447\u043D\u044B\u0435 \u043F\u043B\u043E\u0441\u043A\u0438\u0435 \u043F\u0430\u043D\u0435\u043B\u0438 \u0411\u0410\u0417\u0418\u0421.`,d.affinePanels),d.compoundPanels&&p("compound-solid-mesh","info",`\u0421\u043E\u0441\u0442\u0430\u0432\u043D\u044B\u0435 \u043E\u0431\u044A\u0435\u043A\u0442\u044B \u0438\u0437 \u0432\u043D\u0435\u0448\u043D\u0438\u0445 \u043A\u043E\u043D\u0442\u0443\u0440\u043E\u0432 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B \u0441\u0435\u0442\u043A\u0430\u043C\u0438: ${d.compoundPanels}. \u0412\u0441\u0435 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u0447\u0430\u0441\u0442\u0438 \u0444\u043E\u0440\u043C\u044B \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B; \u043E\u043D\u0438 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u044B \u043F\u0440\u0438\u0441\u0430\u0434\u043A\u043E\u0439.`,d.compoundPanels),d.degenerateMeshFaces&&p("mesh-empty-faces","info",`\u0418\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u0433\u0440\u0430\u043D\u0438 \u0441 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u044E\u0449\u0438\u043C\u0438 \u0432\u0435\u0440\u0448\u0438\u043D\u0430\u043C\u0438: ${d.degenerateMeshFaces}. \u041E\u043D\u0438 \u043D\u0435 \u043E\u0431\u0440\u0430\u0437\u0443\u044E\u0442 \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u044C; \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0433\u0440\u0430\u043D\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B.`,d.degenerateMeshFaces),d.invalidUvMeshFaces&&p("mesh-invalid-uv","attention",`\u0412 \u0441\u0435\u0442\u043A\u0430\u0445 \u043D\u0430\u0439\u0434\u0435\u043D\u044B \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0435 UV-\u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B: ${d.invalidUvMeshFaces} \u0433\u0440\u0430\u043D\u0435\u0439. \u0413\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430, \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u0442\u0435\u043A\u0441\u0442\u0443\u0440 \u044D\u0442\u0438\u0445 \u0441\u0435\u0442\u043E\u043A \u043D\u0435 \u043F\u0440\u0438\u043C\u0435\u043D\u0435\u043D\u044B.`,d.invalidUvMeshFaces),d.geometryCutouts&&p("geometric-cutouts","info",`\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0435 \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0432\u044B\u0440\u0435\u0437\u044B: ${d.geometryCutouts} \u0432 ${d.panelsWithCutouts} \u0434\u0435\u0442\u0430\u043B\u044F\u0445. \u042D\u0442\u043E \u043A\u043E\u043D\u0442\u0443\u0440\u044B \u0444\u043E\u0440\u043C\u044B, \u0430 \u043D\u0435 \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u0438 \u0442\u0435\u0445\u043D\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u043F\u0440\u0438\u0441\u0430\u0434\u043A\u0438.`,d.geometryCutouts),d.cutoutBridgeRepairs&&p("cutout-bridge-repair","info",`\u0423\u0441\u0442\u0440\u0430\u043D\u0435\u043D\u044B \u0441\u0430\u043C\u043E\u043F\u0435\u0440\u0435\u0441\u0435\u0447\u0435\u043D\u0438\u044F \u0432 \u043C\u0435\u0441\u0442\u0430\u0445 \u043F\u0440\u0438\u043C\u044B\u043A\u0430\u043D\u0438\u044F \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0445 \u0432\u044B\u0440\u0435\u0437\u043E\u0432: ${d.cutoutBridgeRepairs}.`,d.cutoutBridgeRepairs),d.exactEdgePlaces&&p("edge-unknown-thickness","attention","\u041C\u0435\u0441\u0442\u0430 \u043A\u0440\u043E\u043C\u043A\u0438 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u044B \u0431\u0435\u0437 \u0437\u0430\u0434\u0430\u043D\u043D\u043E\u0439 \u0432 PRO100 \u0442\u043E\u043B\u0449\u0438\u043D\u044B; \u043F\u043E\u0434\u0440\u0435\u0437\u043A\u0430 \u043F\u0430\u043D\u0435\u043B\u0435\u0439 \u043E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u0430.",d.exactEdgePlaces),d.unresolvedEdgingChoices&&p("edge-side-choice","attention",`\u0414\u043B\u044F ${d.unresolvedEdgingChoices} \u043A\u0440\u043E\u043C\u043E\u043A PRO100 \u0445\u0440\u0430\u043D\u0438\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \xAB\u043E\u0434\u043D\u0430 \u0438\u0437 \u0434\u0432\u0443\u0445 \u0441\u0442\u043E\u0440\u043E\u043D\xBB. \u041D\u0443\u0436\u0435\u043D \u0432\u044B\u0431\u043E\u0440 \u0441\u0442\u043E\u0440\u043E\u043D\u044B.`,d.unresolvedEdgingChoices),d.unsupportedEdgingContours&&p("edge-unmapped-contour","attention",`\u0423 ${d.unsupportedEdgingContours} \u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432 \u0435\u0441\u0442\u044C \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043A\u0440\u043E\u043C\u043E\u043A, \u043D\u043E \u043A\u043E\u043D\u0442\u0443\u0440 \u043D\u0435 \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0435\u0442 \u0442\u043E\u0447\u043D\u043E \u0441\u043E\u043F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u043E\u0440\u043E\u043D\u044B. \u042D\u0442\u0438 \u043A\u0440\u043E\u043C\u043A\u0438 \u0442\u0440\u0435\u0431\u0443\u044E\u0442 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438.`,d.unsupportedEdgingContours),p(w.size?"cnc-unrecovered":"drilling-not-found",w.size?"attention":"info",w.size?"\u0412 \u043C\u043E\u0434\u0435\u043B\u0438 \u043D\u0430\u0439\u0434\u0435\u043D\u044B \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 CNC \u0438\u043B\u0438 \u043E\u0442\u0432\u0435\u0440\u0441\u0442\u0438\u0439. \u0418\u0445 \u0442\u0435\u0445\u043D\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u0438 \u043D\u0435 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u044B; \u043D\u0443\u0436\u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043F\u0440\u0438\u0441\u0430\u0434\u043A\u0438.":"\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u0438 \u0441\u0432\u0435\u0440\u043B\u0435\u043D\u0438\u044F \u0432 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 \u043C\u043E\u0434\u0435\u043B\u0438 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B. \u0413\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0432\u044B\u0440\u0435\u0437\u044B \u043F\u0435\u0440\u0435\u0434\u0430\u044E\u0442\u0441\u044F \u0441 \u043C\u043E\u0434\u0435\u043B\u044C\u044E, \u043D\u043E \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0430\u044E\u0442\u0441\u044F \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u044F\u043C\u0438 \u0442\u0435\u0445\u043D\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u043F\u0440\u0438\u0441\u0430\u0434\u043A\u0438."),d.attentionNotices=h.filter(R=>R.severity==="attention").length,d.approximationNotices=h.filter(R=>R.severity==="approximation").length,d.informationNotices=h.filter(R=>R.severity==="info").length,{name:l,sourceVersion:o.replace(/^Version/,""),objects:u,notices:h,warnings:h.filter(R=>R.severity==="attention").map(R=>R.message),metrics:d}}async function jv(n,t={}){return wp(Jd(n,t),t)}var zv,mp,xp,Vv,Vo,on,Go,gn,Fe,fi,zo,hi,ce,gp,Pl,mn,Ep=Qe(()=>{jd();Al();fp();zv=new TextDecoder("utf-8",{fatal:!0}),mp=new TextDecoder("windows-1251"),xp="8D3556197C43",Vv=`__${xp}`,Vo=Math.PI*2,on=.01,Go=class{constructor(t){this.data=t instanceof Uint8Array?t:new Uint8Array(t),this.view=new DataView(this.data.buffer,this.data.byteOffset,this.data.byteLength),this.offset=0,this.length=this.data.length}require(t){if(!Number.isSafeInteger(t)||t<0||this.offset+t>this.length)throw new Error(`\u041F\u043E\u0432\u0440\u0435\u0436\u0434\u0451\u043D\u043D\u044B\u0439 \u0444\u0430\u0439\u043B PRO100: \u043D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0434\u0430\u043D\u043D\u044B\u0445 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${this.offset}.`)}bytes(t){this.require(t);let e=this.data.subarray(this.offset,this.offset+t);return this.offset+=t,e}u8(){return this.require(1),this.data[this.offset++]}u32(){this.require(4);let t=this.view.getUint32(this.offset,!0);return this.offset+=4,t}i32(){this.require(4);let t=this.view.getInt32(this.offset,!0);return this.offset+=4,t}f64(){this.require(8);let t=this.view.getFloat64(this.offset,!0);if(this.offset+=8,!Number.isFinite(t))throw new Error(`\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0447\u0438\u0441\u043B\u043E PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${this.offset-8}.`);return t}f32(){this.require(4);let t=this.view.getFloat32(this.offset,!0);if(this.offset+=4,!Number.isFinite(t))throw new Error(`\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0432\u0435\u0440\u0448\u0438\u043D\u0430 PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${this.offset-4}.`);return t}vec(t){return Array.from({length:t},()=>this.f64())}string({ansi:t=!1}={}){let e=this.u32();if(e>1024*1024)throw new Error(`\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0434\u043B\u0438\u043D\u0430 \u0441\u0442\u0440\u043E\u043A\u0438 PRO100 \u0432 \u043F\u043E\u0437\u0438\u0446\u0438\u0438 ${this.offset-4}.`);let i=this.bytes(e);if(t)return mp.decode(i);try{return zv.decode(i)}catch{return mp.decode(i)}}count(t,e=1e5){let i=this.u32();if(i>e)throw new Error(`\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u043E\u0435 \u0447\u0438\u0441\u043B\u043E ${t} \u0432 \u0444\u0430\u0439\u043B\u0435 PRO100.`);return i}};gn=n=>Math.hypot(...n),Fe=(n,t)=>n.reduce((e,i,r)=>e+i*t[r],0),fi=(n,t)=>[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],zo=n=>{let t=gn(n);if(t<1e-12)throw new Error("\u041D\u0443\u043B\u0435\u0432\u0430\u044F \u043E\u0441\u044C \u0434\u0435\u0442\u0430\u043B\u0438 PRO100.");return n.map(e=>e/t)},hi=(n,t,e)=>[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e],ce=(n,t)=>Math.hypot(n[0]-t[0],n[1]-t[1]),gp=n=>(n%Vo+Vo)%Vo,Pl=(n,t,e)=>Fe(n,fi(t,e));mn=n=>n.reduce((t,e,i)=>{let r=n[(i+1)%n.length],s=n[0];return t+(e[0]-s[0])*(r[1]-s[1])-(r[0]-s[0])*(e[1]-s[1])},0)/2});var Ip={};vo(Ip,{PRO100_VIEWER_MESH_PRECISION_MM:()=>Bl,pro100PanelDimensions:()=>e1,pro100ToViewerModel:()=>i1});function Cp(n){return[Rp(n.up,n.normal),n.up,n.normal]}function Qv(n){let[t,e,i]=Cp(n),r=t[0],s=e[0],o=i[0],a=t[1],l=e[1],c=i[1],u=t[2],h=e[2],d=i[2],g=r+l+d,x;if(g>0){let y=2*Math.sqrt(g+1);x=[(h-c)/y,(o-u)/y,(a-s)/y,y/4]}else if(r>l&&r>d){let y=2*Math.sqrt(1+r-l-d);x=[y/4,(s+a)/y,(o+u)/y,(h-c)/y]}else if(l>d){let y=2*Math.sqrt(1+l-r-d);x=[(s+a)/y,y/4,(c+h)/y,(o-u)/y]}else{let y=2*Math.sqrt(1+d-r-l);x=[(o+u)/y,(c+h)/y,y/4,(a-s)/y]}let v=Math.hypot(...x);return x.map(y=>y/v)}function t1(n,t){let e=Cp(n);return n.position.map((i,r)=>i+e[0][r]*t[0]+e[1][r]*t[1]+e[2][r]*t[2])}function Ap(n){return n.contourSegments?n.contourSegments.map(t=>({type:t.type,a:t.from.slice(),b:t.to.slice(),...t.type==="arc"?{c:t.center.slice(),direction:Number(t.ccw)}:{}})):n.contour.map((t,e,i)=>({type:"line",a:t.slice(),b:i[(e+1)%i.length].slice()}))}function Tp(n){return n.map(t=>({type:t.type,a:t.from.slice(),b:t.to.slice(),...t.type==="arc"?{c:t.center.slice(),direction:Number(t.ccw)}:{}}))}function e1(n){if(n?.type!==4002||!(n.thickness>0&&Number.isFinite(n.thickness)))return null;try{let t=de(n.contour);return{width:t.width,height:t.height,thickness:n.thickness}}catch{return null}}function n1(n){let t=new Set;for(let h of n.triangles)for(let d of h)t.add(d);let e=[1/0,1/0,1/0],i=[-1/0,-1/0,-1/0];for(let h of t)for(let d=0;d<3;d++)e[d]=Math.min(e[d],n.vertices[h][d]),i[d]=Math.max(i[d],n.vertices[h][d]);let r=e.map((h,d)=>h+(i[d]-h)/2),s,o;for(let h of[[0,0,0],r,n.vertices[t.values().next().value],e,i]){let d=new Map,g=!0;for(let x of t){let v=Wo(n.vertices[x],h),y=v.map(Math.fround);if(y.some(w=>!Number.isFinite(w))||Math.hypot(...Wo(y,v))>Bl){g=!1;break}d.set(x,y)}if(g){for(let x of n.triangles)if(Math.hypot(...Ul(...x.map(v=>d.get(v))))===0&&Math.hypot(...Ul(...x.map(v=>n.vertices[v])))>0){g=!1;break}if(g){s=h,o=d;break}}}if(!o)throw new Error(`PRO100: \u0441\u0435\u0442\u043A\u0430 \xAB${n.name}\xBB \u043D\u0435 \u043F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u0438\u043C\u0430 \u0434\u043B\u044F \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430 \u0441 \u0442\u043E\u0447\u043D\u043E\u0441\u0442\u044C\u044E ${Bl} \u043C\u043C \u0431\u0435\u0437 \u0441\u0445\u043B\u043E\u043F\u044B\u0432\u0430\u043D\u0438\u044F \u0433\u0440\u0430\u043D\u0435\u0439.`);let a=n.triangles.length*3,l=new Float32Array(a*3),c=new Float32Array(a*3),u=new Float32Array(a*2);return n.triangles.forEach((h,d)=>{let g=h.map(y=>o.get(y)),x=Ul(...g),v=Math.hypot(...x);if(v)for(let y=0;y<3;y++)x[y]/=v;for(let y=0;y<3;y++)l.set(g[y],d*9+y*3),c.set(x,d*9+y*3),n.triangleUvs&&u.set(n.triangleUvs[d][y],d*6+y*2)}),{origin:s,stream:{positions:l,normals:c,uv:u,matrix:Kv.slice(),flag:1}}}function i1(n,{filename:t="",sourceVersion:e=n?.sourceVersion??"",bytes:i=0,onProgress:r=()=>{}}={}){if(typeof r!="function"||typeof t!="string"||t.length>16384||t.includes("\0")||!Number.isSafeInteger(i)||i<0||i>64*1024*1024)throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430 PRO100.");let s=op(n),o=[],a=new Map,l=Object.create(null),c=new Set,u=new Map,h=new WeakMap,d=0,g={objects:0,panels:0,profiles:0,revolutions:0,hardware:0,importedObjects:0,importedGroups:0,parametricHardware:0,drillingObjects:0,holes:0,omittedHardware:0,helpers:0,dimensions:0,unsupported:0,machining:0,edges:0};for(let[w,M]of s.objects.entries()){let m={id:M.id,name:M.name,type:M.kind==="panel"?4002:M.kind==="mesh"?1e4:1005,position:M.position.slice(),rotation:Qv(M),children:[]};if(M.sourceEdging&&(m.sourceEdging=M.sourceEdging.map(f=>({...f,candidateEdgeIndexes:f.candidateEdgeIndexes.slice()}))),M.material){let f={name:M.material.name,texturePath:M.material.texturePath,...M.material.sourceTexture?{sourceTexture:{...M.material.sourceTexture,matrix:M.material.sourceTexture.matrix.slice(),alignment:M.material.sourceTexture.alignment.slice()}}:{}};m.sourceMaterial=f,c.add(f.name),u.set(JSON.stringify([f.name,f.texturePath]),f)}if(M.kind==="panel"){m.contour=Ap(M);for(let f of M.contourHoles??[])m.contour.push(...Ap(f));m.thickness=M.thickness,m.material=M.material.name,m.textureDirection=0,m.textureAngle=0,m.sourceTextureProjection="unverified",m.butts=M.edges.map(f=>({element:f.index,material:f.material.name,thickness:f.material.thickness,clip:f.material.clipPanel,...Number.isFinite(f.material.allowance)?{allowance:f.material.allowance}:{},sourceUnknownThickness:f.material.sourceUnknownThickness===!0})),M.nativeCuts?.length&&(m.cuts=M.nativeCuts.map(f=>({name:f.name,front:f.front,contour:Tp(f.section),trajectory:f.trajectories.flatMap(Tp)})),g.machining++);for(let f of m.butts)c.add(f.material);g.panels++,g.edges+=m.butts.length}else if(M.kind==="mesh"){let f=h.get(M.vertices);f||(f=new WeakMap,h.set(M.vertices,f));let _=f.get(M.triangles);_||(_=new Map,f.set(M.triangles,_));let p=_.get(M.triangleUvs??null);p||(p={...n1(M),materials:new Map},_.set(M.triangleUvs??null,p));let R=M.material.name,E=p.materials.get(R);E===void 0&&(E=`pro100-mesh-${d++}`,p.materials.set(R,E),l[E]=[{...p.stream,material:R}]),m.position=t1(M,p.origin),m.meshRef=E,m.imported=!0,m.sourceUv=!!M.triangleUvs,g.importedObjects++}if(g.objects++,a.set(M.id,m),M.parentId===null)o.push(m);else{let f=a.get(M.parentId);if(!f)throw new Error("\u041D\u0430\u0440\u0443\u0448\u0435\u043D\u0430 \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0441\u0442\u044C \u043C\u043E\u0434\u0435\u043B\u0438 PRO100.");f.children.push(m)}w%100===0&&r({percent:90+Math.floor(w/s.objects.length*8),message:"\u041F\u043E\u0434\u0433\u043E\u0442\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u043C \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044E PRO100\u2026"})}Object.assign(g,wo(o));let x=new Set,v=s.notices.map(w=>w.code!=="edge-side-choice"?{...w}:(x.add(w.message),{...w,message:`\u0414\u043B\u044F ${w.count} \u043A\u0440\u043E\u043C\u043E\u043A PRO100 \u0445\u0440\u0430\u043D\u0438\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \xAB\u043E\u0434\u043D\u0430 \u0438\u0437 \u0434\u0432\u0443\u0445 \u0441\u0442\u043E\u0440\u043E\u043D\xBB. \u0422\u043E\u0447\u043D\u0430\u044F \u0441\u0442\u043E\u0440\u043E\u043D\u0430 \u0432 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u0430; \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u044B\u0435 \u043C\u0435\u0441\u0442\u0430 \u043A\u0440\u043E\u043C\u043A\u0438.`})),y=new Set(s.warnings.filter(w=>!x.has(w)));for(let w of v)w.severity==="attention"&&y.add(w.message);return{objects:o,meshLibrary:l,hardwareLibrary:{},materialNames:[...c].filter(Boolean),sourceMaterials:[...u.values()],stats:g,issues:[],warnings:[...y],notices:v,title:s.name,version:String(e),sourceVersion:String(e),sourceFormat:"pro100",sourceFilename:t.split(/[\\/]/).at(-1),thumbnail:null,bytes:i,sourceMetrics:n.metrics?{...n.metrics}:null,capabilities:{panelDimensions:!0,geometricCutouts:!0,sourceMeshUvs:!0,parametricHardware:!1,technologicalDrilling:!1,facadeRoles:!1,sourcePanelTextureProjection:!1}}}var Bl,Kv,Rp,Wo,Ul,Pp=Qe(()=>{Al();Nn();Bl=.001,Kv=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],Rp=(n,t)=>[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],Wo=(n,t)=>n.map((e,i)=>e-t[i]),Ul=(n,t,e)=>Rp(Wo(t,n),Wo(e,n))});Nn();var Ln=n=>n===5||n===6;function Vc(n){if(!n)return{};let t=n.value;if((t==null||t==="")&&!n.children?.length)return{};let e=r=>({hasNotes:!0,notesIssue:r});if(typeof t!="string"||n.children?.length)return e("\u0417\u0430\u043C\u0435\u0442\u043A\u0430 \u0411\u0410\u0417\u0418\u0421 \u043F\u0440\u0438\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442, \u043D\u043E \u0435\u0451 \u0444\u043E\u0440\u043C\u0430\u0442 \u043D\u0435 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D.");if(t.length>65536)return e("\u0417\u0430\u043C\u0435\u0442\u043A\u0430 \u0411\u0410\u0417\u0418\u0421 \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0435\u0442 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u043E\u0431\u044A\u0451\u043C \u0442\u0435\u043A\u0441\u0442\u0430.");if(/^\s*\{\\rtf(?:\d+)?\b/i.test(t)||/^\s*(?:<!doctype\s+html|<html\b)/i.test(t))return e("\u0417\u0430\u043C\u0435\u0442\u043A\u0430 \u0411\u0410\u0417\u0418\u0421 \u043F\u0440\u0438\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u0432 \u043D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u043E\u043C \u0442\u0435\u043A\u0441\u0442\u043E\u0432\u043E\u043C \u0444\u043E\u0440\u043C\u0430\u0442\u0435.");let i=t.replace(/\r\n?/g,`
`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").trim();return i?{hasNotes:!0,notes:i}:{}}var Gc=64*1024*1024,Xr=128*1024*1024,px=2e6,mx=5e5,xf=new TextDecoder("utf-8"),_f=new TextDecoder("utf-16le"),yf=["Rx","Ry","Rz","Rw"],Ii=class extends Error{},$r=class extends Error{},Hc=class extends Error{constructor(){super("\u041C\u043E\u0434\u0435\u043B\u044C \u0411\u0410\u0417\u0418\u0421 \u0437\u0430\u0449\u0438\u0449\u0435\u043D\u0430. \u0414\u043B\u044F \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 \u043F\u043E\u043F\u0440\u043E\u0441\u0438\u0442\u0435 \u0430\u0432\u0442\u043E\u0440\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043A\u043E\u043F\u0438\u044E B3D \u0431\u0435\u0437 \u0437\u0430\u0449\u0438\u0442\u044B.")}},Pi=class{constructor(t,e=0){this.bytes=t,this.dv=new DataView(t.buffer,t.byteOffset,t.byteLength),this.p=e}need(t){if(t<0||this.p+t>this.bytes.length)throw new $r("\u0424\u0430\u0439\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D \u0438\u043B\u0438 \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0451\u043D.")}u8(){return this.need(1),this.dv.getUint8(this.p++)}u32(){this.need(4);let t=this.dv.getUint32(this.p,!0);return this.p+=4,t}i32(){this.need(4);let t=this.dv.getInt32(this.p,!0);return this.p+=4,t}f64(t=!1){this.need(8);let e=this.dv.getFloat64(this.p,!0);if(this.p+=8,Number.isFinite(e))return e;if(t&&Number.isNaN(e))return null;throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u0430 \u0432 \u0444\u0430\u0439\u043B\u0435.")}f32(){this.need(4);let t=this.dv.getFloat32(this.p,!0);if(this.p+=4,!Number.isFinite(t))throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0432\u0435\u0440\u0448\u0438\u043D\u0430 \u0432 \u0444\u0430\u0439\u043B\u0435.");return t}take(t){this.need(t);let e=this.bytes.subarray(this.p,this.p+t);return this.p+=t,e}};function pf(n){let t=n.u32();if(t<1||t>2e4)throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u0442\u0430\u0431\u043B\u0438\u0446\u0430 \u043F\u043E\u043B\u0435\u0439 B3D.");let e=Array.from({length:t},()=>{let a=n.u32();if(a>1024)throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0438\u043C\u044F \u043F\u043E\u043B\u044F B3D.");return xf.decode(n.take(a))}),i=0,r=0,s;function o(a,l=!0,c="",u=null){if(a>100||++i>px)throw new Error("\u041C\u043E\u0434\u0435\u043B\u044C \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u0430\u044F \u0434\u043B\u044F \u044D\u0442\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0438 \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0449\u0438\u043A\u0430.");let h=n.u32(),d=n.u32(),g=n.u8();if(h!==4294967295&&h>=e.length||d>1e5)throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 B3D.");let x=e[h]||"";if(a===0&&(s=x),s==="Document"&&(a===1&&x==="Undo"||c==="Params"&&x==="IgnoredErrors")&&(l=!1),l&&++r>mx)throw new Error("\u041C\u043E\u0434\u0435\u043B\u044C \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u0430\u044F \u0434\u043B\u044F \u044D\u0442\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0438 \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0449\u0438\u043A\u0430.");let v=u&&c==="Trans"&&yf.includes(x);v&&u.rotationFields++;let y=null;if(g===1||g===2)y=g===2;else if(g===3)y=n.u8();else if(g===4)y=n.i32();else if(g===5||g===9){let f=s==="Document"&&c==="Obj"&&x==="RealLAngle"&&g===5&&d===0,_=v&&g===5&&d===0;y=n.f64(f||_),_&&y===null&&(u.unsetRotation??=new Set).add(x)}else if(g===6){let f=n.take(n.u32()*2);l&&(y=_f.decode(f))}else if(g===7){let f=n.take(n.u32());(l||u&&x==="Contour")&&(y=f)}else if(g!==0&&g!==8)throw new Ii(`\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u0442\u0438\u043F \u0434\u0430\u043D\u043D\u044B\u0445 B3D: ${g}.`);let w=s==="Document"&&x==="Obj"?{rotationFields:0,transforms:0}:null;u&&c==="Obj"&&(x==="Type"&&(u.type=u.type===void 0?y:null),x==="Trans"&&u.transforms++,x==="Objs"&&d&&(u.hasGeometry=!0),x==="Contour"&&((u.contour!==void 0||!(y instanceof Uint8Array)||d)&&(u.hasGeometry=!0),u.contour=y),(x==="TriData"||x==="Trajectory"||x==="BentContour")&&(u.hasGeometry=!0));let M=w||(x==="Trans"&&c==="Obj"?u:null),m=l?[]:null;for(let f=0;f<d;f++){let _=o(a+1,l,x,M);l&&_&&m.push(_)}if(w?.unsetRotation){if(w.type!==8100||w.hasGeometry||w.transforms!==1||w.rotationFields!==4||w.unsetRotation.size!==4)throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u0430 \u0432 \u0444\u0430\u0439\u043B\u0435.");let f=w.contour;f&&!(f.length===4&&f.every(_=>_===0))&&hn(f)}return l?{name:x,value:y,children:m}:null}return o(0)}var Et=(n,t)=>n?.children.find(e=>e.name===t),rt=(n,t,e=null)=>Et(n,t)?.value??e,vf=n=>["X","Y","Z"].map(t=>rt(n,t,0));function gx(n){let t=rt(n,"Size"),e=rt(n,"Length"),i=rt(n,"Value",t),r=rt(n,"TextOffset",0);if(![t,e,i,r].every(s=>typeof s=="number"&&Number.isFinite(s)&&Math.abs(s)<1e5)||t<=0)throw new Error("\u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u043B\u0438\u043D\u0435\u0439\u043D\u044B\u0439 \u0440\u0430\u0437\u043C\u0435\u0440");return{size:t,length:e,value:i,textOffset:r,color:rt(n,"Color")}}function xx(n){if(!n||rt(n,"AnimType",0)===0)return null;let t=rt(n,"AnimType");if(![1,2].includes(t))throw new Error("\u044D\u0442\u043E\u0442 \u0442\u0438\u043F \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F");let e=l=>["x","y","z"].map(c=>rt(Et(n,l),c)),i=e("AxisStart"),r=e("AxisEnd");if(![...i,...r].every(l=>typeof l=="number"&&Number.isFinite(l)&&Math.abs(l)<1e7)||Math.hypot(...r.map((l,c)=>l-i[c]))<1e-6)throw new Error("\u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u043E\u0441\u044C \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438");let s=rt(n,"Limit",75),o=rt(n,"Shift",18),a=rt(n,"Duration",1);if(t===1&&(!Number.isFinite(s)||Math.abs(s)>360))throw new Error("\u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0443\u0433\u043E\u043B \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438");if(!Number.isFinite(a)||a<=0||a>60)throw new Error("\u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438");if(t===1&&(!Number.isFinite(o)||Math.abs(o)>1e5))throw new Error("\u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0441\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438");return{type:t,start:i,end:r,angle:t===1?s:0,shift:t===1?o:0,duration:a}}function hn(n){if(!(n instanceof Uint8Array))throw new Error("\u041A\u043E\u043D\u0442\u0443\u0440 \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442.");let t=new Pi(n),e=t.u32();if(!e||e>2e4)throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u0440\u0430\u0437\u043C\u0435\u0440 \u043A\u043E\u043D\u0442\u0443\u0440\u0430.");let i=[];for(let r=0;r<e;r++){let s=t.u8();if(s===16)i.push({type:"line",a:[t.f64(),t.f64()],b:[t.f64(),t.f64()]});else if(s===17||s===20)i.push({type:"circle",c:[t.f64(),t.f64()],radius:t.f64(),direction:s===20?0:1});else if(s===18)i.push({type:"arc",c:[t.f64(),t.f64()],a:[t.f64(),t.f64()],b:[t.f64(),t.f64()],direction:t.u8()});else throw new Error(`\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u044D\u043B\u0435\u043C\u0435\u043D\u0442 \u043A\u043E\u043D\u0442\u0443\u0440\u0430 ${s}.`)}if(![0,e*4].includes(n.length-t.p))throw new Error("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u043E\u0435 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0435\u043D\u0438\u0435 \u043A\u043E\u043D\u0442\u0443\u0440\u0430.");return i}function _x(n){let t={position:vf(n),direction:["DirX","DirY","DirZ"].map(e=>rt(n,e,0)),radius:rt(n,"Radius",0),depth:rt(n,"Depth",0),mode:rt(n,"DrillMode",0)};if(Et(n,"Contour"))try{t.contour=hn(rt(n,"Contour"))}catch(e){t.contourError=e.message}return t}function mf(n){let t=new Pi(n),e=t.u32(),i=[];if(!e||e>1e3)throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u043F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C.");for(let r=0;r<e;r++){let s=t.u32();if(s>1e4)throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B.");let o=_f.decode(t.take(s*2)),a=Array.from({length:16},()=>t.f64()),l=t.u8(),c=t.u32();if(![0,1].includes(l)||c>1e6)throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u0441\u0435\u0442\u043A\u0430 \u0444\u0443\u0440\u043D\u0438\u0442\u0443\u0440\u044B.");t.need(c*112);let u=new Float32Array(c*9),h=new Float32Array(c*9),d=new Float32Array(c*6);for(let g=0;g<c;g++){for(let x=0;x<9;x++)u[g*9+x]=t.f32();for(let x=0;x<9;x++)h[g*9+x]=t.f32();t.take(12);for(let x=0;x<6;x++)d[g*6+x]=t.f32();t.take(4)}i.push({material:o,matrix:a,positions:u,normals:h,uv:d,flag:l})}if(t.p!==n.length)throw new Error("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u043E\u0435 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0435\u043D\u0438\u0435 \u0441\u0435\u0442\u043A\u0438 \u0444\u0443\u0440\u043D\u0438\u0442\u0443\u0440\u044B.");return i}var gf=[64,128,0];async function yx(n,t){if(n.length<6)throw new $r("\u041E\u0431\u0440\u0435\u0437\u0430\u043D\u043D\u044B\u0439 \u043F\u043E\u0442\u043E\u043A \u043C\u043E\u0434\u0435\u043B\u0438.");if(typeof t.readStream=="function"){let{data:e,consumed:i}=await t.readStream(n,Xr);if(!Number.isInteger(i)||i<6||!gf.includes(n.length-i))throw new Ii("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u043E\u0435 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0435\u043D\u0438\u0435 \u0441\u0436\u0430\u0442\u043E\u0433\u043E \u043F\u043E\u0442\u043E\u043A\u0430 \u043C\u043E\u0434\u0435\u043B\u0438 B3D.");return e}for(let e of gf)if(!(n.length-e<6))try{return await t(n.subarray(0,n.length-e),Xr)}catch(i){if(e===0||i?.message?.includes("128 \u041C\u0411")||i?.code==="ERR_BUFFER_TOO_LARGE")throw i}}async function bf(n,t){let e=n instanceof Uint8Array?n:new Uint8Array(n);if(e.length>Gc)throw new Error("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 B3D \u0440\u0430\u0437\u043C\u0435\u0440\u043E\u043C \u0434\u043E 64 \u041C\u0411.");if(xf.decode(e.subarray(0,4))!=="BZ85")throw new Error("\u042D\u0442\u043E \u043D\u0435 \u043C\u043E\u0434\u0435\u043B\u044C \u0411\u0410\u0417\u0418\u0421 \u0432 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u043E\u043C \u0444\u043E\u0440\u043C\u0430\u0442\u0435 BZ85. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0444\u0430\u0439\u043B .b3d.");if(e.length<30)throw new $r("\u0424\u0430\u0439\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D \u0438\u043B\u0438 \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0451\u043D.");if(e[4]!==1||e[5]!==0||e[6]!==0||e[7]!==255)throw new Ii("\u042D\u0442\u0430 \u0432\u0435\u0440\u0441\u0438\u044F \u043A\u043E\u043D\u0442\u0435\u0439\u043D\u0435\u0440\u0430 B3D \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F.");let i=new Pi(e,9),r=pf(i);if(r.name!=="Header")throw new Error("\u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u043C\u043E\u0434\u0435\u043B\u0438 \u0411\u0410\u0417\u0418\u0421.");let s=i.take(5),o=[1,0,0,255].every((_,p)=>s[p]===_);if(o&&s[4]===3&&(rt(Et(Et(r,"Protection"),"Encrypt"),"FilePassword")||rt(Et(r,"Encrypt"),"Password")))throw new Hc;if(!o||s[4]!==1)throw new Ii("\u042D\u0442\u0430 \u0443\u043F\u0430\u043A\u043E\u0432\u043A\u0430 \u043C\u043E\u0434\u0435\u043B\u0438 B3D \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F.");let a=await yx(e.subarray(i.p),t);if(a.length>Xr)throw new Error("\u0420\u0430\u0441\u043F\u0430\u043A\u043E\u0432\u0430\u043D\u043D\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0435\u0442 128 \u041C\u0411.");let l=new Pi(a),c=pf(l);if(c.name!=="Document"||l.p!==a.length)throw new Error("\u0421\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 \u043C\u043E\u0434\u0435\u043B\u0438 \u043E\u0442\u043B\u0438\u0447\u0430\u0435\u0442\u0441\u044F \u043E\u0442 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0438 B3D.");let u=Et(c,"Model");if(!u)throw new Error("\u0412 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 \u0434\u0435\u0440\u0435\u0432\u0430 3D-\u043C\u043E\u0434\u0435\u043B\u0438.");let h={objects:0,panels:0,profiles:0,revolutions:0,hardware:0,importedObjects:0,importedGroups:0,parametricHardware:0,drillingObjects:0,holes:0,omittedHardware:0,helpers:0,dimensions:0,unsupported:0,machining:0,edges:0},d=[],g={},x={},v=new Set;for(let _ of Et(c,"FurnList")?.children||[]){let p=(Et(_,"Holes")?.children||[]).map(_x);for(let b of p)b.contourError&&(h.unsupported++,d.push(`\u041A\u043E\u043D\u0442\u0443\u0440 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \xAB${rt(_,"Name","")}\xBB: ${b.contourError}`));g[rt(_,"FastID")]={name:rt(_,"Name",""),paramType:rt(_,"ParamType",0),holes:p,min:["MinX","MinY","MinZ"].map(b=>rt(_,b,0)),max:["MaxX","MaxY","MaxZ"].map(b=>rt(_,b,0)),offset:rt(_,"ParamOffset",0),hingeOffset:rt(Et(_,"ParData"),"HingeOffset",0)};let R=rt(_,"TriData"),E=g[rt(_,"FastID")];if(E.drillingOnly=Ln(E.paramType)||E.paramType===0&&!R&&p.length>0&&(/^(?:[dдø⌀]\s*)?\d+(?:[.,]\d+)?\s*[xх×*]\s*\d+(?:[.,]\d+)?$/i.test(E.name.trim())||/^(?:отверсти|сверлени|присадк|зенковк)/i.test(E.name.trim())),R instanceof Uint8Array)try{x[rt(_,"FastID")]=mf(R)}catch(b){d.push(`\u0424\u0443\u0440\u043D\u0438\u0442\u0443\u0440\u0430 \xAB${rt(_,"Name","")}\xBB: ${b.message}`)}}function y(_){let p=rt(_,"Type"),R=rt(_,"Name","\u041E\u0431\u044A\u0435\u043A\u0442"),E=Et(_,"Trans"),b={id:rt(_,"ID"),name:R,type:p,position:vf(E),rotation:yf.map((P,N)=>rt(E,P,N===3?1:0)),color:rt(_,"Color"),children:[]},S=p===1005?Et(_,"JointData"):null;(S?.value?.length||S?.children.length)&&(b.jointScheme=!0),Object.assign(b,Vc(Et(Et(_,"Params"),"ObjectNotes"))),b.notesIssue&&d.push(`\u0417\u0430\u043C\u0435\u0442\u043A\u0430 \xAB${R}\xBB: ${b.notesIssue}`);let A=rt(_,"ArtPos");typeof A=="string"&&A.trim()&&(b.bazisPosition=A.trim());let T=rt(_,"Des");typeof T=="string"&&T.trim()&&(b.bazisDesignation=T.trim());let C=Et(Et(Et(_,"Params"),"MaterialAttendance"),"List")?.children||[];for(let P of C){let N=rt(P,"Name",""),D=rt(P,"Count");if(typeof N!="string"||!N.trim()||typeof D!="number"||!Number.isFinite(D)||D<0){d.push(`\u0414\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B \u0443 \xAB${R}\xBB: \u043D\u0435 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043E \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0438\u043B\u0438 \u043D\u0435\u043E\u0442\u0440\u0438\u0446\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0435 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E.`);continue}(b.additionalMaterials||=[]).push({name:N,quantity:D,unit:String(rt(P,"Measure","")),article:String(rt(P,"Art",""))})}try{let P=xx(Et(_,"Anim"));P&&(b.animation=P)}catch(P){d.push(`\u0410\u043D\u0438\u043C\u0430\u0446\u0438\u044F \xAB${R}\xBB: ${P.message}.`)}if(h.objects++,p===9e3){try{if(h.dimensions>=1e3)throw new Error("\u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u043F\u0440\u0435\u0434\u0435\u043B 1000 \u0440\u0430\u0437\u043C\u0435\u0440\u043E\u0432");b.modelDimension=gx(_),h.dimensions++}catch(P){h.unsupported++,d.push(`\u0420\u0430\u0437\u043C\u0435\u0440 \u2116${b.id}: ${P.message}.`)}return b}if([1001,8001,6e3].includes(p))return h.helpers++,b.helper=!0,p===1001&&(b.dimensions=["Width","Height","Depth"].map(P=>rt(_,P,0))),p===8001&&(b.segment=["Pos1","Pos2"].map(P=>["x","y","z"].map(N=>rt(Et(_,P),N,0)))),b;for(let P of Et(_,"Objs")?.children||[])if(P.name==="Obj"){let N=y(P);N?b.children.push(N):p===1004&&(b.readIssue="\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u043E\u043F\u0435\u0440\u0430\u043D\u0434 \u0432\u044B\u0447\u0438\u0442\u0430\u043D\u0438\u044F.")}if([4002,2004,999].includes(p))try{if(b.contour=hn(rt(_,"Contour")),p===4002&&rt(_,"Bent",!1)&&(b.bent={contour:[],direction:rt(_,"BentDirection",0),interlayerThickness:rt(_,"InterlayerThickness",0)},b.bent.contour=hn(rt(_,"BentContour"))),b.thickness=rt(_,"Thick",rt(_,"Thickness")),p===2004&&b.thickness<0&&(b.extrusionOffset=b.thickness,b.thickness=-b.thickness),!(b.thickness>0&&b.thickness<1e5))throw new Error("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0442\u043E\u043B\u0449\u0438\u043D\u0430 \u0434\u0435\u0442\u0430\u043B\u0438.");b.material=rt(_,"Mat",""),v.add(b.material),b.textureDirection=rt(_,"TexDir",0),b.textureAngle=rt(_,"TexAngle",b.textureDirection===1?Math.PI/2:0);let P=Et(_,"Plastics")?.children||[];P.length&&(b.plastics=P.map(N=>({material:rt(N,"Mat",""),thickness:rt(N,"Thick",0),side:rt(N,"Side",0),textureDirection:rt(N,"TexDir",0),textureAngle:rt(N,"TexAngle",rt(N,"TexDir",0)===1?Math.PI/2:0)})));for(let N of b.plastics||[])v.add(N.material);b.butts=(Et(_,"Butts")?.children||[]).map(N=>{let D=rt(N,"Width"),U=rt(N,"Clip"),B=rt(N,"Allowance");return{material:rt(N,"Mat",""),element:rt(N,"Elem",-1),thickness:rt(N,"Thick",0),...[!1,!0,0,1].includes(U)?{clip:!!U}:{},...Number.isFinite(B)?{allowance:B}:{},...Number.isFinite(D)&&D>0?{width:D}:{}}}),b.butts.forEach(N=>v.add(N.material)),h.edges+=b.butts.length,b.cuts=[];for(let N of Et(_,"Cuts")?.children||[])try{let D=rt(N,"Type",0);if(![0,1,2].includes(D))throw new Error("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0442\u0438\u043F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 "+D+".");let U={name:rt(N,"Name","\u041F\u0430\u0437"),contour:hn(rt(N,"Contour")),front:rt(N,"Front",!1)};if(D===2){if(U.kind="pocket",U.depth=rt(N,"Thickness",0),!Number.isFinite(U.depth)||!U.depth||Math.abs(U.depth)>1e5)throw new Error("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0433\u043B\u0443\u0431\u0438\u043D\u0430 \u0432\u044B\u0435\u043C\u043A\u0438.");U.trajectory=[]}else U.trajectory=hn(rt(N,"Trajectory"));b.cuts.push(U)}catch(D){b.readIssue=D.message,h.unsupported++,d.push(R+" \u2014 "+rt(N,"Name","\u041F\u0430\u0437")+": "+D.message)}b.clipPlanes=(Et(_,"ClipPlanes")?.children||[]).map(N=>Object.fromEntries(N.children.map(D=>[D.name,D.value]))),p===4002?h.panels++:h.profiles++,(Et(_,"Cuts")||Et(_,"ClipPlanes")?.children.length)&&h.machining++}catch(P){return b.readIssue=P.message,h.unsupported++,d.push(`${R}: ${P.message}`),p===4002||b.children.length?b:null}else if(p===2001)try{b.sweep={section:hn(rt(_,"Contour")),trajectory:hn(rt(_,"Trajectory"))},b.material=rt(_,"Mat",""),b.textureDirection=rt(_,"TexDir",0),b.textureAngle=rt(_,"TexAngle",b.textureDirection===1?Math.PI/2:0),v.add(b.material),h.profiles++}catch(P){b.readIssue=P.message,h.unsupported++,d.push(`${R}: ${P.message}`)}else if(p===2002)try{b.revolution=hn(rt(_,"Contour")),b.material=rt(_,"Mat",""),v.add(b.material),h.revolutions++}catch(P){b.readIssue=P.message,h.unsupported++,d.push(`${R}: ${P.message}`)}else if(p===1e4)try{let P=rt(_,"TriData");if(!(P instanceof Uint8Array))throw new Error("\u0412 \u043E\u0431\u044A\u0435\u043A\u0442\u0435 \u043D\u0435\u0442 \u043F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0439 \u0441\u0435\u0442\u043A\u0438.");let N=mf(P);if(!N.some(D=>D.positions.length))throw new Error("\u041F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u0430\u044F \u0441\u0435\u0442\u043A\u0430 \u043F\u0443\u0441\u0442\u0430.");b.meshRef=`imported:${h.importedObjects++}`,b.imported=!0,x[b.meshRef]=N}catch(P){h.unsupported++,d.push(`3D-\u043E\u0431\u044A\u0435\u043A\u0442 \xAB${R}\xBB: ${P.message}`)}else if(p===10001)h.importedGroups++,(R==="\u041E\u0431\u044A\u0435\u043A\u0442"||!R)&&(b.name="3D-\u043E\u0431\u044A\u0435\u043A\u0442");else if(p===3001){let P=rt(_,"FastID");b.hardwareRef=P,h.holes+=g[P]?.holes.length||0,x[P]?(b.meshRef=P,h.hardware++):g[P]?.drillingOnly?h.drillingObjects++:[1,2,3,4,8,9,12].includes(g[P]?.paramType)?h.parametricHardware++:(h.omittedHardware++,d.push(`\xAB${R}\xBB: \u0432 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 \u043F\u043E\u043B\u0438\u0433\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0439 \u0441\u0435\u0442\u043A\u0438 \u0438\u043B\u0438 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u043E\u0439 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u0444\u043E\u0440\u043C\u044B.`))}else p===1004?b.booleanOperation="subtract":[1002,1005,4001,4004,7004].includes(p)||(h.unsupported++,d.push(`\xAB${R}\xBB: \u0442\u0438\u043F ${p} \u043F\u043E\u043A\u0430 \u043D\u0435 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0435\u0442\u0441\u044F.`));return b}let w=u.children.filter(_=>_.name==="Obj").map(y).filter(Boolean);if(!h.panels&&!h.profiles&&!h.revolutions&&!h.hardware&&!h.importedObjects)throw new Error("\u0412 \u044D\u0442\u043E\u043C \u0444\u0430\u0439\u043B\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044E \u0434\u043B\u044F \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430.");Object.assign(h,wo(w));let M=new Set;function m(_){_.meshRef!==void 0&&M.add(String(_.meshRef)),_.children.forEach(m)}w.forEach(m);for(let _ of Object.keys(x))M.has(_)||delete x[_];for(let _ of Object.values(x))for(let p of _)v.add(p.material);let f=Vc(Et(Et(Et(c,"ModelParams"),"Params"),"ObjectNotes"));return f.notesIssue&&d.push(`\u0417\u0430\u043C\u0435\u0442\u043A\u0430 \u043C\u043E\u0434\u0435\u043B\u0438: ${f.notesIssue}`),{objects:w,meshLibrary:x,hardwareLibrary:g,materialNames:[...v],stats:h,issues:d,title:rt(Et(r,"Article"),"Name","\u041C\u043E\u0434\u0435\u043B\u044C \u0411\u0410\u0417\u0418\u0421"),version:rt(c,"AppVersion",""),thumbnail:rt(r,"Thumbnail"),bytes:e.length,...f}}async function Xd(n,t){let e=[],i=0;function r(a){if(i+=a.byteLength,i>t)throw new Error("\u0420\u0430\u0441\u043F\u0430\u043A\u043E\u0432\u0430\u043D\u043D\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0435\u0442 128 \u041C\u0411.");e.push(a)}try{if(typeof DecompressionStream=="function"){let l=new Blob([n]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();try{for(;;){let{value:c,done:u}=await l.read();if(u)break;r(c)}}catch(c){throw await l.cancel().catch(()=>{}),c}finally{l.releaseLock()}}else{let{Inflate:a}=await Promise.resolve().then(()=>(Wd(),Gd)),l=new a({windowBits:15,chunkSize:65536});if(l.onData=r,l.push(n,!0),l.err||!l.ended||l.strm.avail_in!==0)throw new Error("Invalid zlib stream")}}catch(a){throw i>t?a:new Error("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0440\u0430\u0441\u043F\u0430\u043A\u043E\u0432\u0430\u0442\u044C \u043C\u043E\u0434\u0435\u043B\u044C: \u0444\u0430\u0439\u043B \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0451\u043D \u0438\u043B\u0438 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442 \u043D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442 B3D.")}let s=new Uint8Array(i),o=0;for(let a of e)s.set(a,o),o+=a.byteLength;return s}var r1=Object.freeze({fileBytes:Gc,decodedBytes:Xr}),_s=n=>{throw new Error(n)};function Np(n){let t=n instanceof Uint8Array?n:n instanceof ArrayBuffer?new Uint8Array(n):null;return t||_s("\u041E\u0436\u0438\u0434\u0430\u043B\u0438\u0441\u044C \u0431\u0430\u0439\u0442\u044B \u043C\u043E\u0434\u0435\u043B\u0438 B3D \u0438\u043B\u0438 PRO100."),t}function s1(n){let t=Np(n);return t.length<4?null:t[0]===66&&t[1]===90&&t[2]===56&&t[3]===53?"b3d":t[0]===42&&t[1]===68&&t[2]===63&&t[3]===3?"pro100":null}function o1(n){return n===void 0?"":((typeof n!="string"||n.length>16384||n.includes("\0"))&&_s("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0438\u043C\u044F \u0444\u0430\u0439\u043B\u0430 \u043C\u043E\u0434\u0435\u043B\u0438."),n.split(/[\\/]/).at(-1))}async function Lp(n,t=Xd,{filename:e,onProgress:i=()=>{}}={}){let r=Np(n),s=o1(e);r.length>r1.fileBytes&&_s("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043C\u043E\u0434\u0435\u043B\u044C \u0440\u0430\u0437\u043C\u0435\u0440\u043E\u043C \u0434\u043E 64 \u041C\u0411."),(typeof i!="function"||typeof t!="function")&&_s("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u0447\u0442\u0435\u043D\u0438\u044F \u043C\u043E\u0434\u0435\u043B\u0438.");let o=s1(r);if(o==="b3d")return{...await bf(r,t),sourceFormat:"b3d",sourceFilename:s};if(o==="pro100"){let[{parsePro100:a},{pro100ToViewerModel:l}]=await Promise.all([Promise.resolve().then(()=>(Ep(),Sp)),Promise.resolve().then(()=>(Pp(),Ip))]),c=await a(r,{name:s||"\u041F\u0440\u043E\u0435\u043A\u0442 PRO100",onProgress:i,forViewer:!0});return i({percent:90,message:"\u041F\u043E\u0434\u0433\u043E\u0442\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u043C \u043F\u0440\u043E\u0435\u043A\u0442 PRO100 \u0434\u043B\u044F \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430\u2026"}),l(c,{filename:s,bytes:r.length,onProgress:i})}_s("\u042D\u0442\u043E \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C B3D \u0438\u043B\u0438 \u043F\u0440\u043E\u0435\u043A\u0442 PRO100 (.sto, .~sto).")}Nn();var Xo=[["hardware","\u0424\u0443\u0440\u043D\u0438\u0442\u0443\u0440\u0430"],["fasteners","\u041A\u0440\u0435\u043F\u0451\u0436"],["panels","\u041F\u0430\u043D\u0435\u043B\u0438"],["profiles","\u041F\u0440\u043E\u0444\u0438\u043B\u0438"],["objects","3D-\u043E\u0431\u044A\u0435\u043A\u0442\u044B"],["review","\u0423\u0442\u043E\u0447\u043D\u0438\u0442\u044C"]],a1={name:200,code:100,material:200,note:500},SA=new Set(["id","revision","category","quantity","unit",...Object.keys(a1)]);var CA=Object.fromEntries(Xo),Xi=n=>String(n||"").replace(/\s+/g," ").trim();function Dp(n){let[t,...e]=String(n||"").split("\r");return{name:Xi(t),code:e.map(Xi).filter(Boolean).join(" \xB7 ")}}function Up(n){let t=n.toLocaleLowerCase("ru");return/ножк|опор[аы]|подпятник/.test(t)?["hardware","\u041D\u043E\u0436\u043A\u0438 \u0438 \u043E\u043F\u043E\u0440\u044B"]:/ручк/.test(t)?["hardware","\u0420\u0443\u0447\u043A\u0438"]:/направляющ|метабокс|тандембокс|tandembox/.test(t)?["hardware","\u041D\u0430\u043F\u0440\u0430\u0432\u043B\u044F\u044E\u0449\u0438\u0435 \u0438 \u0441\u0438\u0441\u0442\u0435\u043C\u044B \u044F\u0449\u0438\u043A\u043E\u0432"]:/петл|hinge/.test(t)?["hardware","\u041F\u0435\u0442\u043B\u0438"]:/полкодержател/.test(t)?["hardware","\u041F\u043E\u043B\u043A\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u0435\u043B\u0438"]:/площадк|монтажн.*планк|ответн.*планк/.test(t)?["hardware","\u041C\u043E\u043D\u0442\u0430\u0436\u043D\u044B\u0435 \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0438 \u0438 \u043F\u043B\u0430\u043D\u043A\u0438"]:/навес|подвес/.test(t)?["hardware","\u041D\u0430\u0432\u0435\u0441\u044B"]:/толкател|доводчик|подъемник|подъёмник|газлифт/.test(t)?["hardware","\u041C\u0435\u0445\u0430\u043D\u0438\u0437\u043C\u044B"]:/винт|конфирмат|саморез|шуруп|шкант|стяжк|экс?центрик|шток|болт|гайк|шайб|дюбел|rastex|minifix/.test(t)?["fasteners","\u041A\u0440\u0435\u043F\u0451\u0436"]:["hardware","\u0414\u0440\u0443\u0433\u0430\u044F \u0444\u0443\u0440\u043D\u0438\u0442\u0443\u0440\u0430"]}function c1(n,t){return t&&!/^[-–—]\s*отв\.?$/iu.test(t)?!1:/^(?:[dдø⌀]\s*)?\d+(?:[.,]\d+)?(?:\s*[xх×*]\s*\d+(?:[.,]\d+)?)?$/i.test(n)||/^(?:отверсти|сверлени|присадк|зенковк)/i.test(n)}function l1(n){try{if(n.readIssue)return null;let t=de(n.contour);return n.thickness>0&&Number.isFinite(n.thickness)?[t.width,t.height,n.thickness].map(e=>Math.round(e*1e3)/1e3):null}catch{return null}}function Bp(n){let t=new Map,e=Object.fromEntries(Xo.map(([c])=>[c,0])),i=0,r=0;function s(c,u,h,d={}){let g=n.hardwareLibrary?.[c.hardwareRef],x=Dp(c.name||g?.name),v=!x.name||/^(?:Объект|3D-объект)$/i.test(x.name),y=v?`${u==="panels"?"\u041F\u0430\u043D\u0435\u043B\u044C":u==="objects"?"3D-\u043E\u0431\u044A\u0435\u043A\u0442":"\u0411\u0435\u0437 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F"} \u2116${c.id??"\u2014"}`:x.name,w={category:u,group:h,name:y,code:x.code,material:"",dimensions:null,quantity:1,unit:"\u0448\u0442.",note:"",...d};v&&(w.note=[w.note,"\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0438\u0437\u0434\u0435\u043B\u0438\u044F \u043D\u0435 \u0437\u0430\u0434\u0430\u043D\u043E \u0432 \u0444\u0430\u0439\u043B\u0435."].filter(Boolean).join(" "));let M=JSON.stringify([u,h,y.toLocaleLowerCase("ru"),w.code,w.material,w.dimensions,w.note]);t.has(M)?t.get(M).quantity++:t.set(M,w),e[u]++}function o(c){if(!(c.helper||[1001,6e3,8001,9e3].includes(c.type))){if(c.type===4001){let[u,h]=Up(c.name||"");s(c,u,h,{note:"\u0421\u043E\u0441\u0442\u0430\u0432\u043D\u043E\u0435 \u0438\u0437\u0434\u0435\u043B\u0438\u0435: \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0435 \u0447\u0430\u0441\u0442\u0438 \u0443\u0447\u0442\u0435\u043D\u044B \u0432\u043C\u0435\u0441\u0442\u0435."});return}if(c.type===10001||c.type===1e4){s(c,"objects","3D-\u043E\u0431\u044A\u0435\u043A\u0442\u044B",{note:"\u041E\u0431\u044A\u0435\u043A\u0442 \u0441\u0446\u0435\u043D\u044B; \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0434\u043B\u044F \u0437\u0430\u043A\u0443\u043F\u043A\u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043F\u043E \u043C\u043E\u0434\u0435\u043B\u0438."});return}if(c.booleanOperation){s(c,"profiles","\u0421\u043E\u0441\u0442\u0430\u0432\u043D\u044B\u0435 \u0442\u0435\u043B\u0430");return}if([4002,2004,999].includes(c.type)){let u=l1(c);u||r++,s(c,c.type===4002?"panels":"profiles",c.type===4002?"\u041F\u0430\u043D\u0435\u043B\u0438":"\u041F\u0440\u043E\u0444\u0438\u043B\u0438",{material:Xi(c.material),dimensions:u,note:u?"":"\u0420\u0430\u0437\u043C\u0435\u0440\u044B \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C."})}else if(c.type===2001)s(c,"profiles","\u041F\u0440\u043E\u0444\u0438\u043B\u0438 \u043F\u043E \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u0438",{material:Xi(c.material)});else if(c.type===2002)s(c,"profiles","\u0422\u0435\u043B\u0430 \u0432\u0440\u0430\u0449\u0435\u043D\u0438\u044F",{material:Xi(c.material)});else if(c.type===3001){let u=n.hardwareLibrary?.[c.hardwareRef],h=Dp(c.name||u?.name),[d,g]=Up(h.name);if(u?.drillingOnly||Ln(u?.paramType)){if(c1(h.name,h.code)){i++;return}g==="\u0414\u0440\u0443\u0433\u0430\u044F \u0444\u0443\u0440\u043D\u0438\u0442\u0443\u0440\u0430"?s(c,"review","\u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043E",{note:"\u0412 \u0444\u0430\u0439\u043B\u0435 \u0437\u0430\u0434\u0430\u043D\u0430 \u043F\u0440\u0438\u0441\u0430\u0434\u043A\u0430; \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435, \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0441\u044F \u043B\u0438 \u0437\u0430\u043F\u0438\u0441\u044C \u043A \u043F\u043E\u043A\u0443\u043F\u043D\u043E\u043C\u0443 \u0438\u0437\u0434\u0435\u043B\u0438\u044E."}):s(c,d,g)}else s(c,d,g);return}else[1002,1005,4004,7004].includes(c.type)||s(c,"review","\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0439 \u043E\u0431\u044A\u0435\u043A\u0442",{note:"\u0422\u0438\u043F \u043E\u0431\u044A\u0435\u043A\u0442\u0430 \u043F\u043E\u043A\u0430 \u043D\u0435 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D; \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0435\u0433\u043E \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435."});(c.children||[]).forEach(o)}}(n.objects||[]).forEach(o);let a=new Map(Xo.map(([c],u)=>[c,u])),l=[...t.values()].sort((c,u)=>a.get(c.category)-a.get(u.category)||c.group.localeCompare(u.group,"ru")||c.name.localeCompare(u.name,"ru",{numeric:!0})||c.code.localeCompare(u.code,"ru",{numeric:!0}));return{items:u1(l),totals:e,excludedDrilling:i,unreadable:r}}function u1(n){let t=new Map;for(let e of n){let i=e.category==="panels",r=i?"\u041F\u0430\u043D\u0435\u043B\u0438":e.name,s=i?"":e.code||"",o=e.unit||"\u0448\u0442.",a=JSON.stringify([e.category,Xi(r).toLocaleLowerCase("ru"),s.toLocaleLowerCase("ru"),o]),l=t.get(a);l||(l={...e,name:r,code:s,unit:o,dimensions:null,quantity:0,manualQuantity:0,materials:new Set,notes:new Set},t.set(a,l)),l.quantity+=e.quantity,l.manualQuantity+=e.manualQuantity||(e.manual?e.quantity:0),!i&&e.material&&l.materials.add(e.material),!i&&e.note&&l.notes.add(e.note)}return[...t.values()].map(({materials:e,notes:i,...r})=>({...r,quantity:Math.round(r.quantity*1e3)/1e3,material:[...e].join(" \xB7 "),note:[...i].join(" ")}))}var pm=1;var mm=3,gr=0,Xa=1,Ve=2;var gm=1;var xm=100;var _m=204,ym=205;var lu=0,uu=1,hu=2,ya=3,fu=4,du=5,pu=6,mu=7,Lu=0,vm=1,bm=2;var Du=1,Uu=2,Bu=3,Fu=4,Ou=5,ku=6,zu=7;var Vu=300,Mm=301,Hu=302;var wm=306,gu=1e3,Ss=1001,xu=1002;var Sm=1006;var Em=1008;var Am=1009;var Tm=1015;var Rm=1023;var Is=2300,va=2301,ga=2302,_u=2303,yu=2400,vu=2401,bu=2402;var Cm=0;var Gu="",ze="srgb",Mu="srgb-linear",wu="linear",xa="srgb";var _a=7680;var Im=519;var Pm=35044;var Es=2e3,Su=2001;function h1(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function f1(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function Eu(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}var Fp={},ba=null;function Nm(n){let t=n[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=n[1];e&&e.isStackTrace?n[0]+=" "+e.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function Ht(...n){n=Nm(n);let t="THREE."+n.shift();if(ba)ba("warn",t,...n);else{let e=n[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...n)}}function kt(...n){n=Nm(n);let t="THREE."+n.shift();if(ba)ba("error",t,...n);else{let e=n[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...n)}}function or(...n){let t=n.join(" ");t in Fp||(Fp[t]=!0,Ht(...n))}var d1={[lu]:uu,[hu]:pu,[fu]:mu,[ya]:du,[uu]:lu,[pu]:hu,[mu]:fu,[du]:ya},Gn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let r=i[t];if(r!==void 0){let s=r.indexOf(e);s!==-1&&r.splice(s,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let r=i.slice(0);for(let s=0,o=r.length;s<o;s++)r[s].call(this,t);t.target=null}}},ie=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Op=1234567,Wu=Math.PI/180,Xu=180/Math.PI;function vi(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(ie[n&255]+ie[n>>8&255]+ie[n>>16&255]+ie[n>>24&255]+"-"+ie[t&255]+ie[t>>8&255]+"-"+ie[t>>16&15|64]+ie[t>>24&255]+"-"+ie[e&63|128]+ie[e>>8&255]+"-"+ie[e>>16&255]+ie[e>>24&255]+ie[i&255]+ie[i>>8&255]+ie[i>>16&255]+ie[i>>24&255]).toLowerCase()}function ht(n,t,e){return Math.max(t,Math.min(e,n))}function $u(n,t){return(n%t+t)%t}function p1(n,t,e,i,r){return i+(n-t)*(r-i)/(e-t)}function m1(n,t,e){return n!==t?(e-n)/(t-n):0}function Ts(n,t,e){return(1-e)*n+e*t}function g1(n,t,e,i){return Ts(n,t,1-Math.exp(-e*i))}function x1(n,t=1){return t-Math.abs($u(n,t*2)-t)}function _1(n,t,e){return n<=t?0:n>=e?1:(n=(n-t)/(e-t),n*n*(3-2*n))}function y1(n,t,e){return n<=t?0:n>=e?1:(n=(n-t)/(e-t),n*n*n*(n*(n*6-15)+10))}function v1(n,t){return n+Math.floor(Math.random()*(t-n+1))}function b1(n,t){return n+Math.random()*(t-n)}function M1(n){return n*(.5-Math.random())}function w1(n){n!==void 0&&(Op=n);let t=Op+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function S1(n){return n*Wu}function E1(n){return n*Xu}function A1(n){return n>0&&Number.isInteger(n)&&2**Math.round(Math.log2(n))===n}function T1(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))}function R1(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function C1(n,t,e,i,r){let s=Math.cos,o=Math.sin,a=s(e/2),l=o(e/2),c=s((t+i)/2),u=o((t+i)/2),h=s((t-i)/2),d=o((t-i)/2),g=s((i-t)/2),x=o((i-t)/2);switch(r){case"XYX":n.set(a*u,l*h,l*d,a*c);break;case"YZY":n.set(l*d,a*u,l*h,a*c);break;case"ZXZ":n.set(l*h,l*d,a*u,a*c);break;case"XZX":n.set(a*u,l*x,l*g,a*c);break;case"YXY":n.set(l*g,a*u,l*x,a*c);break;case"ZYZ":n.set(l*x,l*g,a*u,a*c);break;default:Ht("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+r)}}function sr(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:case Uint8ClampedArray:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("THREE.MathUtils: Invalid component type.")}}function le(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:case Uint8ClampedArray:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("THREE.MathUtils: Invalid component type.")}}var qu={DEG2RAD:Wu,RAD2DEG:Xu,generateUUID:vi,clamp:ht,euclideanModulo:$u,mapLinear:p1,inverseLerp:m1,lerp:Ts,damp:g1,pingpong:x1,smoothstep:_1,smootherstep:y1,randInt:v1,randFloat:b1,randFloatSpread:M1,seededRandom:w1,degToRad:S1,radToDeg:E1,isPowerOfTwo:A1,ceilPowerOfTwo:T1,floorPowerOfTwo:R1,setQuaternionFromProperEuler:C1,normalize:le,denormalize:sr},ju=class ju{constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6],this.y=r[1]*e+r[4]*i+r[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=ht(this.x,t.x,e.x),this.y=ht(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=ht(this.x,t,e),this.y=ht(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ht(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(ht(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),r=Math.sin(e),s=this.x-t.x,o=this.y-t.y;return this.x=s*i-o*r+t.x,this.y=s*r+o*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};ju.prototype.isVector2=!0;var et=ju,Jt=class{constructor(t=0,e=0,i=0,r=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=r}static slerpFlat(t,e,i,r,s,o,a){let l=i[r+0],c=i[r+1],u=i[r+2],h=i[r+3],d=s[o+0],g=s[o+1],x=s[o+2],v=s[o+3];if(h!==v||l!==d||c!==g||u!==x){let y=l*d+c*g+u*x+h*v;y<0&&(d=-d,g=-g,x=-x,v=-v,y=-y);let w=1-a;if(y<.9995){let M=Math.acos(y),m=Math.sin(M);w=Math.sin(w*M)/m,a=Math.sin(a*M)/m,l=l*w+d*a,c=c*w+g*a,u=u*w+x*a,h=h*w+v*a}else{l=l*w+d*a,c=c*w+g*a,u=u*w+x*a,h=h*w+v*a;let M=1/Math.sqrt(l*l+c*c+u*u+h*h);l*=M,c*=M,u*=M,h*=M}}t[e]=l,t[e+1]=c,t[e+2]=u,t[e+3]=h}static multiplyQuaternionsFlat(t,e,i,r,s,o){let a=i[r],l=i[r+1],c=i[r+2],u=i[r+3],h=s[o],d=s[o+1],g=s[o+2],x=s[o+3];return t[e]=a*x+u*h+l*g-c*d,t[e+1]=l*x+u*d+c*h-a*g,t[e+2]=c*x+u*g+a*d-l*h,t[e+3]=u*x-a*h-l*d-c*g,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,r){return this._x=t,this._y=e,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,r=t._y,s=t._z,o=t._order,a=Math.cos,l=Math.sin,c=a(i/2),u=a(r/2),h=a(s/2),d=l(i/2),g=l(r/2),x=l(s/2);switch(o){case"XYZ":this._x=d*u*h+c*g*x,this._y=c*g*h-d*u*x,this._z=c*u*x+d*g*h,this._w=c*u*h-d*g*x;break;case"YXZ":this._x=d*u*h+c*g*x,this._y=c*g*h-d*u*x,this._z=c*u*x-d*g*h,this._w=c*u*h+d*g*x;break;case"ZXY":this._x=d*u*h-c*g*x,this._y=c*g*h+d*u*x,this._z=c*u*x+d*g*h,this._w=c*u*h-d*g*x;break;case"ZYX":this._x=d*u*h-c*g*x,this._y=c*g*h+d*u*x,this._z=c*u*x-d*g*h,this._w=c*u*h+d*g*x;break;case"YZX":this._x=d*u*h+c*g*x,this._y=c*g*h+d*u*x,this._z=c*u*x-d*g*h,this._w=c*u*h-d*g*x;break;case"XZY":this._x=d*u*h-c*g*x,this._y=c*g*h-d*u*x,this._z=c*u*x+d*g*h,this._w=c*u*h+d*g*x;break;default:Ht("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,r=Math.sin(i);return this._x=t.x*r,this._y=t.y*r,this._z=t.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],r=e[4],s=e[8],o=e[1],a=e[5],l=e[9],c=e[2],u=e[6],h=e[10],d=i+a+h;if(d>0){let g=.5/Math.sqrt(d+1);this._w=.25/g,this._x=(u-l)*g,this._y=(s-c)*g,this._z=(o-r)*g}else if(i>a&&i>h){let g=2*Math.sqrt(1+i-a-h);this._w=(u-l)/g,this._x=.25*g,this._y=(r+o)/g,this._z=(s+c)/g}else if(a>h){let g=2*Math.sqrt(1+a-i-h);this._w=(s-c)/g,this._x=(r+o)/g,this._y=.25*g,this._z=(l+u)/g}else{let g=2*Math.sqrt(1+h-i-a);this._w=(o-r)/g,this._x=(s+c)/g,this._y=(l+u)/g,this._z=.25*g}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ht(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let r=Math.min(1,e/i);return this.slerp(t,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,r=t._y,s=t._z,o=t._w,a=e._x,l=e._y,c=e._z,u=e._w;return this._x=i*u+o*a+r*c-s*l,this._y=r*u+o*l+s*a-i*c,this._z=s*u+o*c+i*l-r*a,this._w=o*u-i*a-r*l-s*c,this._onChangeCallback(),this}slerp(t,e){let i=t._x,r=t._y,s=t._z,o=t._w,a=this.dot(t);a<0&&(i=-i,r=-r,s=-s,o=-o,a=-a);let l=1-e;if(a<.9995){let c=Math.acos(a),u=Math.sin(c);l=Math.sin(l*c)/u,e=Math.sin(e*c)/u,this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+s*e,this._w=this._w*l+o*e,this._onChangeCallback()}else this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+s*e,this._w=this._w*l+o*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(r*Math.sin(t),r*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Ku=class Ku{constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(kp.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(kp.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,r=this.z,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6]*r,this.y=s[1]*e+s[4]*i+s[7]*r,this.z=s[2]*e+s[5]*i+s[8]*r,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,s=t.elements,o=1/(s[3]*e+s[7]*i+s[11]*r+s[15]);return this.x=(s[0]*e+s[4]*i+s[8]*r+s[12])*o,this.y=(s[1]*e+s[5]*i+s[9]*r+s[13])*o,this.z=(s[2]*e+s[6]*i+s[10]*r+s[14])*o,this}applyQuaternion(t){let e=this.x,i=this.y,r=this.z,s=t.x,o=t.y,a=t.z,l=t.w,c=2*(o*r-a*i),u=2*(a*e-s*r),h=2*(s*i-o*e);return this.x=e+l*c+o*h-a*u,this.y=i+l*u+a*c-s*h,this.z=r+l*h+s*u-o*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,r=this.z,s=t.elements;return this.x=s[0]*e+s[4]*i+s[8]*r,this.y=s[1]*e+s[5]*i+s[9]*r,this.z=s[2]*e+s[6]*i+s[10]*r,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=ht(this.x,t.x,e.x),this.y=ht(this.y,t.y,e.y),this.z=ht(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=ht(this.x,t,e),this.y=ht(this.y,t,e),this.z=ht(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ht(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,r=t.y,s=t.z,o=e.x,a=e.y,l=e.z;return this.x=r*l-s*a,this.y=s*o-i*l,this.z=i*a-r*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Fl.copy(this).projectOnVector(t),this.sub(Fl)}reflect(t){return this.sub(Fl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(ht(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,r=this.z-t.z;return e*e+i*i+r*r}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let r=Math.sin(e)*t;return this.x=r*Math.sin(i),this.y=Math.cos(e)*t,this.z=r*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),r=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=r,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};Ku.prototype.isVector3=!0;var I=Ku,Fl=new I,kp=new Jt,Qu=class Qu{constructor(t,e,i,r,s,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,r,s,o,a,l,c)}set(t,e,i,r,s,o,a,l,c){let u=this.elements;return u[0]=t,u[1]=r,u[2]=a,u[3]=e,u[4]=s,u[5]=l,u[6]=i,u[7]=o,u[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,s=this.elements,o=i[0],a=i[3],l=i[6],c=i[1],u=i[4],h=i[7],d=i[2],g=i[5],x=i[8],v=r[0],y=r[3],w=r[6],M=r[1],m=r[4],f=r[7],_=r[2],p=r[5],R=r[8];return s[0]=o*v+a*M+l*_,s[3]=o*y+a*m+l*p,s[6]=o*w+a*f+l*R,s[1]=c*v+u*M+h*_,s[4]=c*y+u*m+h*p,s[7]=c*w+u*f+h*R,s[2]=d*v+g*M+x*_,s[5]=d*y+g*m+x*p,s[8]=d*w+g*f+x*R,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],r=t[2],s=t[3],o=t[4],a=t[5],l=t[6],c=t[7],u=t[8];return e*o*u-e*a*c-i*s*u+i*a*l+r*s*c-r*o*l}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],s=t[3],o=t[4],a=t[5],l=t[6],c=t[7],u=t[8],h=u*o-a*c,d=a*l-u*s,g=c*s-o*l,x=e*h+i*d+r*g;if(x===0)return this.set(0,0,0,0,0,0,0,0,0);let v=1/x;return t[0]=h*v,t[1]=(r*c-u*i)*v,t[2]=(a*i-r*o)*v,t[3]=d*v,t[4]=(u*e-r*l)*v,t[5]=(r*s-a*e)*v,t[6]=g*v,t[7]=(i*l-c*e)*v,t[8]=(o*e-i*s)*v,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,r,s,o,a){let l=Math.cos(s),c=Math.sin(s);return this.set(i*l,i*c,-i*(l*o+c*a)+o+t,-r*c,r*l,-r*(-c*o+l*a)+a+e,0,0,1),this}scale(t,e){return or("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Ol.makeScale(t,e)),this}rotate(t){return or("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Ol.makeRotation(-t)),this}translate(t,e){return or("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Ol.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<9;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}};Qu.prototype.isMatrix3=!0;var dt=Qu,Ol=new dt,zp=new dt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Vp=new dt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function I1(){let n={enabled:!0,workingColorSpace:Mu,spaces:{},convert:function(r,s,o){return this.enabled===!1||s===o||!s||!o||(this.spaces[s].transfer===xa&&(r.r=Mn(r.r),r.g=Mn(r.g),r.b=Mn(r.b)),this.spaces[s].primaries!==this.spaces[o].primaries&&(r.applyMatrix3(this.spaces[s].toXYZ),r.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===xa&&(r.r=ar(r.r),r.g=ar(r.g),r.b=ar(r.b))),r},workingToColorSpace:function(r,s){return this.convert(r,this.workingColorSpace,s)},colorSpaceToWorking:function(r,s){return this.convert(r,s,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===Gu?wu:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,s=this.workingColorSpace){return r.fromArray(this.spaces[s].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,s,o){return r.copy(this.spaces[s].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(r,s){return or("ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),n.workingToColorSpace(r,s)},toWorkingColorSpace:function(r,s){return or("ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),n.colorSpaceToWorking(r,s)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[Mu]:{primaries:t,whitePoint:i,transfer:wu,toXYZ:zp,fromXYZ:Vp,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:ze},outputColorSpaceConfig:{drawingBufferColorSpace:ze}},[ze]:{primaries:t,whitePoint:i,transfer:xa,toXYZ:zp,fromXYZ:Vp,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:ze}}}),n}var ke=I1();function Mn(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function ar(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var $i,Ma=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{$i===void 0&&($i=Eu("canvas")),$i.width=t.width,$i.height=t.height;let r=$i.getContext("2d");t instanceof ImageData?r.putImageData(t,0,0):r.drawImage(t,0,0,t.width,t.height),i=$i}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Eu("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let r=i.getImageData(0,0,t.width,t.height),s=r.data;for(let o=0;o<s.length;o++)s[o]=Mn(s[o]/255)*255;return i.putImageData(r,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(Mn(e[i]/255)*255):e[i]=Mn(e[i]);return{data:e,width:t.width,height:t.height}}else return Ht("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},P1=0,wa=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:P1++}),this.uuid=vi(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let s;if(Array.isArray(r)){s=[];for(let o=0,a=r.length;o<a;o++)r[o].isDataTexture?s.push(kl(r[o].image)):s.push(kl(r[o]))}else s=kl(r);i.url=s}return e||(t.images[this.uuid]=i),i}};function kl(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?Ma.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(Ht("Texture: Unable to serialize Texture."),{})}var N1=0,zl=new I,cr=class n extends Gn{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=Ss,r=Ss,s=Sm,o=Em,a=Rm,l=Am,c=n.DEFAULT_ANISOTROPY,u=Gu){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:N1++}),this.uuid=vi(),this.name="",this.source=new wa(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=s,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new et(0,0),this.repeat=new et(1,1),this.center=new et(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new dt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.normalized=!1}get width(){return this.source.getSize(zl).x}get height(){return this.source.getSize(zl).y}get depth(){return this.source.getSize(zl).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){Ht(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){Ht(`Texture.setValues(): property '${e}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Vu)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case gu:t.x=t.x-Math.floor(t.x);break;case Ss:t.x=t.x<0?0:1;break;case xu:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case gu:t.y=t.y-Math.floor(t.y);break;case Ss:t.y=t.y<0?0:1;break;case xu:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};cr.DEFAULT_IMAGE=null;cr.DEFAULT_MAPPING=Vu;cr.DEFAULT_ANISOTROPY=1;var th=class th{constructor(t=0,e=0,i=0,r=1){this.x=t,this.y=e,this.z=i,this.w=r}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,r){return this.x=t,this.y=e,this.z=i,this.w=r,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,s=this.w,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*r+o[12]*s,this.y=o[1]*e+o[5]*i+o[9]*r+o[13]*s,this.z=o[2]*e+o[6]*i+o[10]*r+o[14]*s,this.w=o[3]*e+o[7]*i+o[11]*r+o[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,r,s,l=t.elements,c=l[0],u=l[4],h=l[8],d=l[1],g=l[5],x=l[9],v=l[2],y=l[6],w=l[10];if(Math.abs(u-d)<.01&&Math.abs(h-v)<.01&&Math.abs(x-y)<.01){if(Math.abs(u+d)<.1&&Math.abs(h+v)<.1&&Math.abs(x+y)<.1&&Math.abs(c+g+w-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let m=(c+1)/2,f=(g+1)/2,_=(w+1)/2,p=(u+d)/4,R=(h+v)/4,E=(x+y)/4;return m>f&&m>_?m<.01?(i=0,r=.707106781,s=.707106781):(i=Math.sqrt(m),r=p/i,s=R/i):f>_?f<.01?(i=.707106781,r=0,s=.707106781):(r=Math.sqrt(f),i=p/r,s=E/r):_<.01?(i=.707106781,r=.707106781,s=0):(s=Math.sqrt(_),i=R/s,r=E/s),this.set(i,r,s,e),this}let M=Math.sqrt((y-x)*(y-x)+(h-v)*(h-v)+(d-u)*(d-u));return Math.abs(M)<.001&&(M=1),this.x=(y-x)/M,this.y=(h-v)/M,this.z=(d-u)/M,this.w=Math.acos((c+g+w-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=ht(this.x,t.x,e.x),this.y=ht(this.y,t.y,e.y),this.z=ht(this.z,t.z,e.z),this.w=ht(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=ht(this.x,t,e),this.y=ht(this.y,t,e),this.z=ht(this.z,t,e),this.w=ht(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ht(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};th.prototype.isVector4=!0;var Se=th;var Wa=class Wa{constructor(t,e,i,r,s,o,a,l,c,u,h,d,g,x,v,y){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,r,s,o,a,l,c,u,h,d,g,x,v,y)}set(t,e,i,r,s,o,a,l,c,u,h,d,g,x,v,y){let w=this.elements;return w[0]=t,w[4]=e,w[8]=i,w[12]=r,w[1]=s,w[5]=o,w[9]=a,w[13]=l,w[2]=c,w[6]=u,w[10]=h,w[14]=d,w[3]=g,w[7]=x,w[11]=v,w[15]=y,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Wa().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,i=t.elements,r=1/qi.setFromMatrixColumn(t,0).length(),s=1/qi.setFromMatrixColumn(t,1).length(),o=1/qi.setFromMatrixColumn(t,2).length();return e[0]=i[0]*r,e[1]=i[1]*r,e[2]=i[2]*r,e[3]=0,e[4]=i[4]*s,e[5]=i[5]*s,e[6]=i[6]*s,e[7]=0,e[8]=i[8]*o,e[9]=i[9]*o,e[10]=i[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,r=t.y,s=t.z,o=Math.cos(i),a=Math.sin(i),l=Math.cos(r),c=Math.sin(r),u=Math.cos(s),h=Math.sin(s);if(t.order==="XYZ"){let d=o*u,g=o*h,x=a*u,v=a*h;e[0]=l*u,e[4]=-l*h,e[8]=c,e[1]=g+x*c,e[5]=d-v*c,e[9]=-a*l,e[2]=v-d*c,e[6]=x+g*c,e[10]=o*l}else if(t.order==="YXZ"){let d=l*u,g=l*h,x=c*u,v=c*h;e[0]=d+v*a,e[4]=x*a-g,e[8]=o*c,e[1]=o*h,e[5]=o*u,e[9]=-a,e[2]=g*a-x,e[6]=v+d*a,e[10]=o*l}else if(t.order==="ZXY"){let d=l*u,g=l*h,x=c*u,v=c*h;e[0]=d-v*a,e[4]=-o*h,e[8]=x+g*a,e[1]=g+x*a,e[5]=o*u,e[9]=v-d*a,e[2]=-o*c,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){let d=o*u,g=o*h,x=a*u,v=a*h;e[0]=l*u,e[4]=x*c-g,e[8]=d*c+v,e[1]=l*h,e[5]=v*c+d,e[9]=g*c-x,e[2]=-c,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){let d=o*l,g=o*c,x=a*l,v=a*c;e[0]=l*u,e[4]=v-d*h,e[8]=x*h+g,e[1]=h,e[5]=o*u,e[9]=-a*u,e[2]=-c*u,e[6]=g*h+x,e[10]=d-v*h}else if(t.order==="XZY"){let d=o*l,g=o*c,x=a*l,v=a*c;e[0]=l*u,e[4]=-h,e[8]=c*u,e[1]=d*h+v,e[5]=o*u,e[9]=g*h-x,e[2]=x*h-g,e[6]=a*u,e[10]=v*h+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(L1,t,D1)}lookAt(t,e,i){let r=this.elements;return Me.subVectors(t,e),Me.lengthSq()===0&&(Me.z=1),Me.normalize(),kn.crossVectors(i,Me),kn.lengthSq()===0&&(Math.abs(i.z)===1?Me.x+=1e-4:Me.z+=1e-4,Me.normalize(),kn.crossVectors(i,Me)),kn.normalize(),$o.crossVectors(Me,kn),r[0]=kn.x,r[4]=$o.x,r[8]=Me.x,r[1]=kn.y,r[5]=$o.y,r[9]=Me.y,r[2]=kn.z,r[6]=$o.z,r[10]=Me.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,s=this.elements,o=i[0],a=i[4],l=i[8],c=i[12],u=i[1],h=i[5],d=i[9],g=i[13],x=i[2],v=i[6],y=i[10],w=i[14],M=i[3],m=i[7],f=i[11],_=i[15],p=r[0],R=r[4],E=r[8],b=r[12],S=r[1],A=r[5],T=r[9],C=r[13],P=r[2],N=r[6],D=r[10],U=r[14],B=r[3],F=r[7],$=r[11],W=r[15];return s[0]=o*p+a*S+l*P+c*B,s[4]=o*R+a*A+l*N+c*F,s[8]=o*E+a*T+l*D+c*$,s[12]=o*b+a*C+l*U+c*W,s[1]=u*p+h*S+d*P+g*B,s[5]=u*R+h*A+d*N+g*F,s[9]=u*E+h*T+d*D+g*$,s[13]=u*b+h*C+d*U+g*W,s[2]=x*p+v*S+y*P+w*B,s[6]=x*R+v*A+y*N+w*F,s[10]=x*E+v*T+y*D+w*$,s[14]=x*b+v*C+y*U+w*W,s[3]=M*p+m*S+f*P+_*B,s[7]=M*R+m*A+f*N+_*F,s[11]=M*E+m*T+f*D+_*$,s[15]=M*b+m*C+f*U+_*W,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],r=t[8],s=t[12],o=t[1],a=t[5],l=t[9],c=t[13],u=t[2],h=t[6],d=t[10],g=t[14],x=t[3],v=t[7],y=t[11],w=t[15],M=l*g-c*d,m=a*g-c*h,f=a*d-l*h,_=o*g-c*u,p=o*d-l*u,R=o*h-a*u;return e*(v*M-y*m+w*f)-i*(x*M-y*_+w*p)+r*(x*m-v*_+w*R)-s*(x*f-v*p+y*R)}determinantAffine(){let t=this.elements,e=t[0],i=t[4],r=t[8],s=t[1],o=t[5],a=t[9],l=t[2],c=t[6],u=t[10];return e*(o*u-a*c)-i*(s*u-a*l)+r*(s*c-o*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let r=this.elements;return t.isVector3?(r[12]=t.x,r[13]=t.y,r[14]=t.z):(r[12]=t,r[13]=e,r[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],s=t[3],o=t[4],a=t[5],l=t[6],c=t[7],u=t[8],h=t[9],d=t[10],g=t[11],x=t[12],v=t[13],y=t[14],w=t[15],M=e*a-i*o,m=e*l-r*o,f=e*c-s*o,_=i*l-r*a,p=i*c-s*a,R=r*c-s*l,E=u*v-h*x,b=u*y-d*x,S=u*w-g*x,A=h*y-d*v,T=h*w-g*v,C=d*w-g*y,P=M*C-m*T+f*A+_*S-p*b+R*E;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let N=1/P;return t[0]=(a*C-l*T+c*A)*N,t[1]=(r*T-i*C-s*A)*N,t[2]=(v*R-y*p+w*_)*N,t[3]=(d*p-h*R-g*_)*N,t[4]=(l*S-o*C-c*b)*N,t[5]=(e*C-r*S+s*b)*N,t[6]=(y*f-x*R-w*m)*N,t[7]=(u*R-d*f+g*m)*N,t[8]=(o*T-a*S+c*E)*N,t[9]=(i*S-e*T-s*E)*N,t[10]=(x*p-v*f+w*M)*N,t[11]=(h*f-u*p-g*M)*N,t[12]=(a*b-o*A-l*E)*N,t[13]=(e*A-i*b+r*E)*N,t[14]=(v*m-x*_-y*M)*N,t[15]=(u*_-h*m+d*M)*N,this}scale(t){let e=this.elements,i=t.x,r=t.y,s=t.z;return e[0]*=i,e[4]*=r,e[8]*=s,e[1]*=i,e[5]*=r,e[9]*=s,e[2]*=i,e[6]*=r,e[10]*=s,e[3]*=i,e[7]*=r,e[11]*=s,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],r=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,r))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),r=Math.sin(e),s=1-i,o=t.x,a=t.y,l=t.z,c=s*o,u=s*a;return this.set(c*o+i,c*a-r*l,c*l+r*a,0,c*a+r*l,u*a+i,u*l-r*o,0,c*l-r*a,u*l+r*o,s*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,r,s,o){return this.set(1,i,s,0,t,1,o,0,e,r,1,0,0,0,0,1),this}compose(t,e,i){let r=this.elements,s=e._x,o=e._y,a=e._z,l=e._w,c=s+s,u=o+o,h=a+a,d=s*c,g=s*u,x=s*h,v=o*u,y=o*h,w=a*h,M=l*c,m=l*u,f=l*h,_=i.x,p=i.y,R=i.z;return r[0]=(1-(v+w))*_,r[1]=(g+f)*_,r[2]=(x-m)*_,r[3]=0,r[4]=(g-f)*p,r[5]=(1-(d+w))*p,r[6]=(y+M)*p,r[7]=0,r[8]=(x+m)*R,r[9]=(y-M)*R,r[10]=(1-(d+v))*R,r[11]=0,r[12]=t.x,r[13]=t.y,r[14]=t.z,r[15]=1,this}decompose(t,e,i){let r=this.elements;t.x=r[12],t.y=r[13],t.z=r[14];let s=this.determinantAffine();if(s===0)return i.set(1,1,1),e.identity(),this;let o=qi.set(r[0],r[1],r[2]).length(),a=qi.set(r[4],r[5],r[6]).length(),l=qi.set(r[8],r[9],r[10]).length();s<0&&(o=-o),Xe.copy(this);let c=1/o,u=1/a,h=1/l;return Xe.elements[0]*=c,Xe.elements[1]*=c,Xe.elements[2]*=c,Xe.elements[4]*=u,Xe.elements[5]*=u,Xe.elements[6]*=u,Xe.elements[8]*=h,Xe.elements[9]*=h,Xe.elements[10]*=h,e.setFromRotationMatrix(Xe),i.x=o,i.y=a,i.z=l,this}makePerspective(t,e,i,r,s,o,a=Es,l=!1){let c=this.elements,u=2*s/(e-t),h=2*s/(i-r),d=(e+t)/(e-t),g=(i+r)/(i-r),x,v;if(l)x=s/(o-s),v=o*s/(o-s);else if(a===Es)x=-(o+s)/(o-s),v=-2*o*s/(o-s);else if(a===Su)x=-o/(o-s),v=-o*s/(o-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=u,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=h,c[9]=g,c[13]=0,c[2]=0,c[6]=0,c[10]=x,c[14]=v,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,i,r,s,o,a=Es,l=!1){let c=this.elements,u=2/(e-t),h=2/(i-r),d=-(e+t)/(e-t),g=-(i+r)/(i-r),x,v;if(l)x=1/(o-s),v=o/(o-s);else if(a===Es)x=-2/(o-s),v=-(o+s)/(o-s);else if(a===Su)x=-1/(o-s),v=-s/(o-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=u,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=h,c[9]=0,c[13]=g,c[2]=0,c[6]=0,c[10]=x,c[14]=v,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<16;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}};Wa.prototype.isMatrix4=!0;var ft=Wa,qi=new I,Xe=new ft,L1=new I(0,0,0),D1=new I(1,1,1),kn=new I,$o=new I,Me=new I,Hp=new ft,Gp=new Jt,gi=class n{constructor(t=0,e=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=r}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,r=this._order){return this._x=t,this._y=e,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let r=t.elements,s=r[0],o=r[4],a=r[8],l=r[1],c=r[5],u=r[9],h=r[2],d=r[6],g=r[10];switch(e){case"XYZ":this._y=Math.asin(ht(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,g),this._z=Math.atan2(-o,s)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-ht(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,g),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-h,s),this._z=0);break;case"ZXY":this._x=Math.asin(ht(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-h,g),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-ht(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(d,g),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(ht(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,c),this._y=Math.atan2(-h,s)):(this._x=0,this._y=Math.atan2(a,g));break;case"XZY":this._z=Math.asin(-ht(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,s)):(this._x=Math.atan2(-u,g),this._y=0);break;default:Ht("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return Hp.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Hp,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Gp.setFromEuler(this),this.setFromQuaternion(Gp,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};gi.DEFAULT_ORDER="XYZ";var Ps=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},U1=0,Wp=new I,Yi=new Jt,xn=new ft,qo=new I,ys=new I,B1=new I,F1=new Jt,Xp=new I(1,0,0),$p=new I(0,1,0),qp=new I(0,0,1),Yp={type:"added"},O1={type:"removed"},Zi={type:"childadded",child:null},Vl={type:"childremoved",child:null},an=class n extends Gn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:U1++}),this.uuid=vi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new I,e=new gi,i=new Jt,r=new I(1,1,1);function s(){i.setFromEuler(e,!1)}function o(){e.setFromQuaternion(i,void 0,!1)}e._onChange(s),i._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new ft},normalMatrix:{value:new dt}}),this.matrix=new ft,this.matrixWorld=new ft,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ps,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Yi.setFromAxisAngle(t,e),this.quaternion.multiply(Yi),this}rotateOnWorldAxis(t,e){return Yi.setFromAxisAngle(t,e),this.quaternion.premultiply(Yi),this}rotateX(t){return this.rotateOnAxis(Xp,t)}rotateY(t){return this.rotateOnAxis($p,t)}rotateZ(t){return this.rotateOnAxis(qp,t)}translateOnAxis(t,e){return Wp.copy(t).applyQuaternion(this.quaternion),this.position.add(Wp.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Xp,t)}translateY(t){return this.translateOnAxis($p,t)}translateZ(t){return this.translateOnAxis(qp,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(xn.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?qo.copy(t):qo.set(t,e,i);let r=this.parent;this.updateWorldMatrix(!0,!1),ys.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?xn.lookAt(ys,qo,this.up):xn.lookAt(qo,ys,this.up),this.quaternion.setFromRotationMatrix(xn),r&&(xn.extractRotation(r.matrixWorld),Yi.setFromRotationMatrix(xn),this.quaternion.premultiply(Yi.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(kt("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Yp),Zi.child=t,this.dispatchEvent(Zi),Zi.child=null):kt("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(O1),Vl.child=t,this.dispatchEvent(Vl),Vl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),xn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),xn.multiply(t.parent.matrixWorld)),t.applyMatrix4(xn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Yp),Zi.child=t,this.dispatchEvent(Zi),Zi.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,r=this.children.length;i<r;i++){let o=this.children[i].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let r=this.children;for(let s=0,o=r.length;s<o;s++)r[s].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ys,t,B1),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ys,F1,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){}traverse(t){t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,i=t.y,r=t.z,s=this.matrix.elements;s[12]+=e-s[0]*e-s[4]*i-s[8]*r,s[13]+=i-s[1]*e-s[5]*i-s[9]*r,s[14]+=r-s[2]*e-s[6]*i-s[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){let r=this.parent;if(t===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){let s=this.children;for(let o=0,a=s.length;o<a;o++)s[o].updateWorldMatrix(!1,!0,i)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(a=>({...a})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(t),r.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function s(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=s(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,u=l.length;c<u;c++){let h=l[c];s(t.shapes,h)}else s(t.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(s(t.materials,this.material[l]));r.material=a}else r.material=s(t.materials,this.material);if(this.children.length>0){r.children=[];for(let a=0;a<this.children.length;a++)r.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){r.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];r.animations.push(s(t.animations,l))}}if(e){let a=o(t.geometries),l=o(t.materials),c=o(t.textures),u=o(t.images),h=o(t.shapes),d=o(t.skeletons),g=o(t.animations),x=o(t.nodes);a.length>0&&(i.geometries=a),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),u.length>0&&(i.images=u),h.length>0&&(i.shapes=h),d.length>0&&(i.skeletons=d),g.length>0&&(i.animations=g),x.length>0&&(i.nodes=x)}return i.object=r,i;function o(a){let l=[];for(let c in a){let u=a[c];delete u.metadata,l.push(u)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let r=t.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};an.DEFAULT_UP=new I(0,1,0);an.DEFAULT_MATRIX_AUTO_UPDATE=!0;an.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var lr=class extends an{constructor(){super(),this.isGroup=!0,this.type="Group"}};var Lm={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},zn={h:0,s:0,l:0},Yo={h:0,s:0,l:0};function Hl(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var zt=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let r=t;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=ze){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,ke.colorSpaceToWorking(this,e),this}setRGB(t,e,i,r=ke.workingColorSpace){return this.r=t,this.g=e,this.b=i,ke.colorSpaceToWorking(this,r),this}setHSL(t,e,i,r=ke.workingColorSpace){if(t=$u(t,1),e=ht(e,0,1),i=ht(i,0,1),e===0)this.r=this.g=this.b=i;else{let s=i<=.5?i*(1+e):i+e-i*e,o=2*i-s;this.r=Hl(o,s,t+1/3),this.g=Hl(o,s,t),this.b=Hl(o,s,t-1/3)}return ke.colorSpaceToWorking(this,r),this}setStyle(t,e=ze){function i(s){s!==void 0&&parseFloat(s)<1&&Ht("Color: Alpha component of "+t+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(t)){let s,o=r[1],a=r[2];switch(o){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,e);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,e);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,e);break;default:Ht("Color: Unknown color model "+t)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(t)){let s=r[1],o=s.length;if(o===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(s,16),e);Ht("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=ze){let i=Lm[t.toLowerCase()];return i!==void 0?this.setHex(i,e):Ht("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Mn(t.r),this.g=Mn(t.g),this.b=Mn(t.b),this}copyLinearToSRGB(t){return this.r=ar(t.r),this.g=ar(t.g),this.b=ar(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=ze){return ke.workingToColorSpace(re.copy(this),t),Math.round(ht(re.r*255,0,255))*65536+Math.round(ht(re.g*255,0,255))*256+Math.round(ht(re.b*255,0,255))}getHexString(t=ze){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=ke.workingColorSpace){ke.workingToColorSpace(re.copy(this),e);let i=re.r,r=re.g,s=re.b,o=Math.max(i,r,s),a=Math.min(i,r,s),l,c,u=(a+o)/2;if(a===o)l=0,c=0;else{let h=o-a;switch(c=u<=.5?h/(o+a):h/(2-o-a),o){case i:l=(r-s)/h+(r<s?6:0);break;case r:l=(s-i)/h+2;break;case s:l=(i-r)/h+4;break}l/=6}return t.h=l,t.s=c,t.l=u,t}getRGB(t,e=ke.workingColorSpace){return ke.workingToColorSpace(re.copy(this),e),t.r=re.r,t.g=re.g,t.b=re.b,t}getStyle(t=ze){ke.workingToColorSpace(re.copy(this),t);let e=re.r,i=re.g,r=re.b;return t!==ze?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(t,e,i){return this.getHSL(zn),this.setHSL(zn.h+t,zn.s+e,zn.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(zn),t.getHSL(Yo);let i=Ts(zn.h,Yo.h,e),r=Ts(zn.s,Yo.s,e),s=Ts(zn.l,Yo.l,e);return this.setHSL(i,r,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,r=this.b,s=t.elements;return this.r=s[0]*e+s[3]*i+s[6]*r,this.g=s[1]*e+s[4]*i+s[7]*r,this.b=s[2]*e+s[5]*i+s[8]*r,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},re=new zt;zt.NAMES=Lm;var $e=new I,_n=new I,Gl=new I,yn=new I,Ji=new I,ji=new I,Zp=new I,Wl=new I,Xl=new I,$l=new I,ql=new Se,Yl=new Se,Zl=new Se,bt=class n{constructor(t=new I,e=new I,i=new I){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,r){r.subVectors(i,e),$e.subVectors(t,e),r.cross($e);let s=r.lengthSq();return s>0?r.multiplyScalar(1/Math.sqrt(s)):r.set(0,0,0)}static getBarycoord(t,e,i,r,s){$e.subVectors(r,e),_n.subVectors(i,e),Gl.subVectors(t,e);let o=$e.dot($e),a=$e.dot(_n),l=$e.dot(Gl),c=_n.dot(_n),u=_n.dot(Gl),h=o*c-a*a;if(h===0)return s.set(0,0,0),null;let d=1/h,g=(c*l-a*u)*d,x=(o*u-a*l)*d;return s.set(1-g-x,x,g)}static containsPoint(t,e,i,r){return this.getBarycoord(t,e,i,r,yn)===null?!1:yn.x>=0&&yn.y>=0&&yn.x+yn.y<=1}static getInterpolation(t,e,i,r,s,o,a,l){return this.getBarycoord(t,e,i,r,yn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(s,yn.x),l.addScaledVector(o,yn.y),l.addScaledVector(a,yn.z),l)}static getInterpolatedAttribute(t,e,i,r,s,o){return ql.setScalar(0),Yl.setScalar(0),Zl.setScalar(0),ql.fromBufferAttribute(t,e),Yl.fromBufferAttribute(t,i),Zl.fromBufferAttribute(t,r),o.setScalar(0),o.addScaledVector(ql,s.x),o.addScaledVector(Yl,s.y),o.addScaledVector(Zl,s.z),o}static isFrontFacing(t,e,i,r){return $e.subVectors(i,e),_n.subVectors(t,e),$e.cross(_n).dot(r)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,r){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[r]),this}setFromAttributeAndIndices(t,e,i,r){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,r),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return $e.subVectors(this.c,this.b),_n.subVectors(this.a,this.b),$e.cross(_n).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return n.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return n.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,r,s){return n.getInterpolation(t,this.a,this.b,this.c,e,i,r,s)}containsPoint(t){return n.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return n.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,r=this.b,s=this.c,o,a;Ji.subVectors(r,i),ji.subVectors(s,i),Wl.subVectors(t,i);let l=Ji.dot(Wl),c=ji.dot(Wl);if(l<=0&&c<=0)return e.copy(i);Xl.subVectors(t,r);let u=Ji.dot(Xl),h=ji.dot(Xl);if(u>=0&&h<=u)return e.copy(r);let d=l*h-u*c;if(d<=0&&l>=0&&u<=0)return o=l/(l-u),e.copy(i).addScaledVector(Ji,o);$l.subVectors(t,s);let g=Ji.dot($l),x=ji.dot($l);if(x>=0&&g<=x)return e.copy(s);let v=g*c-l*x;if(v<=0&&c>=0&&x<=0)return a=c/(c-x),e.copy(i).addScaledVector(ji,a);let y=u*x-g*h;if(y<=0&&h-u>=0&&g-x>=0)return Zp.subVectors(s,r),a=(h-u)/(h-u+(g-x)),e.copy(r).addScaledVector(Zp,a);let w=1/(y+v+d);return o=v*w,a=d*w,e.copy(i).addScaledVector(Ji,o).addScaledVector(ji,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},At=class{constructor(t=new I(1/0,1/0,1/0),e=new I(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(qe.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(qe.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=qe.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let s=i.getAttribute("position");if(e===!0&&s!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=s.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,qe):qe.fromBufferAttribute(s,o),qe.applyMatrix4(t.matrixWorld),this.expandByPoint(qe);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Zo.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Zo.copy(i.boundingBox)),Zo.applyMatrix4(t.matrixWorld),this.union(Zo)}let r=t.children;for(let s=0,o=r.length;s<o;s++)this.expandByObject(r[s],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,qe),qe.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(vs),Jo.subVectors(this.max,vs),Ki.subVectors(t.a,vs),Qi.subVectors(t.b,vs),tr.subVectors(t.c,vs),Vn.subVectors(Qi,Ki),Hn.subVectors(tr,Qi),di.subVectors(Ki,tr);let e=[0,-Vn.z,Vn.y,0,-Hn.z,Hn.y,0,-di.z,di.y,Vn.z,0,-Vn.x,Hn.z,0,-Hn.x,di.z,0,-di.x,-Vn.y,Vn.x,0,-Hn.y,Hn.x,0,-di.y,di.x,0];return!Jl(e,Ki,Qi,tr,Jo)||(e=[1,0,0,0,1,0,0,0,1],!Jl(e,Ki,Qi,tr,Jo))?!1:(jo.crossVectors(Vn,Hn),e=[jo.x,jo.y,jo.z],Jl(e,Ki,Qi,tr,Jo))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,qe).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(qe).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(vn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),vn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),vn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),vn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),vn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),vn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),vn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),vn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(vn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},vn=[new I,new I,new I,new I,new I,new I,new I,new I],qe=new I,Zo=new At,Ki=new I,Qi=new I,tr=new I,Vn=new I,Hn=new I,di=new I,vs=new I,Jo=new I,jo=new I,pi=new I;function Jl(n,t,e,i,r){for(let s=0,o=n.length-3;s<=o;s+=3){pi.fromArray(n,s);let a=r.x*Math.abs(pi.x)+r.y*Math.abs(pi.y)+r.z*Math.abs(pi.z),l=t.dot(pi),c=e.dot(pi),u=i.dot(pi);if(Math.max(-Math.max(l,c,u),Math.min(l,c,u))>a)return!1}return!0}var Zt=new I,Ko=new et,k1=0,wt=class extends Gn{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:k1++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=Pm,this.updateRanges=[],this.gpuType=Tm,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let r=0,s=this.itemSize;r<s;r++)this.array[t+r]=e.array[i+r];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)Ko.fromBufferAttribute(this,e),Ko.applyMatrix3(t),this.setXY(e,Ko.x,Ko.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)Zt.fromBufferAttribute(this,e),Zt.applyMatrix3(t),this.setXYZ(e,Zt.x,Zt.y,Zt.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)Zt.fromBufferAttribute(this,e),Zt.applyMatrix4(t),this.setXYZ(e,Zt.x,Zt.y,Zt.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)Zt.fromBufferAttribute(this,e),Zt.applyNormalMatrix(t),this.setXYZ(e,Zt.x,Zt.y,Zt.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)Zt.fromBufferAttribute(this,e),Zt.transformDirection(t),this.setXYZ(e,Zt.x,Zt.y,Zt.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=sr(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=le(i,this.array)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=sr(e,this.array)),e}setX(t,e){return this.normalized&&(e=le(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=sr(e,this.array)),e}setY(t,e){return this.normalized&&(e=le(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=sr(e,this.array)),e}setZ(t,e){return this.normalized&&(e=le(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=sr(e,this.array)),e}setW(t,e){return this.normalized&&(e=le(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=le(e,this.array),i=le(i,this.array)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,r){return t*=this.itemSize,this.normalized&&(e=le(e,this.array),i=le(i,this.array),r=le(r,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this}setXYZW(t,e,i,r,s){return t*=this.itemSize,this.normalized&&(e=le(e,this.array),i=le(i,this.array),r=le(r,this.array),s=le(s,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}};var Sa=class extends wt{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var Ea=class extends wt{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var pt=class extends wt{constructor(t,e,i){super(new Float32Array(t),e,i)}},z1=new At,bs=new I,jl=new I,ur=class{constructor(t=new I,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):z1.setFromPoints(t).getCenter(i);let r=0;for(let s=0,o=t.length;s<o;s++)r=Math.max(r,i.distanceToSquared(t[s]));return this.radius=Math.sqrt(r),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;bs.subVectors(t,this.center);let e=bs.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),r=(i-this.radius)*.5;this.center.addScaledVector(bs,r/i),this.radius+=r}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(jl.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(bs.copy(t.center).add(jl)),this.expandByPoint(bs.copy(t.center).sub(jl))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},V1=0,Oe=new ft,Kl=new an,er=new I,we=new At,Ms=new At,Qt=new I,gt=class n extends Gn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:V1++}),this.uuid=vi(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(h1(t)?Ea:Sa)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let s=new dt().getNormalMatrix(t);i.applyNormalMatrix(s),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(t),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Oe.makeRotationFromQuaternion(t),this.applyMatrix4(Oe),this}rotateX(t){return Oe.makeRotationX(t),this.applyMatrix4(Oe),this}rotateY(t){return Oe.makeRotationY(t),this.applyMatrix4(Oe),this}rotateZ(t){return Oe.makeRotationZ(t),this.applyMatrix4(Oe),this}translate(t,e,i){return Oe.makeTranslation(t,e,i),this.applyMatrix4(Oe),this}scale(t,e,i){return Oe.makeScale(t,e,i),this.applyMatrix4(Oe),this}lookAt(t){return Kl.lookAt(t),Kl.updateMatrix(),this.applyMatrix4(Kl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(er).negate(),this.translate(er.x,er.y,er.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let r=0,s=t.length;r<s;r++){let o=t[r];i.push(o.x,o.y,o.z||0)}this.setAttribute("position",new pt(i,3))}else{let i=Math.min(t.length,e.count);for(let r=0;r<i;r++){let s=t[r];e.setXYZ(r,s.x,s.y,s.z||0)}t.length>e.count&&Ht("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new At);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){kt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new I(-1/0,-1/0,-1/0),new I(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,r=e.length;i<r;i++){let s=e[i];we.setFromBufferAttribute(s),this.morphTargetsRelative?(Qt.addVectors(this.boundingBox.min,we.min),this.boundingBox.expandByPoint(Qt),Qt.addVectors(this.boundingBox.max,we.max),this.boundingBox.expandByPoint(Qt)):(this.boundingBox.expandByPoint(we.min),this.boundingBox.expandByPoint(we.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&kt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ur);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){kt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new I,1/0);return}if(t){let i=this.boundingSphere.center;if(we.setFromBufferAttribute(t),e)for(let s=0,o=e.length;s<o;s++){let a=e[s];Ms.setFromBufferAttribute(a),this.morphTargetsRelative?(Qt.addVectors(we.min,Ms.min),we.expandByPoint(Qt),Qt.addVectors(we.max,Ms.max),we.expandByPoint(Qt)):(we.expandByPoint(Ms.min),we.expandByPoint(Ms.max))}we.getCenter(i);let r=0;for(let s=0,o=t.count;s<o;s++)Qt.fromBufferAttribute(t,s),r=Math.max(r,i.distanceToSquared(Qt));if(e)for(let s=0,o=e.length;s<o;s++){let a=e[s],l=this.morphTargetsRelative;for(let c=0,u=a.count;c<u;c++)Qt.fromBufferAttribute(a,c),l&&(er.fromBufferAttribute(t,c),Qt.add(er)),r=Math.max(r,i.distanceToSquared(Qt))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&kt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){kt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,r=e.normal,s=e.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==i.count)&&(o=new wt(new Float32Array(4*i.count),4),this.setAttribute("tangent",o));let a=[],l=[];for(let E=0;E<i.count;E++)a[E]=new I,l[E]=new I;let c=new I,u=new I,h=new I,d=new et,g=new et,x=new et,v=new I,y=new I;function w(E,b,S){c.fromBufferAttribute(i,E),u.fromBufferAttribute(i,b),h.fromBufferAttribute(i,S),d.fromBufferAttribute(s,E),g.fromBufferAttribute(s,b),x.fromBufferAttribute(s,S),u.sub(c),h.sub(c),g.sub(d),x.sub(d);let A=1/(g.x*x.y-x.x*g.y);isFinite(A)&&(v.copy(u).multiplyScalar(x.y).addScaledVector(h,-g.y).multiplyScalar(A),y.copy(h).multiplyScalar(g.x).addScaledVector(u,-x.x).multiplyScalar(A),a[E].add(v),a[b].add(v),a[S].add(v),l[E].add(y),l[b].add(y),l[S].add(y))}let M=this.groups;M.length===0&&(M=[{start:0,count:t.count}]);for(let E=0,b=M.length;E<b;++E){let S=M[E],A=S.start,T=S.count;for(let C=A,P=A+T;C<P;C+=3)w(t.getX(C+0),t.getX(C+1),t.getX(C+2))}let m=new I,f=new I,_=new I,p=new I;function R(E){_.fromBufferAttribute(r,E),p.copy(_);let b=a[E];m.copy(b),m.sub(_.multiplyScalar(_.dot(b))).normalize(),f.crossVectors(p,b);let A=f.dot(l[E])<0?-1:1;o.setXYZW(E,m.x,m.y,m.z,A)}for(let E=0,b=M.length;E<b;++E){let S=M[E],A=S.start,T=S.count;for(let C=A,P=A+T;C<P;C+=3)R(t.getX(C+0)),R(t.getX(C+1)),R(t.getX(C+2))}this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new wt(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let d=0,g=i.count;d<g;d++)i.setXYZ(d,0,0,0);let r=new I,s=new I,o=new I,a=new I,l=new I,c=new I,u=new I,h=new I;if(t)for(let d=0,g=t.count;d<g;d+=3){let x=t.getX(d+0),v=t.getX(d+1),y=t.getX(d+2);r.fromBufferAttribute(e,x),s.fromBufferAttribute(e,v),o.fromBufferAttribute(e,y),u.subVectors(o,s),h.subVectors(r,s),u.cross(h),a.fromBufferAttribute(i,x),l.fromBufferAttribute(i,v),c.fromBufferAttribute(i,y),a.add(u),l.add(u),c.add(u),i.setXYZ(x,a.x,a.y,a.z),i.setXYZ(v,l.x,l.y,l.z),i.setXYZ(y,c.x,c.y,c.z)}else for(let d=0,g=e.count;d<g;d+=3)r.fromBufferAttribute(e,d+0),s.fromBufferAttribute(e,d+1),o.fromBufferAttribute(e,d+2),u.subVectors(o,s),h.subVectors(r,s),u.cross(h),i.setXYZ(d+0,u.x,u.y,u.z),i.setXYZ(d+1,u.x,u.y,u.z),i.setXYZ(d+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Qt.fromBufferAttribute(t,e),Qt.normalize(),t.setXYZ(e,Qt.x,Qt.y,Qt.z)}toNonIndexed(){function t(a,l){let c=a.array,u=a.itemSize,h=a.normalized,d=new c.constructor(l.length*u),g=0,x=0;for(let v=0,y=l.length;v<y;v++){a.isInterleavedBufferAttribute?g=l[v]*a.data.stride+a.offset:g=l[v]*u;for(let w=0;w<u;w++)d[x++]=c[g++]}return new wt(d,u,h)}if(this.index===null)return Ht("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,r=this.attributes;for(let a in r){let l=r[a],c=t(l,i);e.setAttribute(a,c)}let s=this.morphAttributes;for(let a in s){let l=[],c=s[a];for(let u=0,h=c.length;u<h;u++){let d=c[u],g=t(d,i);l.push(g)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let c=i[l];t.data.attributes[l]=c.toJSON(t.data)}let r={},s=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],u=[];for(let h=0,d=c.length;h<d;h++){let g=c[h];u.push(g.toJSON(t.data))}u.length>0&&(r[l]=u,s=!0)}s&&(t.data.morphAttributes=r,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let r=t.attributes;for(let c in r){let u=r[c];this.setAttribute(c,u.clone(e))}let s=t.morphAttributes;for(let c in s){let u=[],h=s[c];for(let d=0,g=h.length;d<g;d++)u.push(h[d].clone(e));this.morphAttributes[c]=u}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let c=0,u=o.length;c<u;c++){let h=o[c];this.addGroup(h.start,h.count,h.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Ql=new I,H1=new I,G1=new dt,me=class{constructor(t=new I(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,i,r){return this.normal.set(t,e,i),this.constant=r,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,i){let r=Ql.subVectors(i,e).cross(H1.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(r,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,i=!0){let r=t.delta(Ql),s=this.normal.dot(r);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let o=-(t.start.dot(this.normal)+this.constant)/s;return i===!0&&(o<0||o>1)?null:e.copy(t.start).addScaledVector(r,o)}intersectsLine(t){let e=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return e<0&&i>0||i<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let i=e||G1.getNormalMatrix(t),r=this.coplanarPoint(Ql).applyMatrix4(t),s=this.normal.applyMatrix3(i).normalize();return this.constant=-r.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},W1=0,hr=class extends Gn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:W1++}),this.uuid=vi(),this.name="",this.type="Material",this.blending=gm,this.side=gr,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=_m,this.blendDst=ym,this.blendEquation=xm,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new zt(0,0,0),this.blendAlpha=0,this.depthFunc=ya,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Im,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=_a,this.stencilZFail=_a,this.stencilZPass=_a,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let i=t[e];if(i===void 0){Ht(`Material: parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){Ht(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}r&&r.isColor?r.set(i):r&&r.isVector2&&i&&i.isVector2||r&&r.isEuler&&i&&i.isEuler||r&&r.isVector3&&i&&i.isVector3?r.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,i.blending=this.blending,i.side=this.side,i.shadowSide=this.shadowSide,i.vertexColors=this.vertexColors,i.opacity=this.opacity,i.transparent=this.transparent,i.blendSrc=this.blendSrc,i.blendDst=this.blendDst,i.blendEquation=this.blendEquation,i.blendSrcAlpha=this.blendSrcAlpha,i.blendDstAlpha=this.blendDstAlpha,i.blendEquationAlpha=this.blendEquationAlpha,i.blendColor=this.blendColor.getHex(),i.blendAlpha=this.blendAlpha,i.depthFunc=this.depthFunc,i.depthTest=this.depthTest,i.depthWrite=this.depthWrite,i.colorWrite=this.colorWrite,i.clipIntersection=this.clipIntersection,i.clipShadows=this.clipShadows,i.stencilWriteMask=this.stencilWriteMask,i.stencilFunc=this.stencilFunc,i.stencilRef=this.stencilRef,i.stencilFuncMask=this.stencilFuncMask,i.stencilFail=this.stencilFail,i.stencilZFail=this.stencilZFail,i.stencilZPass=this.stencilZPass,i.stencilWrite=this.stencilWrite,i.polygonOffset=this.polygonOffset,i.polygonOffsetFactor=this.polygonOffsetFactor,i.polygonOffsetUnits=this.polygonOffsetUnits,i.dithering=this.dithering,i.alphaTest=this.alphaTest,i.alphaHash=this.alphaHash,i.alphaToCoverage=this.alphaToCoverage,i.premultipliedAlpha=this.premultipliedAlpha,i.forceSinglePass=this.forceSinglePass,i.allowOverride=this.allowOverride,i.visible=this.visible,i.toneMapped=this.toneMapped,i.name=this.name,this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(i.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(i.clippingPlanes=this.clippingPlanes.map(s=>s.toJSON())),this.rotation!==void 0&&(i.rotation=this.rotation),this.depthPacking!==void 0&&(i.depthPacking=this.depthPacking),this.linewidth!==void 0&&(i.linewidth=this.linewidth),this.linecap!==void 0&&(i.linecap=this.linecap),this.linejoin!==void 0&&(i.linejoin=this.linejoin),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.wireframe!==void 0&&(i.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(i.flatShading=this.flatShading),this.fog!==void 0&&(i.fog=this.fog),Object.keys(this.userData).length>0&&(i.userData=this.userData);function r(s){let o=[];for(let a in s){let l=s[a];delete l.metadata,o.push(l)}return o}if(e){let s=r(t.textures),o=r(t.images);s.length>0&&(i.textures=s),o.length>0&&(i.images=o)}return i}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new zt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessRange=t.iridescenceThicknessRange),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(i=>new me().fromJSON(i))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let i=t.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new et().fromArray(i)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new et().fromArray(t.clearcoatNormalScale)),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,i=null;if(e!==null){let r=e.length;i=new Array(r);for(let s=0;s!==r;++s)i[s]=e[s].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}};var bn=new I,tu=new I,Qo=new I,ta=new I,ge=class{constructor(t=new I,e=new I(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,bn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let i=e.dot(this.direction);return i<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=bn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(bn.copy(this.origin).addScaledVector(this.direction,e),bn.distanceToSquared(t))}distanceSqToSegment(t,e,i,r){tu.copy(t).add(e).multiplyScalar(.5),Qo.copy(e).sub(t).normalize(),ta.copy(this.origin).sub(tu);let s=t.distanceTo(e)*.5,o=-this.direction.dot(Qo),a=ta.dot(this.direction),l=-ta.dot(Qo),c=ta.lengthSq(),u=Math.abs(1-o*o),h,d,g,x;if(u>0)if(h=o*l-a,d=o*a-l,x=s*u,h>=0)if(d>=-x)if(d<=x){let v=1/u;h*=v,d*=v,g=h*(h+o*d+2*a)+d*(o*h+d+2*l)+c}else d=s,h=Math.max(0,-(o*d+a)),g=-h*h+d*(d+2*l)+c;else d=-s,h=Math.max(0,-(o*d+a)),g=-h*h+d*(d+2*l)+c;else d<=-x?(h=Math.max(0,-(-o*s+a)),d=h>0?-s:Math.min(Math.max(-s,-l),s),g=-h*h+d*(d+2*l)+c):d<=x?(h=0,d=Math.min(Math.max(-s,-l),s),g=d*(d+2*l)+c):(h=Math.max(0,-(o*s+a)),d=h>0?s:Math.min(Math.max(-s,-l),s),g=-h*h+d*(d+2*l)+c);else d=o>0?-s:s,h=Math.max(0,-(o*d+a)),g=-h*h+d*(d+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,h),r&&r.copy(tu).addScaledVector(Qo,d),g}intersectSphere(t,e){if(t.radius<0)return null;bn.subVectors(t.center,this.origin);let i=bn.dot(this.direction),r=bn.dot(bn)-i*i,s=t.radius*t.radius;if(r>s)return null;let o=Math.sqrt(s-r),a=i-o,l=i+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(t.normal)+t.constant)/e;return i>=0?i:null}intersectPlane(t,e){let i=this.distanceToPlane(t);return i===null?null:this.at(i,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let i,r,s,o,a,l,c=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,d=this.origin;return c>=0?(i=(t.min.x-d.x)*c,r=(t.max.x-d.x)*c):(i=(t.max.x-d.x)*c,r=(t.min.x-d.x)*c),u>=0?(s=(t.min.y-d.y)*u,o=(t.max.y-d.y)*u):(s=(t.max.y-d.y)*u,o=(t.min.y-d.y)*u),i>o||s>r||((s>i||isNaN(i))&&(i=s),(o<r||isNaN(r))&&(r=o),h>=0?(a=(t.min.z-d.z)*h,l=(t.max.z-d.z)*h):(a=(t.max.z-d.z)*h,l=(t.min.z-d.z)*h),i>l||a>r)||((a>i||i!==i)&&(i=a),(l<r||r!==r)&&(r=l),r<0)?null:this.at(i>=0?i:r,e)}intersectsBox(t){return this.intersectBox(t,bn)!==null}intersectTriangle(t,e,i,r,s){let o=this.origin,a=this.direction,l=a.x,c=a.y,u=a.z,h=t.x-o.x,d=t.y-o.y,g=t.z-o.z,x=e.x-o.x,v=e.y-o.y,y=e.z-o.z,w=i.x-o.x,M=i.y-o.y,m=i.z-o.z,f=Math.abs(l),_=Math.abs(c),p=Math.abs(u),R,E,b,S,A,T,C,P,N,D,U,B;if(f>=_&&f>=p?(b=l,T=h,N=x,B=w,l>=0?(R=c,E=u,S=d,A=g,C=v,P=y,D=M,U=m):(R=u,E=c,S=g,A=d,C=y,P=v,D=m,U=M)):_>=p?(b=c,T=d,N=v,B=M,c>=0?(R=u,E=l,S=g,A=h,C=y,P=x,D=m,U=w):(R=l,E=u,S=h,A=g,C=x,P=y,D=w,U=m)):(b=u,T=g,N=y,B=m,u>=0?(R=l,E=c,S=h,A=d,C=x,P=v,D=w,U=M):(R=c,E=l,S=d,A=h,C=v,P=x,D=M,U=w)),b===0)return null;let F=R/b,$=E/b,W=1/b,H=S-F*T,j=A-$*T,st=C-F*N,q=P-$*N,nt=D-F*B,L=U-$*B,it=nt*q-L*st,G=H*L-j*nt,X=st*j-q*H;if(r){if(it<0||G<0||X<0)return null}else if((it<0||G<0||X<0)&&(it>0||G>0||X>0))return null;let J=it+G+X;if(J===0)return null;let tt=W*(it*T+G*N+X*B);return(J>0?tt<0:tt>0)?null:this.at(tt/J,s)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},cn=class extends hr{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new zt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new gi,this.combine=Lu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},Jp=new ft,mi=new ge,ea=new ur,jp=new I,na=new I,ia=new I,ra=new I,eu=new I,sa=new I,Kp=new I,oa=new I,wn=class extends an{constructor(t=new gt,e=new cn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let r=e[i[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,o=r.length;s<o;s++){let a=r[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}getVertexPosition(t,e){let i=this.geometry,r=i.attributes.position,s=i.morphAttributes.position,o=i.morphTargetsRelative;e.fromBufferAttribute(r,t);let a=this.morphTargetInfluences;if(s&&a){sa.set(0,0,0);for(let l=0,c=s.length;l<c;l++){let u=a[l],h=s[l];u!==0&&(eu.fromBufferAttribute(h,t),o?sa.addScaledVector(eu,u):sa.addScaledVector(eu.sub(e),u))}e.add(sa)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let i=this.geometry,r=this.material,s=this.matrixWorld;r!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),ea.copy(i.boundingSphere),ea.applyMatrix4(s),mi.copy(t.ray).recast(t.near),!(ea.containsPoint(mi.origin)===!1&&(mi.intersectSphere(ea,jp)===null||mi.origin.distanceToSquared(jp)>(t.far-t.near)**2))&&(Jp.copy(s).invert(),mi.copy(t.ray).applyMatrix4(Jp),!(i.boundingBox!==null&&mi.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,e,mi)))}_computeIntersections(t,e,i){let r,s=this.geometry,o=this.material,a=s.index,l=s.attributes.position,c=s.attributes.uv,u=s.attributes.uv1,h=s.attributes.normal,d=s.groups,g=s.drawRange;if(a!==null)if(Array.isArray(o))for(let x=0,v=d.length;x<v;x++){let y=d[x],w=o[y.materialIndex],M=Math.max(y.start,g.start),m=Math.min(a.count,Math.min(y.start+y.count,g.start+g.count));for(let f=M,_=m;f<_;f+=3){let p=a.getX(f),R=a.getX(f+1),E=a.getX(f+2);r=aa(this,w,t,i,c,u,h,p,R,E),r&&(r.faceIndex=Math.floor(f/3),r.face.materialIndex=y.materialIndex,e.push(r))}}else{let x=Math.max(0,g.start),v=Math.min(a.count,g.start+g.count);for(let y=x,w=v;y<w;y+=3){let M=a.getX(y),m=a.getX(y+1),f=a.getX(y+2);r=aa(this,o,t,i,c,u,h,M,m,f),r&&(r.faceIndex=Math.floor(y/3),e.push(r))}}else if(l!==void 0)if(Array.isArray(o))for(let x=0,v=d.length;x<v;x++){let y=d[x],w=o[y.materialIndex],M=Math.max(y.start,g.start),m=Math.min(l.count,Math.min(y.start+y.count,g.start+g.count));for(let f=M,_=m;f<_;f+=3){let p=f,R=f+1,E=f+2;r=aa(this,w,t,i,c,u,h,p,R,E),r&&(r.faceIndex=Math.floor(f/3),r.face.materialIndex=y.materialIndex,e.push(r))}}else{let x=Math.max(0,g.start),v=Math.min(l.count,g.start+g.count);for(let y=x,w=v;y<w;y+=3){let M=y,m=y+1,f=y+2;r=aa(this,o,t,i,c,u,h,M,m,f),r&&(r.faceIndex=Math.floor(y/3),e.push(r))}}}};function X1(n,t,e,i,r,s,o,a){let l;if(t.side===Xa?l=i.intersectTriangle(o,s,r,!0,a):l=i.intersectTriangle(r,s,o,t.side===gr,a),l===null)return null;oa.copy(a),oa.applyMatrix4(n.matrixWorld);let c=e.ray.origin.distanceTo(oa);return c<e.near||c>e.far?null:{distance:c,point:oa.clone(),object:n}}function aa(n,t,e,i,r,s,o,a,l,c){n.getVertexPosition(a,na),n.getVertexPosition(l,ia),n.getVertexPosition(c,ra);let u=X1(n,t,e,i,na,ia,ra,Kp);if(u){let h=new I;bt.getBarycoord(Kp,na,ia,ra,h),r&&(u.uv=bt.getInterpolatedAttribute(r,a,l,c,h,new et)),s&&(u.uv1=bt.getInterpolatedAttribute(s,a,l,c,h,new et)),o&&(u.normal=bt.getInterpolatedAttribute(o,a,l,c,h,new I),u.normal.dot(i.direction)>0&&u.normal.multiplyScalar(-1));let d={a,b:l,c,normal:new I,materialIndex:0};bt.getNormal(na,ia,ra,d.normal),u.face=d,u.barycoord=h}return u}var ln=class extends hr{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new zt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},Aa=new I,Ta=new I,Qp=new ft,ws=new ge,ca=new ur,nu=new I,tm=new I,fr=class extends an{constructor(t=new gt,e=new ln){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,i=[0];for(let r=1,s=e.count;r<s;r++)Aa.fromBufferAttribute(e,r-1),Ta.fromBufferAttribute(e,r),i[r]=i[r-1],i[r]+=Aa.distanceTo(Ta);t.setAttribute("lineDistance",new pt(i,1))}else Ht("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let i=this.geometry,r=this.matrixWorld,s=t.params.Line.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),ca.copy(i.boundingSphere),ca.applyMatrix4(r),ca.radius+=s,t.ray.intersectsSphere(ca)===!1)return;Qp.copy(r).invert(),ws.copy(t.ray).applyMatrix4(Qp);let a=s/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,u=i.index,d=i.attributes.position;if(u!==null){let g=Math.max(0,o.start),x=Math.min(u.count,o.start+o.count);for(let v=g,y=x-1;v<y;v+=c){let w=u.getX(v),M=u.getX(v+1),m=la(this,t,ws,l,w,M,v);m&&e.push(m)}if(this.isLineLoop){let v=u.getX(x-1),y=u.getX(g),w=la(this,t,ws,l,v,y,x-1);w&&e.push(w)}}else{let g=Math.max(0,o.start),x=Math.min(d.count,o.start+o.count);for(let v=g,y=x-1;v<y;v+=c){let w=la(this,t,ws,l,v,v+1,v);w&&e.push(w)}if(this.isLineLoop){let v=la(this,t,ws,l,x-1,g,x-1);v&&e.push(v)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let r=e[i[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,o=r.length;s<o;s++){let a=r[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}};function la(n,t,e,i,r,s,o){let a=n.geometry.attributes.position;if(Aa.fromBufferAttribute(a,r),Ta.fromBufferAttribute(a,s),e.distanceSqToSegment(Aa,Ta,nu,tm)>i)return;nu.applyMatrix4(n.matrixWorld);let c=t.ray.origin.distanceTo(nu);if(!(c<t.near||c>t.far))return{distance:c,point:tm.clone().applyMatrix4(n.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:n}}var em=new I,nm=new I,xi=class extends fr{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,i=[];for(let r=0,s=e.count;r<s;r+=2)em.fromBufferAttribute(e,r),nm.fromBufferAttribute(e,r+1),i[r]=r===0?0:i[r-1],i[r+1]=i[r]+em.distanceTo(nm);t.setAttribute("lineDistance",new pt(i,1))}else Ht("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var _i=class n extends gt{constructor(t=1,e=1,i=1,r=1,s=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:i,widthSegments:r,heightSegments:s,depthSegments:o};let a=this;r=Math.floor(r),s=Math.floor(s),o=Math.floor(o);let l=[],c=[],u=[],h=[],d=0,g=0;x("z","y","x",-1,-1,i,e,t,o,s,0),x("z","y","x",1,-1,i,e,-t,o,s,1),x("x","z","y",1,1,t,i,e,r,o,2),x("x","z","y",1,-1,t,i,-e,r,o,3),x("x","y","z",1,-1,t,e,i,r,s,4),x("x","y","z",-1,-1,t,e,-i,r,s,5),this.setIndex(l),this.setAttribute("position",new pt(c,3)),this.setAttribute("normal",new pt(u,3)),this.setAttribute("uv",new pt(h,2));function x(v,y,w,M,m,f,_,p,R,E,b){let S=f/R,A=_/E,T=f/2,C=_/2,P=p/2,N=R+1,D=E+1,U=0,B=0,F=new I;for(let $=0;$<D;$++){let W=$*A-C;for(let H=0;H<N;H++){let j=H*S-T;F[v]=j*M,F[y]=W*m,F[w]=P,c.push(F.x,F.y,F.z),F[v]=0,F[y]=0,F[w]=p>0?1:-1,u.push(F.x,F.y,F.z),h.push(H/R),h.push(1-$/E),U+=1}}for(let $=0;$<E;$++)for(let W=0;W<R;W++){let H=d+W+N*$,j=d+W+N*($+1),st=d+(W+1)+N*($+1),q=d+(W+1)+N*$;l.push(H,j,q),l.push(j,st,q),B+=6}a.addGroup(g,B,b),g+=B,d+=U}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};var dr=class n extends gt{constructor(t=1,e=1,i=1,r=32,s=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:i,radialSegments:r,heightSegments:s,openEnded:o,thetaStart:a,thetaLength:l};let c=this;r=Math.floor(r),s=Math.floor(s);let u=[],h=[],d=[],g=[],x=0,v=[],y=i/2,w=0;M(),o===!1&&(t>0&&m(!0),e>0&&m(!1)),this.setIndex(u),this.setAttribute("position",new pt(h,3)),this.setAttribute("normal",new pt(d,3)),this.setAttribute("uv",new pt(g,2));function M(){let f=new I,_=new I,p=0,R=(e-t)/i;for(let E=0;E<=s;E++){let b=[],S=E/s,A=S*(e-t)+t;for(let T=0;T<=r;T++){let C=T/r,P=C*l+a,N=Math.sin(P),D=Math.cos(P);_.x=A*N,_.y=-S*i+y,_.z=A*D,h.push(_.x,_.y,_.z),f.set(N,R,D).normalize(),d.push(f.x,f.y,f.z),g.push(C,1-S),b.push(x++)}v.push(b)}for(let E=0;E<r;E++)for(let b=0;b<s;b++){let S=v[b][E],A=v[b+1][E],T=v[b+1][E+1],C=v[b][E+1];(t>0||b!==0)&&(u.push(S,A,C),p+=3),(e>0||b!==s-1)&&(u.push(A,T,C),p+=3)}c.addGroup(w,p,0),w+=p}function m(f){let _=x,p=new et,R=new I,E=0,b=f===!0?t:e,S=f===!0?1:-1;for(let T=1;T<=r;T++)h.push(0,y*S,0),d.push(0,S,0),g.push(.5,.5),x++;let A=x;for(let T=0;T<=r;T++){let P=T/r*l+a,N=Math.cos(P),D=Math.sin(P);R.x=b*D,R.y=y*S,R.z=b*N,h.push(R.x,R.y,R.z),d.push(0,S,0),p.x=N*.5+.5,p.y=D*.5*S+.5,g.push(p.x,p.y),x++}for(let T=0;T<r;T++){let C=_+T,P=A+T;f===!0?u.push(P,P+1,C):u.push(P+1,P,C),E+=3}c.addGroup(w,E,f===!0?1:2),w+=E}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Ns=class n extends dr{constructor(t=1,e=1,i=32,r=1,s=!1,o=0,a=Math.PI*2){super(0,t,e,i,r,s,o,a),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:i,heightSegments:r,openEnded:s,thetaStart:o,thetaLength:a}}static fromJSON(t){return new n(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var ua=new I,ha=new I,iu=new I,fa=new bt,Sn=class extends gt{constructor(t=null,e=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:t,thresholdAngle:e},t!==null){let r=Math.pow(10,4),s=Math.cos(Wu*e),o=t.getIndex(),a=t.getAttribute("position"),l=o?o.count:a.count,c=[0,0,0],u=["a","b","c"],h=new Array(3),d={},g=[];for(let x=0;x<l;x+=3){o?(c[0]=o.getX(x),c[1]=o.getX(x+1),c[2]=o.getX(x+2)):(c[0]=x,c[1]=x+1,c[2]=x+2);let{a:v,b:y,c:w}=fa;if(v.fromBufferAttribute(a,c[0]),y.fromBufferAttribute(a,c[1]),w.fromBufferAttribute(a,c[2]),fa.getNormal(iu),h[0]=`${Math.round(v.x*r)},${Math.round(v.y*r)},${Math.round(v.z*r)}`,h[1]=`${Math.round(y.x*r)},${Math.round(y.y*r)},${Math.round(y.z*r)}`,h[2]=`${Math.round(w.x*r)},${Math.round(w.y*r)},${Math.round(w.z*r)}`,!(h[0]===h[1]||h[1]===h[2]||h[2]===h[0]))for(let M=0;M<3;M++){let m=(M+1)%3,f=h[M],_=h[m],p=fa[u[M]],R=fa[u[m]],E=`${f}_${_}`,b=`${_}_${f}`;b in d&&d[b]?(iu.dot(d[b].normal)<=s&&(g.push(p.x,p.y,p.z),g.push(R.x,R.y,R.z)),d[b]=null):E in d||(d[E]={index0:c[M],index1:c[m],normal:iu.clone()})}}for(let x in d)if(d[x]){let{index0:v,index1:y}=d[x];ua.fromBufferAttribute(a,v),ha.fromBufferAttribute(a,y),g.push(ua.x,ua.y,ua.z),g.push(ha.x,ha.y,ha.z)}this.setAttribute("position",new pt(g,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}},Ee=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Ht("Curve: .getPoint() not implemented.")}getPointAt(t,e){let i=this.getUtoTmapping(t);return this.getPoint(i,e)}getPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return e}getSpacedPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPointAt(i/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],i,r=this.getPoint(0),s=0;e.push(0);for(let o=1;o<=t;o++)i=this.getPoint(o/t),s+=i.distanceTo(r),e.push(s),r=i;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let i=this.getLengths(),r=0,s=i.length,o;e?o=e:o=t*i[s-1];let a=0,l=s-1,c;for(;a<=l;)if(r=Math.floor(a+(l-a)/2),c=i[r]-o,c<0)a=r+1;else if(c>0)l=r-1;else{l=r;break}if(r=l,i[r]===o)return r/(s-1);let u=i[r],d=i[r+1]-u,g=(o-u)/d;return(r+g)/(s-1)}getTangent(t,e){let r=t-1e-4,s=t+1e-4;r<0&&(r=0),s>1&&(s=1);let o=this.getPoint(r),a=this.getPoint(s),l=e||(o.isVector2?new et:new I);return l.copy(a).sub(o).normalize(),l}getTangentAt(t,e){let i=this.getUtoTmapping(t);return this.getTangent(i,e)}computeFrenetFrames(t,e=!1){let i=new I,r=[],s=[],o=[],a=new I,l=new ft;for(let g=0;g<=t;g++){let x=g/t;r[g]=this.getTangentAt(x,new I)}s[0]=new I,o[0]=new I;let c=Number.MAX_VALUE,u=Math.abs(r[0].x),h=Math.abs(r[0].y),d=Math.abs(r[0].z);u<=c&&(c=u,i.set(1,0,0)),h<=c&&(c=h,i.set(0,1,0)),d<=c&&i.set(0,0,1),a.crossVectors(r[0],i).normalize(),s[0].crossVectors(r[0],a),o[0].crossVectors(r[0],s[0]);for(let g=1;g<=t;g++){if(s[g]=s[g-1].clone(),o[g]=o[g-1].clone(),a.crossVectors(r[g-1],r[g]),a.length()>Number.EPSILON){a.normalize();let x=Math.acos(ht(r[g-1].dot(r[g]),-1,1));s[g].applyMatrix4(l.makeRotationAxis(a,x))}o[g].crossVectors(r[g],s[g])}if(e===!0){let g=Math.acos(ht(s[0].dot(s[t]),-1,1));g/=t,r[0].dot(a.crossVectors(s[0],s[t]))>0&&(g=-g);for(let x=1;x<=t;x++)s[x].applyMatrix4(l.makeRotationAxis(r[x],g*x)),o[x].crossVectors(r[x],s[x])}return{tangents:r,normals:s,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}},pr=class extends Ee{constructor(t=0,e=0,i=1,r=1,s=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=i,this.yRadius=r,this.aStartAngle=s,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(t,e=new et){let i=e,r=Math.PI*2,s=this.aEndAngle-this.aStartAngle,o=Math.abs(s)<Number.EPSILON;for(;s<0;)s+=r;for(;s>r;)s-=r;s<Number.EPSILON&&(o?s=0:s=r),this.aClockwise===!0&&!o&&(s===r?s=-r:s=s-r);let a=this.aStartAngle+t*s,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let u=Math.cos(this.aRotation),h=Math.sin(this.aRotation),d=l-this.aX,g=c-this.aY;l=d*u-g*h+this.aX,c=d*h+g*u+this.aY}return i.set(l,c)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},Ra=class extends pr{constructor(t,e,i,r,s,o){super(t,e,i,i,r,s,o),this.isArcCurve=!0,this.type="ArcCurve"}};function Yu(){let n=0,t=0,e=0,i=0;function r(s,o,a,l){n=s,t=a,e=-3*s+3*o-2*a-l,i=2*s-2*o+a+l}return{initCatmullRom:function(s,o,a,l,c){r(o,a,c*(a-s),c*(l-o))},initNonuniformCatmullRom:function(s,o,a,l,c,u,h){let d=(o-s)/c-(a-s)/(c+u)+(a-o)/u,g=(a-o)/u-(l-o)/(u+h)+(l-a)/h;d*=u,g*=u,r(o,a,d,g)},calc:function(s){let o=s*s,a=o*s;return n+t*s+e*o+i*a}}}var im=new I,rm=new I,ru=new Yu,su=new Yu,ou=new Yu,Ca=class extends Ee{constructor(t=[],e=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=i,this.tension=r}getPoint(t,e=new I){let i=e,r=this.points,s=r.length,o=(s-(this.closed?0:1))*t,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/s)+1)*s:l===0&&a===s-1&&(a=s-2,l=1);let c,u;this.closed||a>0?c=r[(a-1)%s]:(rm.subVectors(r[0],r[1]).add(r[0]),c=rm);let h=r[a%s],d=r[(a+1)%s];if(this.closed||a+2<s?u=r[(a+2)%s]:(im.subVectors(r[s-1],r[s-2]).add(r[s-1]),u=im),this.curveType==="centripetal"||this.curveType==="chordal"){let g=this.curveType==="chordal"?.5:.25,x=Math.pow(c.distanceToSquared(h),g),v=Math.pow(h.distanceToSquared(d),g),y=Math.pow(d.distanceToSquared(u),g);v<1e-4&&(v=1),x<1e-4&&(x=v),y<1e-4&&(y=v),ru.initNonuniformCatmullRom(c.x,h.x,d.x,u.x,x,v,y),su.initNonuniformCatmullRom(c.y,h.y,d.y,u.y,x,v,y),ou.initNonuniformCatmullRom(c.z,h.z,d.z,u.z,x,v,y)}else this.curveType==="catmullrom"&&(ru.initCatmullRom(c.x,h.x,d.x,u.x,this.tension),su.initCatmullRom(c.y,h.y,d.y,u.y,this.tension),ou.initCatmullRom(c.z,h.z,d.z,u.z,this.tension));return i.set(ru.calc(l),su.calc(l),ou.calc(l)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(r.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let r=this.points[e];t.points.push(r.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(new I().fromArray(r))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};function sm(n,t,e,i,r){let s=(i-t)*.5,o=(r-e)*.5,a=n*n,l=n*a;return(2*e-2*i+s+o)*l+(-3*e+3*i-2*s-o)*a+s*n+e}function $1(n,t){let e=1-n;return e*e*t}function q1(n,t){return 2*(1-n)*n*t}function Y1(n,t){return n*n*t}function Rs(n,t,e,i){return $1(n,t)+q1(n,e)+Y1(n,i)}function Z1(n,t){let e=1-n;return e*e*e*t}function J1(n,t){let e=1-n;return 3*e*e*n*t}function j1(n,t){return 3*(1-n)*n*n*t}function K1(n,t){return n*n*n*t}function Cs(n,t,e,i,r){return Z1(n,t)+J1(n,e)+j1(n,i)+K1(n,r)}var Ls=class extends Ee{constructor(t=new et,e=new et,i=new et,r=new et){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=i,this.v3=r}getPoint(t,e=new et){let i=e,r=this.v0,s=this.v1,o=this.v2,a=this.v3;return i.set(Cs(t,r.x,s.x,o.x,a.x),Cs(t,r.y,s.y,o.y,a.y)),i}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Ia=class extends Ee{constructor(t=new I,e=new I,i=new I,r=new I){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=i,this.v3=r}getPoint(t,e=new I){let i=e,r=this.v0,s=this.v1,o=this.v2,a=this.v3;return i.set(Cs(t,r.x,s.x,o.x,a.x),Cs(t,r.y,s.y,o.y,a.y),Cs(t,r.z,s.z,o.z,a.z)),i}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Ds=class extends Ee{constructor(t=new et,e=new et){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new et){let i=e;return t===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(t).add(this.v1)),i}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new et){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Pa=class extends Ee{constructor(t=new I,e=new I){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new I){let i=e;return t===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(t).add(this.v1)),i}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new I){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Us=class extends Ee{constructor(t=new et,e=new et,i=new et){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=i}getPoint(t,e=new et){let i=e,r=this.v0,s=this.v1,o=this.v2;return i.set(Rs(t,r.x,s.x,o.x),Rs(t,r.y,s.y,o.y)),i}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Na=class extends Ee{constructor(t=new I,e=new I,i=new I){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=i}getPoint(t,e=new I){let i=e,r=this.v0,s=this.v1,o=this.v2;return i.set(Rs(t,r.x,s.x,o.x),Rs(t,r.y,s.y,o.y),Rs(t,r.z,s.z,o.z)),i}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Bs=class extends Ee{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new et){let i=e,r=this.points,s=(r.length-1)*t,o=Math.floor(s),a=s-o,l=r[o===0?o:o-1],c=r[o],u=r[o>r.length-2?r.length-1:o+1],h=r[o>r.length-3?r.length-1:o+2];return i.set(sm(a,l.x,c.x,u.x,h.x),sm(a,l.y,c.y,u.y,h.y)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(r.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let r=this.points[e];t.points.push(r.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(new et().fromArray(r))}return this}},Au=Object.freeze({__proto__:null,ArcCurve:Ra,CatmullRomCurve3:Ca,CubicBezierCurve:Ls,CubicBezierCurve3:Ia,EllipseCurve:pr,LineCurve:Ds,LineCurve3:Pa,QuadraticBezierCurve:Us,QuadraticBezierCurve3:Na,SplineCurve:Bs}),La=class extends Ee{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(t){this.curves.push(t)}closePath(){let t=this.curves[0].getPoint(0),e=this.curves[this.curves.length-1].getPoint(1);if(!t.equals(e)){let i=t.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Au[i](e,t))}return this}getPoint(t,e){let i=t*this.getLength(),r=this.getCurveLengths(),s=0;for(;s<r.length;){if(r[s]>=i){let o=r[s]-i,a=this.curves[s],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,e)}s++}return null}getLength(){let t=this.getCurveLengths();return t[t.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let t=[],e=0;for(let i=0,r=this.curves.length;i<r;i++)e+=this.curves[i].getLength(),t.push(e);return this.cacheLengths=t,t}getSpacedPoints(t=40){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return this.autoClose&&e.push(e[0]),e}getPoints(t=12){let e=[],i;for(let r=0,s=this.curves;r<s.length;r++){let o=s[r],a=o.isEllipseCurve?t*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?t*o.points.length:t,l=o.getPoints(a);for(let c=0;c<l.length;c++){let u=l[c];i&&i.equals(u)||(e.push(u),i=u)}}return this.autoClose&&e.length>1&&!e[e.length-1].equals(e[0])&&e.push(e[0]),e}copy(t){super.copy(t),this.curves=[];for(let e=0,i=t.curves.length;e<i;e++){let r=t.curves[e];this.curves.push(r.clone())}return this.autoClose=t.autoClose,this}toJSON(){let t=super.toJSON();t.autoClose=this.autoClose,t.curves=[];for(let e=0,i=this.curves.length;e<i;e++){let r=this.curves[e];t.curves.push(r.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.autoClose=t.autoClose,this.curves=[];for(let e=0,i=t.curves.length;e<i;e++){let r=t.curves[e];this.curves.push(new Au[r.type]().fromJSON(r))}return this}},En=class extends La{constructor(t){super(),this.type="Path",this.currentPoint=new et,t&&this.setFromPoints(t)}setFromPoints(t){this.moveTo(t[0].x,t[0].y);for(let e=1,i=t.length;e<i;e++)this.lineTo(t[e].x,t[e].y);return this}moveTo(t,e){return this.currentPoint.set(t,e),this}lineTo(t,e){let i=new Ds(this.currentPoint.clone(),new et(t,e));return this.curves.push(i),this.currentPoint.set(t,e),this}quadraticCurveTo(t,e,i,r){let s=new Us(this.currentPoint.clone(),new et(t,e),new et(i,r));return this.curves.push(s),this.currentPoint.set(i,r),this}bezierCurveTo(t,e,i,r,s,o){let a=new Ls(this.currentPoint.clone(),new et(t,e),new et(i,r),new et(s,o));return this.curves.push(a),this.currentPoint.set(s,o),this}splineThru(t){let e=[this.currentPoint.clone()].concat(t),i=new Bs(e);return this.curves.push(i),this.currentPoint.copy(t[t.length-1]),this}arc(t,e,i,r,s,o){let a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(t+a,e+l,i,r,s,o),this}absarc(t,e,i,r,s,o){return this.absellipse(t,e,i,i,r,s,o),this}ellipse(t,e,i,r,s,o,a,l){let c=this.currentPoint.x,u=this.currentPoint.y;return this.absellipse(t+c,e+u,i,r,s,o,a,l),this}absellipse(t,e,i,r,s,o,a,l){let c=new pr(t,e,i,r,s,o,a,l);if(this.curves.length>0){let h=c.getPoint(0);h.equals(this.currentPoint)||this.lineTo(h.x,h.y)}this.curves.push(c);let u=c.getPoint(1);return this.currentPoint.copy(u),this}copy(t){return super.copy(t),this.currentPoint.copy(t.currentPoint),this}toJSON(){let t=super.toJSON();return t.currentPoint=this.currentPoint.toArray(),t}fromJSON(t){return super.fromJSON(t),this.currentPoint.fromArray(t.currentPoint),this}},Wn=class extends En{constructor(t){super(t),this.uuid=vi(),this.type="Shape",this.holes=[]}getPointsHoles(t){let e=[];for(let i=0,r=this.holes.length;i<r;i++)e[i]=this.holes[i].getPoints(t);return e}extractPoints(t){return{shape:this.getPoints(t),holes:this.getPointsHoles(t)}}copy(t){super.copy(t),this.holes=[];for(let e=0,i=t.holes.length;e<i;e++){let r=t.holes[e];this.holes.push(r.clone())}return this}toJSON(){let t=super.toJSON();t.uuid=this.uuid,t.holes=[];for(let e=0,i=this.holes.length;e<i;e++){let r=this.holes[e];t.holes.push(r.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.uuid=t.uuid,this.holes=[];for(let e=0,i=t.holes.length;e<i;e++){let r=t.holes[e];this.holes.push(new En().fromJSON(r))}return this}};function Q1(n,t,e=2){let i=t&&t.length,r=i?t[0]*e:n.length,s=Dm(n,0,r,e,!0),o=[];if(!s||s.next===s.prev)return o;let a,l,c;if(i&&(s=rb(n,t,s,e)),n.length>80*e){a=n[0],l=n[1];let u=a,h=l;for(let d=e;d<r;d+=e){let g=n[d],x=n[d+1];g<a&&(a=g),x<l&&(l=x),g>u&&(u=g),x>h&&(h=x)}c=Math.max(u-a,h-l),c=c!==0?32767/c:0}return Fs(s,o,e,a,l,c,0),o}function Dm(n,t,e,i,r){let s;if(r===mb(n,t,e,i)>0)for(let o=t;o<e;o+=i)s=om(o/i|0,n[o],n[o+1],s);else for(let o=e-i;o>=t;o-=i)s=om(o/i|0,n[o],n[o+1],s);return s&&mr(s,s.next)&&(ks(s),s=s.next),s}function yi(n,t){if(!n)return n;t||(t=n);let e=n,i;do if(i=!1,!e.steiner&&(mr(e,e.next)||Wt(e.prev,e,e.next)===0)){if(ks(e),e=t=e.prev,e===e.next)break;i=!0}else e=e.next;while(i||e!==t);return t}function Fs(n,t,e,i,r,s,o){if(!n)return;!o&&s&&lb(n,i,r,s);let a=n;for(;n.prev!==n.next;){let l=n.prev,c=n.next;if(s?eb(n,i,r,s):tb(n)){t.push(l.i,n.i,c.i),ks(n),n=c.next,a=c.next;continue}if(n=c,n===a){o?o===1?(n=nb(yi(n),t),Fs(n,t,e,i,r,s,2)):o===2&&ib(n,t,e,i,r,s):Fs(yi(n),t,e,i,r,s,1);break}}}function tb(n){let t=n.prev,e=n,i=n.next;if(Wt(t,e,i)>=0)return!1;let r=t.x,s=e.x,o=i.x,a=t.y,l=e.y,c=i.y,u=Math.min(r,s,o),h=Math.min(a,l,c),d=Math.max(r,s,o),g=Math.max(a,l,c),x=i.next;for(;x!==t;){if(x.x>=u&&x.x<=d&&x.y>=h&&x.y<=g&&As(r,a,s,l,o,c,x.x,x.y)&&Wt(x.prev,x,x.next)>=0)return!1;x=x.next}return!0}function eb(n,t,e,i){let r=n.prev,s=n,o=n.next;if(Wt(r,s,o)>=0)return!1;let a=r.x,l=s.x,c=o.x,u=r.y,h=s.y,d=o.y,g=Math.min(a,l,c),x=Math.min(u,h,d),v=Math.max(a,l,c),y=Math.max(u,h,d),w=Tu(g,x,t,e,i),M=Tu(v,y,t,e,i),m=n.prevZ,f=n.nextZ;for(;m&&m.z>=w&&f&&f.z<=M;){if(m.x>=g&&m.x<=v&&m.y>=x&&m.y<=y&&m!==r&&m!==o&&As(a,u,l,h,c,d,m.x,m.y)&&Wt(m.prev,m,m.next)>=0||(m=m.prevZ,f.x>=g&&f.x<=v&&f.y>=x&&f.y<=y&&f!==r&&f!==o&&As(a,u,l,h,c,d,f.x,f.y)&&Wt(f.prev,f,f.next)>=0))return!1;f=f.nextZ}for(;m&&m.z>=w;){if(m.x>=g&&m.x<=v&&m.y>=x&&m.y<=y&&m!==r&&m!==o&&As(a,u,l,h,c,d,m.x,m.y)&&Wt(m.prev,m,m.next)>=0)return!1;m=m.prevZ}for(;f&&f.z<=M;){if(f.x>=g&&f.x<=v&&f.y>=x&&f.y<=y&&f!==r&&f!==o&&As(a,u,l,h,c,d,f.x,f.y)&&Wt(f.prev,f,f.next)>=0)return!1;f=f.nextZ}return!0}function nb(n,t){let e=n;do{let i=e.prev,r=e.next.next;!mr(i,r)&&Bm(i,e,e.next,r)&&Os(i,r)&&Os(r,i)&&(t.push(i.i,e.i,r.i),ks(e),ks(e.next),e=n=r),e=e.next}while(e!==n);return yi(e)}function ib(n,t,e,i,r,s){let o=n;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&fb(o,a)){let l=Fm(o,a);o=yi(o,o.next),l=yi(l,l.next),Fs(o,t,e,i,r,s,0),Fs(l,t,e,i,r,s,0);return}a=a.next}o=o.next}while(o!==n)}function rb(n,t,e,i){let r=[];for(let s=0,o=t.length;s<o;s++){let a=t[s]*i,l=s<o-1?t[s+1]*i:n.length,c=Dm(n,a,l,i,!1);c===c.next&&(c.steiner=!0),r.push(hb(c))}r.sort(sb);for(let s=0;s<r.length;s++)e=ob(r[s],e);return e}function sb(n,t){let e=n.x-t.x;if(e===0&&(e=n.y-t.y,e===0)){let i=(n.next.y-n.y)/(n.next.x-n.x),r=(t.next.y-t.y)/(t.next.x-t.x);e=i-r}return e}function ob(n,t){let e=ab(n,t);if(!e)return t;let i=Fm(e,n);return yi(i,i.next),yi(e,e.next)}function ab(n,t){let e=t,i=n.x,r=n.y,s=-1/0,o;if(mr(n,e))return e;do{if(mr(n,e.next))return e.next;if(r<=e.y&&r>=e.next.y&&e.next.y!==e.y){let h=e.x+(r-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(h<=i&&h>s&&(s=h,o=e.x<e.next.x?e:e.next,h===i))return o}e=e.next}while(e!==t);if(!o)return null;let a=o,l=o.x,c=o.y,u=1/0;e=o;do{if(i>=e.x&&e.x>=l&&i!==e.x&&Um(r<c?i:s,r,l,c,r<c?s:i,r,e.x,e.y)){let h=Math.abs(r-e.y)/(i-e.x);Os(e,n)&&(h<u||h===u&&(e.x>o.x||e.x===o.x&&cb(o,e)))&&(o=e,u=h)}e=e.next}while(e!==a);return o}function cb(n,t){return Wt(n.prev,n,t.prev)<0&&Wt(t.next,n,n.next)<0}function lb(n,t,e,i){let r=n;do r.z===0&&(r.z=Tu(r.x,r.y,t,e,i)),r.prevZ=r.prev,r.nextZ=r.next,r=r.next;while(r!==n);r.prevZ.nextZ=null,r.prevZ=null,ub(r)}function ub(n){let t,e=1;do{let i=n,r;n=null;let s=null;for(t=0;i;){t++;let o=i,a=0;for(let c=0;c<e&&(a++,o=o.nextZ,!!o);c++);let l=e;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||i.z<=o.z)?(r=i,i=i.nextZ,a--):(r=o,o=o.nextZ,l--),s?s.nextZ=r:n=r,r.prevZ=s,s=r;i=o}s.nextZ=null,e*=2}while(t>1);return n}function Tu(n,t,e,i,r){return n=(n-e)*r|0,t=(t-i)*r|0,n=(n|n<<8)&16711935,n=(n|n<<4)&252645135,n=(n|n<<2)&858993459,n=(n|n<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,n|t<<1}function hb(n){let t=n,e=n;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==n);return e}function Um(n,t,e,i,r,s,o,a){return(r-o)*(t-a)>=(n-o)*(s-a)&&(n-o)*(i-a)>=(e-o)*(t-a)&&(e-o)*(s-a)>=(r-o)*(i-a)}function As(n,t,e,i,r,s,o,a){return!(n===o&&t===a)&&Um(n,t,e,i,r,s,o,a)}function fb(n,t){return n.next.i!==t.i&&n.prev.i!==t.i&&!db(n,t)&&(Os(n,t)&&Os(t,n)&&pb(n,t)&&(Wt(n.prev,n,t.prev)||Wt(n,t.prev,t))||mr(n,t)&&Wt(n.prev,n,n.next)>0&&Wt(t.prev,t,t.next)>0)}function Wt(n,t,e){return(t.y-n.y)*(e.x-t.x)-(t.x-n.x)*(e.y-t.y)}function mr(n,t){return n.x===t.x&&n.y===t.y}function Bm(n,t,e,i){let r=pa(Wt(n,t,e)),s=pa(Wt(n,t,i)),o=pa(Wt(e,i,n)),a=pa(Wt(e,i,t));return!!(r!==s&&o!==a||r===0&&da(n,e,t)||s===0&&da(n,i,t)||o===0&&da(e,n,i)||a===0&&da(e,t,i))}function da(n,t,e){return t.x<=Math.max(n.x,e.x)&&t.x>=Math.min(n.x,e.x)&&t.y<=Math.max(n.y,e.y)&&t.y>=Math.min(n.y,e.y)}function pa(n){return n>0?1:n<0?-1:0}function db(n,t){let e=n;do{if(e.i!==n.i&&e.next.i!==n.i&&e.i!==t.i&&e.next.i!==t.i&&Bm(e,e.next,n,t))return!0;e=e.next}while(e!==n);return!1}function Os(n,t){return Wt(n.prev,n,n.next)<0?Wt(n,t,n.next)>=0&&Wt(n,n.prev,t)>=0:Wt(n,t,n.prev)<0||Wt(n,n.next,t)<0}function pb(n,t){let e=n,i=!1,r=(n.x+t.x)/2,s=(n.y+t.y)/2;do e.y>s!=e.next.y>s&&e.next.y!==e.y&&r<(e.next.x-e.x)*(s-e.y)/(e.next.y-e.y)+e.x&&(i=!i),e=e.next;while(e!==n);return i}function Fm(n,t){let e=Ru(n.i,n.x,n.y),i=Ru(t.i,t.x,t.y),r=n.next,s=t.prev;return n.next=t,t.prev=n,e.next=r,r.prev=e,i.next=e,e.prev=i,s.next=i,i.prev=s,i}function om(n,t,e,i){let r=Ru(n,t,e);return i?(r.next=i.next,r.prev=i,i.next.prev=r,i.next=r):(r.prev=r,r.next=r),r}function ks(n){n.next.prev=n.prev,n.prev.next=n.next,n.prevZ&&(n.prevZ.nextZ=n.nextZ),n.nextZ&&(n.nextZ.prevZ=n.prevZ)}function Ru(n,t,e){return{i:n,x:t,y:e,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function mb(n,t,e,i){let r=0;for(let s=t,o=e-i;s<e;s+=i)r+=(n[o]-n[s])*(n[s+1]+n[o+1]),o=s;return r}var Cu=class{static triangulate(t,e,i=2){return Q1(t,e,i)}},se=class n{static area(t){let e=t.length,i=0;for(let r=e-1,s=0;s<e;r=s++)i+=t[r].x*t[s].y-t[s].x*t[r].y;return i*.5}static isClockWise(t){return n.area(t)<0}static triangulateShape(t,e){let i=[],r=[],s=[];am(t),cm(i,t);let o=t.length;e.forEach(am);for(let l=0;l<e.length;l++)r.push(o),o+=e[l].length,cm(i,e[l]);let a=Cu.triangulate(i,r);for(let l=0;l<a.length;l+=3)s.push(a.slice(l,l+3));return s}};function am(n){let t=n.length;t>2&&n[t-1].equals(n[0])&&n.pop()}function cm(n,t){for(let e=0;e<t.length;e++)n.push(t[e].x),n.push(t[e].y)}var Ae=class n extends gt{constructor(t=new Wn([new et(.5,.5),new et(-.5,.5),new et(-.5,-.5),new et(.5,-.5)]),e={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:t,options:e},t=Array.isArray(t)?t:[t];let i=this,r=[],s=[];for(let a=0,l=t.length;a<l;a++){let c=t[a];o(c)}this.setAttribute("position",new pt(r,3)),this.setAttribute("uv",new pt(s,2)),this.computeVertexNormals();function o(a){let l=[],c=e.curveSegments!==void 0?e.curveSegments:12,u=e.steps!==void 0?e.steps:1,h=e.depth!==void 0?e.depth:1,d=e.bevelEnabled!==void 0?e.bevelEnabled:!0,g=e.bevelThickness!==void 0?e.bevelThickness:.2,x=e.bevelSize!==void 0?e.bevelSize:g-.1,v=e.bevelOffset!==void 0?e.bevelOffset:0,y=e.bevelSegments!==void 0?e.bevelSegments:3,w=e.extrudePath,M=e.UVGenerator!==void 0?e.UVGenerator:gb,m,f=!1,_,p,R,E;if(w){m=w.getSpacedPoints(u),f=!0,d=!1;let k=w.isCatmullRomCurve3?w.closed:!1;_=w.computeFrenetFrames(u,k),p=new I,R=new I,E=new I}d||(y=0,g=0,x=0,v=0);let b=a.extractPoints(c),S=b.shape,A=b.holes;if(!se.isClockWise(S)){S=S.reverse();for(let k=0,z=A.length;k<z;k++){let O=A[k];se.isClockWise(O)&&(A[k]=O.reverse())}}function C(k){let O=10000000000000001e-36,V=k[0];for(let Z=1;Z<=k.length;Z++){let Y=Z%k.length,K=k[Y],ot=K.x-V.x,lt=K.y-V.y,ut=ot*ot+lt*lt,qt=Math.max(Math.abs(K.x),Math.abs(K.y),Math.abs(V.x),Math.abs(V.y)),yt=O*qt*qt;if(ut<=yt){k.splice(Y,1),Z--;continue}V=K}}C(S),A.forEach(C);let P=A.length,N=S;for(let k=0;k<P;k++){let z=A[k];S=S.concat(z)}function D(k,z,O){return z||kt("ExtrudeGeometry: vec does not exist"),k.clone().addScaledVector(z,O)}let U=S.length;function B(k,z,O){let V,Z,Y,K=k.x-z.x,ot=k.y-z.y,lt=O.x-k.x,ut=O.y-k.y,qt=K*K+ot*ot,yt=K*ut-ot*lt;if(Math.abs(yt)>Number.EPSILON){let mt=Math.sqrt(qt),Pt=Math.sqrt(lt*lt+ut*ut),Nt=z.x-ot/mt,Lt=z.y+K/mt,kc=O.x-ut/Pt,zc=O.y+lt/Pt,Wr=((kc-Nt)*ut-(zc-Lt)*lt)/(K*ut-ot*lt);V=Nt+K*Wr-k.x,Z=Lt+ot*Wr-k.y;let df=V*V+Z*Z;if(df<=2)return new et(V,Z);Y=Math.sqrt(df/2)}else{let mt=!1;K>Number.EPSILON?lt>Number.EPSILON&&(mt=!0):K<-Number.EPSILON?lt<-Number.EPSILON&&(mt=!0):Math.sign(ot)===Math.sign(ut)&&(mt=!0),mt?(V=-ot,Z=K,Y=Math.sqrt(qt)):(V=K,Z=ot,Y=Math.sqrt(qt/2))}return new et(V/Y,Z/Y)}let F=[];for(let k=0,z=N.length,O=z-1,V=k+1;k<z;k++,O++,V++)O===z&&(O=0),V===z&&(V=0),F[k]=B(N[k],N[O],N[V]);let $=[],W,H=F.concat();for(let k=0,z=P;k<z;k++){let O=A[k];W=[];for(let V=0,Z=O.length,Y=Z-1,K=V+1;V<Z;V++,Y++,K++)Y===Z&&(Y=0),K===Z&&(K=0),W[V]=B(O[V],O[Y],O[K]);$.push(W),H=H.concat(W)}let j;if(y===0)j=se.triangulateShape(N,A);else{let k=[],z=[];for(let O=0;O<y;O++){let V=O/y,Z=g*Math.cos(V*Math.PI/2),Y=x*Math.sin(V*Math.PI/2)+v;for(let K=0,ot=N.length;K<ot;K++){let lt=D(N[K],F[K],Y);G(lt.x,lt.y,-Z),V===0&&k.push(lt)}for(let K=0,ot=P;K<ot;K++){let lt=A[K];W=$[K];let ut=[];for(let qt=0,yt=lt.length;qt<yt;qt++){let mt=D(lt[qt],W[qt],Y);G(mt.x,mt.y,-Z),V===0&&ut.push(mt)}V===0&&z.push(ut)}}j=se.triangulateShape(k,z)}let st=j.length,q=x+v;for(let k=0;k<U;k++){let z=d?D(S[k],H[k],q):S[k];f?(R.copy(_.normals[0]).multiplyScalar(z.x),p.copy(_.binormals[0]).multiplyScalar(z.y),E.copy(m[0]).add(R).add(p),G(E.x,E.y,E.z)):G(z.x,z.y,0)}for(let k=1;k<=u;k++)for(let z=0;z<U;z++){let O=d?D(S[z],H[z],q):S[z];f?(R.copy(_.normals[k]).multiplyScalar(O.x),p.copy(_.binormals[k]).multiplyScalar(O.y),E.copy(m[k]).add(R).add(p),G(E.x,E.y,E.z)):G(O.x,O.y,h/u*k)}for(let k=y-1;k>=0;k--){let z=k/y,O=g*Math.cos(z*Math.PI/2),V=x*Math.sin(z*Math.PI/2)+v;for(let Z=0,Y=N.length;Z<Y;Z++){let K=D(N[Z],F[Z],V);G(K.x,K.y,h+O)}for(let Z=0,Y=A.length;Z<Y;Z++){let K=A[Z];W=$[Z];for(let ot=0,lt=K.length;ot<lt;ot++){let ut=D(K[ot],W[ot],V);f?G(ut.x,ut.y+m[u-1].y,m[u-1].x+O):G(ut.x,ut.y,h+O)}}}nt(),L();function nt(){let k=r.length/3;if(d){let z=0,O=U*z;for(let V=0;V<st;V++){let Z=j[V];X(Z[2]+O,Z[1]+O,Z[0]+O)}z=u+y*2,O=U*z;for(let V=0;V<st;V++){let Z=j[V];X(Z[0]+O,Z[1]+O,Z[2]+O)}}else{for(let z=0;z<st;z++){let O=j[z];X(O[2],O[1],O[0])}for(let z=0;z<st;z++){let O=j[z];X(O[0]+U*u,O[1]+U*u,O[2]+U*u)}}i.addGroup(k,r.length/3-k,0)}function L(){let k=r.length/3,z=0;it(N,z),z+=N.length;for(let O=0,V=A.length;O<V;O++){let Z=A[O];it(Z,z),z+=Z.length}i.addGroup(k,r.length/3-k,1)}function it(k,z){let O=k.length;for(;--O>=0;){let V=O,Z=O-1;Z<0&&(Z=k.length-1);for(let Y=0,K=u+y*2;Y<K;Y++){let ot=U*Y,lt=U*(Y+1),ut=z+V+ot,qt=z+Z+ot,yt=z+Z+lt,mt=z+V+lt;J(ut,qt,yt,mt)}}}function G(k,z,O){l.push(k),l.push(z),l.push(O)}function X(k,z,O){tt(k),tt(z),tt(O);let V=r.length/3,Z=M.generateTopUV(i,r,V-3,V-2,V-1);at(Z[0]),at(Z[1]),at(Z[2])}function J(k,z,O,V){tt(k),tt(z),tt(V),tt(z),tt(O),tt(V);let Z=r.length/3,Y=M.generateSideWallUV(i,r,Z-6,Z-3,Z-2,Z-1);at(Y[0]),at(Y[1]),at(Y[3]),at(Y[1]),at(Y[2]),at(Y[3])}function tt(k){r.push(l[k*3+0]),r.push(l[k*3+1]),r.push(l[k*3+2])}function at(k){s.push(k.x),s.push(k.y)}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON(),e=this.parameters.shapes,i=this.parameters.options;return xb(e,i,t)}static fromJSON(t,e){let i=[];for(let s=0,o=t.shapes.length;s<o;s++){let a=e[t.shapes[s]];i.push(a)}let r=t.options.extrudePath;return r!==void 0&&(t.options.extrudePath=new Au[r.type]().fromJSON(r)),new n(i,t.options)}},gb={generateTopUV:function(n,t,e,i,r){let s=t[e*3],o=t[e*3+1],a=t[i*3],l=t[i*3+1],c=t[r*3],u=t[r*3+1];return[new et(s,o),new et(a,l),new et(c,u)]},generateSideWallUV:function(n,t,e,i,r,s){let o=t[e*3],a=t[e*3+1],l=t[e*3+2],c=t[i*3],u=t[i*3+1],h=t[i*3+2],d=t[r*3],g=t[r*3+1],x=t[r*3+2],v=t[s*3],y=t[s*3+1],w=t[s*3+2];return Math.abs(a-u)<Math.abs(o-c)?[new et(o,1-l),new et(c,1-h),new et(d,1-x),new et(v,1-w)]:[new et(a,1-l),new et(u,1-h),new et(g,1-x),new et(y,1-w)]}};function xb(n,t,e){if(e.shapes=[],Array.isArray(n))for(let i=0,r=n.length;i<r;i++){let s=n[i];e.shapes.push(s.uuid)}else e.shapes.push(n.uuid);return e.options=Object.assign({},t),t.extrudePath!==void 0&&(e.options.extrudePath=t.extrudePath.toJSON()),e}var zs=class n extends gt{constructor(t=[new et(0,-.5),new et(.5,0),new et(0,.5)],e=12,i=0,r=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:e,phiStart:i,phiLength:r},e=Math.floor(e),r=ht(r,0,Math.PI*2);let s=[],o=[],a=[],l=[],c=[],u=1/e,h=new I,d=new et,g=new I,x=new I,v=new I,y=0,w=0;for(let M=0;M<=t.length-1;M++)switch(M){case 0:y=t[M+1].x-t[M].x,w=t[M+1].y-t[M].y,g.x=w*1,g.y=-y,g.z=w*0,v.copy(g),g.normalize(),l.push(g.x,g.y,g.z);break;case t.length-1:l.push(v.x,v.y,v.z);break;default:y=t[M+1].x-t[M].x,w=t[M+1].y-t[M].y,g.x=w*1,g.y=-y,g.z=w*0,x.copy(g),g.x+=v.x,g.y+=v.y,g.z+=v.z,g.normalize(),l.push(g.x,g.y,g.z),v.copy(x)}for(let M=0;M<=e;M++){let m=i+M*u*r,f=Math.sin(m),_=Math.cos(m);for(let p=0;p<=t.length-1;p++){h.x=t[p].x*f,h.y=t[p].y,h.z=t[p].x*_,o.push(h.x,h.y,h.z),d.x=M/e,d.y=p/(t.length-1),a.push(d.x,d.y);let R=l[3*p+0]*f,E=l[3*p+1],b=l[3*p+0]*_;c.push(R,E,b)}}for(let M=0;M<e;M++)for(let m=0;m<t.length-1;m++){let f=m+M*t.length,_=f,p=f+t.length,R=f+t.length+1,E=f+1;s.push(_,p,E),s.push(R,E,p)}this.setIndex(s),this.setAttribute("position",new pt(o,3)),this.setAttribute("uv",new pt(a,2)),this.setAttribute("normal",new pt(c,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.points,t.segments,t.phiStart,t.phiLength)}};function Om(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let r=n[e][i];if(lm(r))r.isRenderTargetTexture?(Ht("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=r.clone();else if(Array.isArray(r))if(lm(r[0])){let s=[];for(let o=0,a=r.length;o<a;o++)s[o]=r[o].clone();t[e][i]=s}else t[e][i]=r.slice();else t[e][i]=r}}return t}function ue(n){let t={};for(let e=0;e<n.length;e++){let i=Om(n[e]);for(let r in i)t[r]=i[r]}return t}function lm(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}var Vs=class extends hr{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new zt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new zt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Cm,this.normalScale=new et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new gi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};function nr(n,t){return!n||n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function au(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var Xn=class{constructor(t,e,i,r){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,r=e[i],s=e[i-1];t:{e:{let o;n:{i:if(!(t<r)){for(let a=i+2;;){if(r===void 0){if(t<s)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(s=r,r=e[++i],t<r)break e}o=e.length;break n}if(!(t>=s)){let a=e[1];t<a&&(i=2,s=a);for(let l=i-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(r=s,s=e[--i-1],t>=s)break e}o=i,i=0;break n}break t}for(;i<o;){let a=i+o>>>1;t<e[a]?o=a:i=a+1}if(r=e[i],s=e[i-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,s,r)}return this.interpolate_(i,s,t,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,r=this.valueSize,s=t*r;for(let o=0;o!==r;++o)e[o]=i[s+o];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Da=class extends Xn{constructor(t,e,i,r){super(t,e,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:yu,endingEnd:yu}}intervalChanged_(t,e,i){let r=this.parameterPositions,s=t-2,o=t+1,a=r[s],l=r[o];if(a===void 0)switch(this.getSettings_().endingStart){case vu:s=t,a=2*e-i;break;case bu:s=r.length-2,a=e+r[s]-r[s+1];break;default:s=t,a=i}if(l===void 0)switch(this.getSettings_().endingEnd){case vu:o=t,l=2*i-e;break;case bu:o=1,l=i+r[1]-r[0];break;default:o=t-1,l=e}let c=(i-e)*.5,u=this.valueSize;this._weightPrev=c/(e-a),this._weightNext=c/(l-i),this._offsetPrev=s*u,this._offsetNext=o*u}interpolate_(t,e,i,r){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,u=this._offsetPrev,h=this._offsetNext,d=this._weightPrev,g=this._weightNext,x=(i-e)/(r-e),v=x*x,y=v*x,w=-d*y+2*d*v-d*x,M=(1+d)*y+(-1.5-2*d)*v+(-.5+d)*x+1,m=(-1-g)*y+(1.5+g)*v+.5*x,f=g*y-g*v;for(let _=0;_!==a;++_)s[_]=w*o[u+_]+M*o[c+_]+m*o[l+_]+f*o[h+_];return s}},Ua=class extends Xn{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,u=(i-e)/(r-e),h=1-u;for(let d=0;d!==a;++d)s[d]=o[c+d]*h+o[l+d]*u;return s}},Ba=class extends Xn{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t){return this.copySampleValue_(t-1)}},Fa=class extends Xn{interpolate_(t,e,i,r){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,u=this.inTangents,h=this.outTangents;if(!u||!h){let x=(i-e)/(r-e),v=1-x;for(let y=0;y!==a;++y)s[y]=o[c+y]*v+o[l+y]*x;return s}let d=a*2,g=t-1;for(let x=0;x!==a;++x){let v=o[c+x],y=o[l+x],w=g*d+x*2,M=h[w],m=h[w+1],f=t*d+x*2,_=u[f],p=u[f+1],R=yb(i,e,M,_,r);s[x]=km(R,v,m,p,y)}return s}};function km(n,t,e,i,r){let s=1-n;return s*s*s*t+3*s*s*n*e+3*s*n*n*i+n*n*n*r}function _b(n,t,e,i,r){let s=1-n;return 3*s*s*(e-t)+6*s*n*(i-e)+3*n*n*(r-i)}function yb(n,t,e,i,r){let s=(n-t)/(r-t);for(let o=0;o<8;o++){let a=km(s,t,e,i,r)-n;if(Math.abs(a)<1e-10)break;let l=_b(s,t,e,i,r);if(Math.abs(l)<1e-10)break;s=Math.max(0,Math.min(1,s-a/l))}return s}var Te=class{constructor(t,e,i,r){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=nr(e,this.TimeBufferType),this.values=nr(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:nr(t.times,Array),values:nr(t.values,Array)};let r=t.getInterpolation();r!==t.DefaultInterpolation&&(i.interpolation=r),au(t.settings)&&(i.settings={inTangents:nr(t.settings.inTangents,Array),outTangents:nr(t.settings.outTangents,Array)})}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new Ba(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Ua(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Da(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Fa(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Is:e=this.InterpolantFactoryMethodDiscrete;break;case va:e=this.InterpolantFactoryMethodLinear;break;case ga:e=this.InterpolantFactoryMethodSmooth;break;case _u:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return Ht("KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Is;case this.InterpolantFactoryMethodLinear:return va;case this.InterpolantFactoryMethodSmooth:return ga;case this.InterpolantFactoryMethodBezier:return _u}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]*=t;au(this.settings)&&(um(this.settings.inTangents,t),um(this.settings.outTangents,t))}return this}trim(t,e){let i=this.times,r=i.length,s=0,o=r-1;for(;s!==r&&i[s]<t;)++s;for(;o!==-1&&i[o]>e;)--o;if(++o,s!==0||o!==r){s>=o&&(o=Math.max(o,1),s=o-1);let a=this.getValueSize();this.times=i.slice(s,o),this.values=this.values.slice(s*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(kt("KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,r=this.values,s=i.length;s===0&&(kt("KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==s;a++){let l=i[a];if(typeof l=="number"&&isNaN(l)){kt("KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(o!==null&&o>l){kt("KeyframeTrack: Out of order keys.",this,a,l,o),t=!1;break}o=l}if(r!==void 0&&f1(r))for(let a=0,l=r.length;a!==l;++a){let c=r[a];if(isNaN(c)){kt("KeyframeTrack: Value is not a valid number.",this,a,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===ga,s=t.length-1,o=1;for(let a=1;a<s;++a){let l=!1,c=t[a],u=t[a+1];if(c!==u&&(a!==1||c!==t[0]))if(r)l=!0;else{let h=a*i,d=h-i,g=h+i;for(let x=0;x!==i;++x){let v=e[h+x];if(v!==e[d+x]||v!==e[g+x]){l=!0;break}}}if(l){if(a!==o){t[o]=t[a];let h=a*i,d=o*i;for(let g=0;g!==i;++g)e[d+g]=e[h+g]}++o}}if(s>0){t[o]=t[s];for(let a=s*i,l=o*i,c=0;c!==i;++c)e[l+c]=e[a+c];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,r=new i(this.name,t,e);return r.createInterpolant=this.createInterpolant,au(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function um(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]*=t}Te.prototype.ValueTypeName="";Te.prototype.TimeBufferType=Float32Array;Te.prototype.ValueBufferType=Float32Array;Te.prototype.DefaultInterpolation=va;var $n=class extends Te{constructor(t,e,i){super(t,e,i)}};$n.prototype.ValueTypeName="bool";$n.prototype.ValueBufferType=Array;$n.prototype.DefaultInterpolation=Is;$n.prototype.InterpolantFactoryMethodLinear=void 0;$n.prototype.InterpolantFactoryMethodSmooth=void 0;var Oa=class extends Te{constructor(t,e,i,r){super(t,e,i,r)}};Oa.prototype.ValueTypeName="color";var ka=class extends Te{constructor(t,e,i,r){super(t,e,i,r)}};ka.prototype.ValueTypeName="number";var za=class extends Xn{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(i-e)/(r-e),c=t*a;for(let u=c+a;c!==u;c+=4)Jt.slerpFlat(s,0,o,c-a,o,c,l);return s}},Hs=class extends Te{constructor(t,e,i,r){super(t,e,i,r)}InterpolantFactoryMethodLinear(t){return new za(this.times,this.values,this.getValueSize(),t)}};Hs.prototype.ValueTypeName="quaternion";Hs.prototype.InterpolantFactoryMethodSmooth=void 0;var qn=class extends Te{constructor(t,e,i){super(t,e,i)}};qn.prototype.ValueTypeName="string";qn.prototype.ValueBufferType=Array;qn.prototype.DefaultInterpolation=Is;qn.prototype.InterpolantFactoryMethodLinear=void 0;qn.prototype.InterpolantFactoryMethodSmooth=void 0;var Va=class extends Te{constructor(t,e,i,r){super(t,e,i,r)}};Va.prototype.ValueTypeName="vector";var Ha=class{constructor(t,e,i){let r=this,s=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this._abortController=null,this.itemStart=function(u){a++,s===!1&&r.onStart!==void 0&&r.onStart(u,o,a),s=!0},this.itemEnd=function(u){o++,r.onProgress!==void 0&&r.onProgress(u,o,a),o===a&&(s=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(u){r.onError!==void 0&&r.onError(u)},this.resolveURL=function(u){return u=u.normalize("NFC"),l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,h){return c.push(u,h),this},this.removeHandler=function(u){let h=c.indexOf(u);return h!==-1&&c.splice(h,2),this},this.getHandler=function(u){for(let h=0,d=c.length;h<d;h+=2){let g=c[h],x=c[h+1];if(g.global&&(g.lastIndex=0),g.test(u))return x}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},zm=new Ha,Ga=class{constructor(t){this.manager=t!==void 0?t:zm,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let i=this;return new Promise(function(r,s){i.load(t,r,e,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};Ga.DEFAULT_MATERIAL_NAME="__DEFAULT";var Zu="\\[\\]\\.:\\/",vb=new RegExp("["+Zu+"]","g"),Ju="[^"+Zu+"]",bb="[^"+Zu.replace("\\.","")+"]",Mb=/((?:WC+[\/:])*)/.source.replace("WC",Ju),wb=/(WCOD+)?/.source.replace("WCOD",bb),Sb=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ju),Eb=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ju),Ab=new RegExp("^"+Mb+wb+Sb+Eb+"$"),Tb=["material","materials","bones","map"],Iu=class{constructor(t,e,i){let r=i||Ot.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,r)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,s=i.length;r!==s;++r)i[r].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Ot=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(vb,"")}static parseTrackName(t){let e=Ab.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let s=i.nodeName.substring(r+1);Tb.indexOf(s)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=s)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(s){for(let o=0;o<s.length;o++){let a=s[o];if(a.name===e||a.uuid===e)return a;let l=i(a.children);if(l)return l}return null},r=i(t.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)t[e++]=i[r]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,r=e.propertyName,s=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Ht("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let c=e.objectIndex;switch(i){case"materials":if(!t.material){kt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){kt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){kt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let u=0;u<t.length;u++)if(t[u].name===c){c=u;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){kt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){kt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){kt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(c!==void 0){if(t[c]===void 0){kt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let o=t[r];if(o===void 0){let c=e.nodeName;kt("PropertyBinding: Trying to update property for track: "+c+"."+r+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(s!==void 0){if(r==="morphTargetInfluences"){if(!t.geometry){kt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){kt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[s]!==void 0&&(s=t.morphTargetDictionary[s])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=s}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=r;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ot.Composite=Iu;Ot.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Ot.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Ot.prototype.GetterByBindingType=[Ot.prototype._getValue_direct,Ot.prototype._getValue_array,Ot.prototype._getValue_arrayElement,Ot.prototype._getValue_toArray];Ot.prototype.SetterByBindingTypeAndVersioning=[[Ot.prototype._setValue_direct,Ot.prototype._setValue_direct_setNeedsUpdate,Ot.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ot.prototype._setValue_array,Ot.prototype._setValue_array_setNeedsUpdate,Ot.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ot.prototype._setValue_arrayElement,Ot.prototype._setValue_arrayElement_setNeedsUpdate,Ot.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ot.prototype._setValue_fromArray,Ot.prototype._setValue_fromArray_setNeedsUpdate,Ot.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var PA=new Float32Array(1);var hm=new ft,Gs=class{constructor(t,e,i=0,r=1/0){this.ray=new ge(t,e),this.near=i,this.far=r,this.camera=null,this.layers=new Ps,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,e.projectionMatrix.elements[14]).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):kt("Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return hm.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(hm),this}intersectObject(t,e=!0,i=[]){return Pu(t,this,i,e),i.sort(fm),i}intersectObjects(t,e=!0,i=[]){for(let r=0,s=t.length;r<s;r++)Pu(t[r],this,i,e);return i.sort(fm),i}};function fm(n,t){return n.distance-t.distance}function Pu(n,t,e,i){let r=!0;if(n.layers.test(t.layers)&&n.raycast(t,e)===!1&&(r=!1),r===!0&&i===!0){let s=n.children;for(let o=0,a=s.length;o<a;o++)Pu(s[o],t,e,!0)}}var eh=class eh{constructor(t,e,i,r){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let i=0;i<4;i++)this.elements[i]=t[i+e];return this}set(t,e,i,r){let s=this.elements;return s[0]=t,s[2]=e,s[1]=i,s[3]=r,this}};eh.prototype.isMatrix2=!0;var Nu=eh;var dm=new I,ma=new I,ir=new I,rr=new I,cu=new I,Rb=new I,Cb=new I,It=class{constructor(t=new I,e=new I){this.start=t,this.end=e}set(t,e){return this.start.copy(t),this.end.copy(e),this}copy(t){return this.start.copy(t.start),this.end.copy(t.end),this}getCenter(t){return t.addVectors(this.start,this.end).multiplyScalar(.5)}delta(t){return t.subVectors(this.end,this.start)}distanceSq(){return this.start.distanceToSquared(this.end)}distance(){return this.start.distanceTo(this.end)}at(t,e){return this.delta(e).multiplyScalar(t).add(this.start)}closestPointToPointParameter(t,e){dm.subVectors(t,this.start),ma.subVectors(this.end,this.start);let i=ma.dot(ma);if(i===0)return 0;let s=ma.dot(dm)/i;return e&&(s=ht(s,0,1)),s}closestPointToPoint(t,e,i){let r=this.closestPointToPointParameter(t,e);return this.delta(i).multiplyScalar(r).add(this.start)}distanceSqToLine3(t,e=Rb,i=Cb){let r=10000000000000001e-32,s,o,a=this.start,l=t.start,c=this.end,u=t.end;ir.subVectors(c,a),rr.subVectors(u,l),cu.subVectors(a,l);let h=ir.dot(ir),d=rr.dot(rr),g=rr.dot(cu);if(h<=r&&d<=r)return e.copy(a),i.copy(l),e.sub(i),e.dot(e);if(h<=r)s=0,o=g/d,o=ht(o,0,1);else{let x=ir.dot(cu);if(d<=r)o=0,s=ht(-x/h,0,1);else{let v=ir.dot(rr),y=h*d-v*v;y!==0?s=ht((v*g-x*d)/y,0,1):s=0,o=(v*s+g)/d,o<0?(o=0,s=ht(-x/h,0,1)):o>1&&(o=1,s=ht((v-x)/h,0,1))}}return e.copy(a).addScaledVector(ir,s),i.copy(l).addScaledVector(rr,o),e.distanceToSquared(i)}applyMatrix4(t){return this.start.applyMatrix4(t),this.end.applyMatrix4(t),this}equals(t){return t.start.equals(this.start)&&t.end.equals(this.end)}clone(){return new this.constructor().copy(this)}};var Ws=class extends xi{constructor(t=1){let e=[0,0,0,t,0,0,0,0,0,0,t,0,0,0,0,0,0,t],i=[1,0,0,1,.6,0,0,1,0,.6,1,0,0,0,1,0,.6,1],r=new gt;r.setAttribute("position",new pt(e,3)),r.setAttribute("color",new pt(i,3));let s=new ln({vertexColors:!0,toneMapped:!1});super(r,s),this.type="AxesHelper"}setColors(t,e,i){let r=new zt,s=this.geometry.attributes.color.array;return r.set(t),r.toArray(s,0),r.toArray(s,3),r.set(e),r.toArray(s,6),r.toArray(s,9),r.set(i),r.toArray(s,12),r.toArray(s,15),this.geometry.attributes.color.needsUpdate=!0,this}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"186"}}));typeof window<"u"&&(window.__THREE__?Ht("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="186");var Bb=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Fb=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Ob=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,kb=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,zb=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Vb=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Hb=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Gb=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Wb=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,Xb=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,$b=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,qb=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Yb=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Zb=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Jb=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,jb=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Kb=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Qb=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,tM=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,eM=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,nM=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,iM=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,rM=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,sM=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,oM=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,aM=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,cM=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,lM=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,uM=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,hM=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,fM="gl_FragColor = linearToOutputTexel( gl_FragColor );",dM=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,pM=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,mM=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
#endif`,gM=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,xM=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,_M=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,yM=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,vM=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,bM=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,MM=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,wM=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,SM=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,EM=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,AM=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,TM=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,RM=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureCubeUV( envMap, envMapRotation * retroVec, roughness );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_CUBE_UV
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,CM=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,IM=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,PM=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,NM=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,LM=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,DM=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,UM=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#ifdef USE_LIGHT_PROBES_GRID
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		irradiance += getLightProbeGridIrradiance( probeWorldPos, probeWorldNormal );
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,BM=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,FM=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,OM=`#ifdef USE_LIGHT_PROBES_GRID
uniform highp sampler3D probesSH;
uniform vec3 probesMin;
uniform vec3 probesMax;
uniform vec3 probesResolution;
vec3 getLightProbeGridIrradiance( vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 resMinusOne = res - 1.0;
	vec3 probeSpacing = gridRange / resMinusOne;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.0, 1.0 );
	uvw = uvw * resMinusOne / res + 0.5 / res;
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,kM=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,zM=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,VM=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,HM=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,GM=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,WM=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,XM=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,$M=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,qM=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,YM=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,ZM=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,JM=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,jM=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,KM=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,QM=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,tw=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,ew=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,nw=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,iw=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,rw=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,sw=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,ow=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,aw=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,cw=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,lw=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,uw=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,hw=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,fw=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,dw=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,pw=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,mw=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,gw=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,xw=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,_w=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,yw=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,vw=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,bw=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Mw=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,ww=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Sw=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Ew=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Aw=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Tw=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Rw=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Cw=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Iw=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Pw=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Nw=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Lw=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Dw=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Uw=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Bw=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Fw=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ow=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,kw=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,zw=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Vw=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Hw=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Gw=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Ww=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Xw=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,$w=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,qw=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Yw=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Zw=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Jw=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,jw=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Kw=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Qw=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,tS=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,eS=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,nS=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,iS=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,rS=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,sS=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,oS=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,aS=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,cS=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,lS=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,uS=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,hS=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,fS=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,dS=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,pS=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,mS=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,xt={alphahash_fragment:Bb,alphahash_pars_fragment:Fb,alphamap_fragment:Ob,alphamap_pars_fragment:kb,alphatest_fragment:zb,alphatest_pars_fragment:Vb,aomap_fragment:Hb,aomap_pars_fragment:Gb,batching_pars_vertex:Wb,batching_vertex:Xb,begin_vertex:$b,beginnormal_vertex:qb,bsdfs:Yb,iridescence_fragment:Zb,bumpmap_pars_fragment:Jb,clipping_planes_fragment:jb,clipping_planes_pars_fragment:Kb,clipping_planes_pars_vertex:Qb,clipping_planes_vertex:tM,color_fragment:eM,color_pars_fragment:nM,color_pars_vertex:iM,color_vertex:rM,common:sM,cube_uv_reflection_fragment:oM,defaultnormal_vertex:aM,displacementmap_pars_vertex:cM,displacementmap_vertex:lM,emissivemap_fragment:uM,emissivemap_pars_fragment:hM,colorspace_fragment:fM,colorspace_pars_fragment:dM,envmap_fragment:pM,envmap_common_pars_fragment:mM,envmap_pars_fragment:gM,envmap_pars_vertex:xM,envmap_physical_pars_fragment:RM,envmap_vertex:_M,fog_vertex:yM,fog_pars_vertex:vM,fog_fragment:bM,fog_pars_fragment:MM,gradientmap_pars_fragment:wM,lightmap_pars_fragment:SM,lights_lambert_fragment:EM,lights_lambert_pars_fragment:AM,lights_pars_begin:TM,lights_toon_fragment:CM,lights_toon_pars_fragment:IM,lights_phong_fragment:PM,lights_phong_pars_fragment:NM,lights_physical_fragment:LM,lights_physical_pars_fragment:DM,lights_fragment_begin:UM,lights_fragment_maps:BM,lights_fragment_end:FM,lightprobes_pars_fragment:OM,logdepthbuf_fragment:kM,logdepthbuf_pars_fragment:zM,logdepthbuf_pars_vertex:VM,logdepthbuf_vertex:HM,map_fragment:GM,map_pars_fragment:WM,map_particle_fragment:XM,map_particle_pars_fragment:$M,metalnessmap_fragment:qM,metalnessmap_pars_fragment:YM,morphinstance_vertex:ZM,morphcolor_vertex:JM,morphnormal_vertex:jM,morphtarget_pars_vertex:KM,morphtarget_vertex:QM,normal_fragment_begin:tw,normal_fragment_maps:ew,normal_pars_fragment:nw,normal_pars_vertex:iw,normal_vertex:rw,normalmap_pars_fragment:sw,clearcoat_normal_fragment_begin:ow,clearcoat_normal_fragment_maps:aw,clearcoat_pars_fragment:cw,iridescence_pars_fragment:lw,opaque_fragment:uw,packing:hw,premultiplied_alpha_fragment:fw,project_vertex:dw,dithering_fragment:pw,dithering_pars_fragment:mw,roughnessmap_fragment:gw,roughnessmap_pars_fragment:xw,shadowmap_pars_fragment:_w,shadowmap_pars_vertex:yw,shadowmap_vertex:vw,shadowmask_pars_fragment:bw,skinbase_vertex:Mw,skinning_pars_vertex:ww,skinning_vertex:Sw,skinnormal_vertex:Ew,specularmap_fragment:Aw,specularmap_pars_fragment:Tw,tonemapping_fragment:Rw,tonemapping_pars_fragment:Cw,transmission_fragment:Iw,transmission_pars_fragment:Pw,uv_pars_fragment:Nw,uv_pars_vertex:Lw,uv_vertex:Dw,worldpos_vertex:Uw,background_vert:Bw,background_frag:Fw,backgroundCube_vert:Ow,backgroundCube_frag:kw,cube_vert:zw,cube_frag:Vw,depth_vert:Hw,depth_frag:Gw,distance_vert:Ww,distance_frag:Xw,equirect_vert:$w,equirect_frag:qw,linedashed_vert:Yw,linedashed_frag:Zw,meshbasic_vert:Jw,meshbasic_frag:jw,meshlambert_vert:Kw,meshlambert_frag:Qw,meshmatcap_vert:tS,meshmatcap_frag:eS,meshnormal_vert:nS,meshnormal_frag:iS,meshphong_vert:rS,meshphong_frag:sS,meshphysical_vert:oS,meshphysical_frag:aS,meshtoon_vert:cS,meshtoon_frag:lS,points_vert:uS,points_frag:hS,shadow_vert:fS,shadow_frag:dS,sprite_vert:pS,sprite_frag:mS},ct={common:{diffuse:{value:new zt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new dt},alphaMap:{value:null},alphaMapTransform:{value:new dt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new dt}},envmap:{envMap:{value:null},envMapRotation:{value:new dt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new dt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new dt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new dt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new dt},normalScale:{value:new et(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new dt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new dt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new dt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new dt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new zt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new I},probesMax:{value:new I},probesResolution:{value:new I}},points:{diffuse:{value:new zt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new dt},alphaTest:{value:0},uvTransform:{value:new dt}},sprite:{diffuse:{value:new zt(16777215)},opacity:{value:1},center:{value:new et(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new dt},alphaMap:{value:null},alphaMapTransform:{value:new dt},alphaTest:{value:0}}},Vm={basic:{uniforms:ue([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.fog]),vertexShader:xt.meshbasic_vert,fragmentShader:xt.meshbasic_frag},lambert:{uniforms:ue([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,ct.lights,{emissive:{value:new zt(0)},envMapIntensity:{value:1}}]),vertexShader:xt.meshlambert_vert,fragmentShader:xt.meshlambert_frag},phong:{uniforms:ue([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,ct.lights,{emissive:{value:new zt(0)},specular:{value:new zt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:xt.meshphong_vert,fragmentShader:xt.meshphong_frag},standard:{uniforms:ue([ct.common,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.roughnessmap,ct.metalnessmap,ct.fog,ct.lights,{emissive:{value:new zt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:xt.meshphysical_vert,fragmentShader:xt.meshphysical_frag},toon:{uniforms:ue([ct.common,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.gradientmap,ct.fog,ct.lights,{emissive:{value:new zt(0)}}]),vertexShader:xt.meshtoon_vert,fragmentShader:xt.meshtoon_frag},matcap:{uniforms:ue([ct.common,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,{matcap:{value:null}}]),vertexShader:xt.meshmatcap_vert,fragmentShader:xt.meshmatcap_frag},points:{uniforms:ue([ct.points,ct.fog]),vertexShader:xt.points_vert,fragmentShader:xt.points_frag},dashed:{uniforms:ue([ct.common,ct.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:xt.linedashed_vert,fragmentShader:xt.linedashed_frag},depth:{uniforms:ue([ct.common,ct.displacementmap]),vertexShader:xt.depth_vert,fragmentShader:xt.depth_frag},normal:{uniforms:ue([ct.common,ct.bumpmap,ct.normalmap,ct.displacementmap,{opacity:{value:1}}]),vertexShader:xt.meshnormal_vert,fragmentShader:xt.meshnormal_frag},sprite:{uniforms:ue([ct.sprite,ct.fog]),vertexShader:xt.sprite_vert,fragmentShader:xt.sprite_frag},background:{uniforms:{uvTransform:{value:new dt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:xt.background_vert,fragmentShader:xt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new dt}},vertexShader:xt.backgroundCube_vert,fragmentShader:xt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:xt.cube_vert,fragmentShader:xt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:xt.equirect_vert,fragmentShader:xt.equirect_frag},distance:{uniforms:ue([ct.common,ct.displacementmap,{referencePosition:{value:new I},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:xt.distance_vert,fragmentShader:xt.distance_frag},shadow:{uniforms:ue([ct.lights,ct.fog,{color:{value:new zt(0)},opacity:{value:1}}]),vertexShader:xt.shadow_vert,fragmentShader:xt.shadow_frag}};Vm.physical={uniforms:ue([Vm.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new dt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new dt},clearcoatNormalScale:{value:new et(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new dt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new dt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new dt},sheen:{value:0},sheenColor:{value:new zt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new dt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new dt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new dt},transmissionSamplerSize:{value:new et},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new dt},attenuationDistance:{value:0},attenuationColor:{value:new zt(0)},specularColor:{value:new zt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new dt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new dt},anisotropyVector:{value:new et},anisotropyMap:{value:null},anisotropyMapTransform:{value:new dt}}]),vertexShader:xt.meshphysical_vert,fragmentShader:xt.meshphysical_frag};var gS=new dt;gS.set(-1,0,0,0,1,0,0,0,1);var aP={[Du]:"LINEAR_TONE_MAPPING",[Uu]:"REINHARD_TONE_MAPPING",[Bu]:"CINEON_TONE_MAPPING",[Fu]:"ACES_FILMIC_TONE_MAPPING",[ku]:"AGX_TONE_MAPPING",[zu]:"NEUTRAL_TONE_MAPPING",[Ou]:"CUSTOM_TONE_MAPPING"};var cP=new Float32Array(16),lP=new Float32Array(9),uP=new Float32Array(4);var hP={[Du]:"Linear",[Uu]:"Reinhard",[Bu]:"Cineon",[Fu]:"ACESFilmic",[ku]:"AgX",[zu]:"Neutral",[Ou]:"Custom"};var fP={[pm]:"SHADOWMAP_TYPE_PCF",[mm]:"SHADOWMAP_TYPE_VSM"};var dP={[Mm]:"ENVMAP_TYPE_CUBE",[Hu]:"ENVMAP_TYPE_CUBE",[wm]:"ENVMAP_TYPE_CUBE_UV"};var pP={[Hu]:"ENVMAP_MODE_REFRACTION"};var mP={[Lu]:"ENVMAP_BLENDING_MULTIPLY",[vm]:"ENVMAP_BLENDING_MIX",[bm]:"ENVMAP_BLENDING_ADD"};var xS=new dt;xS.set(-1,0,0,0,1,0,0,0,1);var gP=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var xr=Math.pow(2,-24),Xs=Symbol("SKIP_GENERATION"),$a={strategy:0,maxDepth:40,maxLeafSize:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0,range:null,[Xs]:!1};function Dt(n,t,e){return e.min.x=t[n],e.min.y=t[n+1],e.min.z=t[n+2],e.max.x=t[n+3],e.max.y=t[n+4],e.max.z=t[n+5],e}function ih(n){let t=-1,e=-1/0;for(let i=0;i<3;i++){let r=n[i+3]-n[i];r>e&&(e=r,t=i)}return t}function rh(n,t){t.set(n)}function sh(n,t,e){let i,r;for(let s=0;s<3;s++){let o=s+3;i=n[s],r=t[s],e[s]=i<r?i:r,i=n[o],r=t[o],e[o]=i>r?i:r}}function $s(n,t,e){for(let i=0;i<3;i++){let r=t[n+2*i],s=t[n+2*i+1],o=r-s,a=r+s;o<e[i]&&(e[i]=o),a>e[i+3]&&(e[i+3]=a)}}function _r(n){let t=n[3]-n[0],e=n[4]-n[1],i=n[5]-n[2];return 2*(t*e+e*i+i*t)}function St(n,t){return t[n+15]===65535}function Ut(n,t){return t[n+6]}function Ft(n,t){return t[n+14]}function Rt(n){return n+8}function Ct(n,t){let e=t[n+6];return n+e*8}function yr(n,t){return t[n+7]}function qa(n,t,e,i,r){let s=1/0,o=1/0,a=1/0,l=-1/0,c=-1/0,u=-1/0,h=1/0,d=1/0,g=1/0,x=-1/0,v=-1/0,y=-1/0,w=n.offset||0;for(let M=(t-w)*6,m=(t+e-w)*6;M<m;M+=6){let f=n[M+0],_=n[M+1],p=f-_,R=f+_;p<s&&(s=p),R>l&&(l=R),f<h&&(h=f),f>x&&(x=f);let E=n[M+2],b=n[M+3],S=E-b,A=E+b;S<o&&(o=S),A>c&&(c=A),E<d&&(d=E),E>v&&(v=E);let T=n[M+4],C=n[M+5],P=T-C,N=T+C;P<a&&(a=P),N>u&&(u=N),T<g&&(g=T),T>y&&(y=T)}i[0]=s,i[1]=o,i[2]=a,i[3]=l,i[4]=c,i[5]=u,r[0]=h,r[1]=d,r[2]=g,r[3]=x,r[4]=v,r[5]=y}var An=32,vS=(n,t)=>n.candidate-t.candidate,Yn=new Array(An).fill().map(()=>({count:0,bounds:new Float32Array(6),rightCacheBounds:new Float32Array(6),leftCacheBounds:new Float32Array(6),candidate:0})),Ya=new Float32Array(6);function Gm(n,t,e,i,r,s){let o=-1,a=0;if(s===0)o=ih(t),o!==-1&&(a=(t[o]+t[o+3])/2);else if(s===1)o=ih(n),o!==-1&&(a=bS(e,i,r,o));else if(s===2){let l=_r(n),c=1.25*r,u=e.offset||0,h=(i-u)*6,d=(i+r-u)*6;for(let g=0;g<3;g++){let x=t[g],w=(t[g+3]-x)/An;if(r<An/4){let M=[...Yn];M.length=r;let m=0;for(let _=h;_<d;_+=6,m++){let p=M[m];p.candidate=e[_+2*g],p.count=0;let{bounds:R,leftCacheBounds:E,rightCacheBounds:b}=p;for(let S=0;S<3;S++)b[S]=1/0,b[S+3]=-1/0,E[S]=1/0,E[S+3]=-1/0,R[S]=1/0,R[S+3]=-1/0;$s(_,e,R)}M.sort(vS);let f=r;for(let _=0;_<f;_++){let p=M[_];for(;_+1<f&&M[_+1].candidate===p.candidate;)M.splice(_+1,1),f--}for(let _=h;_<d;_+=6){let p=e[_+2*g];for(let R=0;R<f;R++){let E=M[R];p>=E.candidate?$s(_,e,E.rightCacheBounds):($s(_,e,E.leftCacheBounds),E.count++)}}for(let _=0;_<f;_++){let p=M[_],R=p.count,E=r-p.count,b=p.leftCacheBounds,S=p.rightCacheBounds,A=0;R!==0&&(A=_r(b)/l);let T=0;E!==0&&(T=_r(S)/l);let C=1+1.25*(A*R+T*E);C<c&&(o=g,c=C,a=p.candidate)}}else{for(let f=0;f<An;f++){let _=Yn[f];_.count=0,_.candidate=x+w+f*w;let p=_.bounds;for(let R=0;R<3;R++)p[R]=1/0,p[R+3]=-1/0}for(let f=h;f<d;f+=6){let R=~~((e[f+2*g]-x)/w);R>=An&&(R=An-1);let E=Yn[R];E.count++,$s(f,e,E.bounds)}let M=Yn[An-1];rh(M.bounds,M.rightCacheBounds);for(let f=An-2;f>=0;f--){let _=Yn[f],p=Yn[f+1];sh(_.bounds,p.rightCacheBounds,_.rightCacheBounds)}let m=0;for(let f=0;f<An-1;f++){let _=Yn[f],p=_.count,R=_.bounds,b=Yn[f+1].rightCacheBounds;p!==0&&(m===0?rh(R,Ya):sh(R,Ya,Ya)),m+=p;let S=0,A=0;m!==0&&(S=_r(Ya)/l);let T=r-m;T!==0&&(A=_r(b)/l);let C=1+1.25*(S*m+A*T);C<c&&(o=g,c=C,a=_.candidate)}}}}else console.warn(`BVH: Invalid build strategy value ${s} used.`);return{axis:o,pos:a}}function bS(n,t,e,i){let r=0,s=n.offset;for(let o=t,a=t+e;o<a;o++)r+=n[(o-s)*6+i*2];return r/e}var vr=class{constructor(){this.boundingData=new Float32Array(6)}};function Wm(n,t,e,i,r,s){let o=i,a=i+r-1,l=s.pos,c=s.axis*2,u=e.offset||0;for(;;){for(;o<=a&&e[(o-u)*6+c]<l;)o++;for(;o<=a&&e[(a-u)*6+c]>=l;)a--;if(o<a){for(let h=0;h<t;h++){let d=n[o*t+h];n[o*t+h]=n[a*t+h],n[a*t+h]=d}for(let h=0;h<6;h++){let d=o-u,g=a-u,x=e[d*6+h];e[d*6+h]=e[g*6+h],e[g*6+h]=x}o++,a--}else return o}}var Xm,Za,oh,$m,MS=Math.pow(2,32);function Ja(n){return"count"in n?1:1+Ja(n.left)+Ja(n.right)}function qm(n,t,e){return Xm=new Float32Array(e),Za=new Uint32Array(e),oh=new Uint16Array(e),$m=new Uint8Array(e),ah(n,t)}function ah(n,t){let e=n/4,i=n/2,r="count"in t,s=t.boundingData;for(let o=0;o<6;o++)Xm[e+o]=s[o];if(r)return t.buffer?($m.set(new Uint8Array(t.buffer),n),n+t.buffer.byteLength):(Za[e+6]=t.offset,oh[i+14]=t.count,oh[i+15]=65535,n+32);{let{left:o,right:a,splitAxis:l}=t,c=n+32,u=ah(c,o),h=n/32,g=u/32-h;if(g>MS)throw new Error("MeshBVH: Cannot store relative child node offset greater than 32 bits.");return Za[e+6]=g,Za[e+7]=l,ah(u,a)}}function wS(n,t,e,i,r){let{maxDepth:s,verbose:o,maxLeafSize:a,strategy:l,onProgress:c}=r,u=n.primitiveBuffer,h=n.primitiveBufferStride,d=new Float32Array(6),g=!1,x=new vr;return qa(t,e,i,x.boundingData,d),y(x,e,i,d),x;function v(w){c&&c(w/i)}function y(w,M,m,f=null,_=0){if(!g&&_>=s&&(g=!0,o&&console.warn(`BVH: Max depth of ${s} reached when generating BVH. Consider increasing maxDepth.`)),m<=a||_>=s)return v(M+m),w.offset=M,w.count=m,w;let p=Gm(w.boundingData,f,t,M,m,l);if(p.axis===-1)return v(M+m),w.offset=M,w.count=m,w;let R=Wm(u,h,t,M,m,p);if(R===M||R===M+m)v(M+m),w.offset=M,w.count=m;else{w.splitAxis=p.axis;let E=new vr,b=M,S=R-M;w.left=E,qa(t,b,S,E.boundingData,d),y(E,b,S,d,_+1);let A=new vr,T=R,C=m-S;w.right=A,qa(t,T,C,A.boundingData,d),y(A,T,C,d,_+1)}return w}}function Ym(n,t){let e=t.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,i=n.getRootRanges(t.range),r=i[0],s=i[i.length-1],o={offset:r.offset,count:s.offset+s.count-r.offset},a=new Float32Array(6*o.count);a.offset=o.offset,n.computePrimitiveBounds(o.offset,o.count,a),n._roots=i.map(l=>{let c=wS(n,a,l.offset,l.count,t),u=Ja(c),h=new e(32*u);return qm(0,c,h),h})}var Zn=class{constructor(t){this._getNewPrimitive=t,this._primitives=[]}getPrimitive(){let t=this._primitives;return t.length===0?this._getNewPrimitive():t.pop()}releasePrimitive(t){this._primitives.push(t)}};var ch=class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let t=[],e=null;this.setBuffer=i=>{e&&t.push(e),e=i,this.float32Array=new Float32Array(i),this.uint16Array=new Uint16Array(i),this.uint32Array=new Uint32Array(i)},this.clearBuffer=()=>{e=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,t.length!==0&&this.setBuffer(t.pop())}}},_t=new ch;var Jn,Mr,br=[],ja=new Zn(()=>new At);function Zm(n,t,e,i,r,s){Jn=ja.getPrimitive(),Mr=ja.getPrimitive(),br.push(Jn,Mr),_t.setBuffer(n._roots[t]);let o=lh(0,n.geometry,e,i,r,s);_t.clearBuffer(),ja.releasePrimitive(Jn),ja.releasePrimitive(Mr),br.pop(),br.pop();let a=br.length;return a>0&&(Mr=br[a-1],Jn=br[a-2]),o}function lh(n,t,e,i,r=null,s=0,o=0){let{float32Array:a,uint16Array:l,uint32Array:c}=_t,u=n*2;if(St(u,l)){let d=Ut(n,c),g=Ft(u,l);return Dt(n,a,Jn),i(d,g,!1,o,s+n/8,Jn)}else{let S=function(T){let{uint16Array:C,uint32Array:P}=_t,N=T*2;for(;!St(N,C);)T=Rt(T),N=T*2;return Ut(T,P)},A=function(T){let{uint16Array:C,uint32Array:P}=_t,N=T*2;for(;!St(N,C);)T=Ct(T,P),N=T*2;return Ut(T,P)+Ft(N,C)},d=Rt(n),g=Ct(n,c),x=d,v=g,y,w,M,m;if(r&&(M=Jn,m=Mr,Dt(x,a,M),Dt(v,a,m),y=r(M),w=r(m),w<y)){x=g,v=d;let T=y;y=w,w=T,M=m}M||(M=Jn,Dt(x,a,M));let f=St(x*2,l),_=e(M,f,y,o+1,s+x/8),p;if(_===2){let T=S(x),P=A(x)-T;p=i(T,P,!0,o+1,s+x/8,M)}else p=_&&lh(x,t,e,i,r,s,o+1);if(p)return!0;m=Mr,Dt(v,a,m);let R=St(v*2,l),E=e(m,R,w,o+1,s+v/8),b;if(E===2){let T=S(v),P=A(v)-T;b=i(T,P,!0,o+1,s+v/8,m)}else b=E&&lh(v,t,e,i,r,s,o+1);return!!b}}var qs=new _t.constructor,Ka=new _t.constructor,jn=new Zn(()=>new At),wr=new At,Sr=new At,hh=new At,fh=new At,dh=!1;function Jm(n,t,e,i){if(dh)throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");dh=!0;let r=n._roots,s=t._roots,o,a=0,l=0,c=new ft().copy(e).invert();for(let u=0,h=r.length;u<h;u++){qs.setBuffer(r[u]),l=0;let d=jn.getPrimitive();Dt(0,qs.float32Array,d),d.applyMatrix4(c);for(let g=0,x=s.length;g<x&&(Ka.setBuffer(s[g]),o=Ye(0,0,e,c,i,a,l,0,0,d),Ka.clearBuffer(),l+=s[g].byteLength/32,!o);g++);if(jn.releasePrimitive(d),qs.clearBuffer(),a+=r[u].byteLength/32,o)break}return dh=!1,o}function Ye(n,t,e,i,r,s=0,o=0,a=0,l=0,c=null,u=!1){let h,d;u?(h=Ka,d=qs):(h=qs,d=Ka);let g=h.float32Array,x=h.uint32Array,v=h.uint16Array,y=d.float32Array,w=d.uint32Array,M=d.uint16Array,m=n*2,f=t*2,_=St(m,v),p=St(f,M),R=!1;if(p&&_)u?R=r(Ut(t,w),Ft(t*2,M),Ut(n,x),Ft(n*2,v),l,o+t/8,a,s+n/8):R=r(Ut(n,x),Ft(n*2,v),Ut(t,w),Ft(t*2,M),a,s+n/8,l,o+t/8);else if(p){let E=jn.getPrimitive();Dt(t,y,E),E.applyMatrix4(e);let b=Rt(n),S=Ct(n,x);Dt(b,g,wr),Dt(S,g,Sr);let A=E.intersectsBox(wr),T=E.intersectsBox(Sr);R=A&&Ye(t,b,i,e,r,o,s,l,a+1,E,!u)||T&&Ye(t,S,i,e,r,o,s,l,a+1,E,!u),jn.releasePrimitive(E)}else{let E=Rt(t),b=Ct(t,w);Dt(E,y,hh),Dt(b,y,fh);let S=c.intersectsBox(hh),A=c.intersectsBox(fh);if(S&&A)R=Ye(n,E,e,i,r,s,o,a,l+1,c,u)||Ye(n,b,e,i,r,s,o,a,l+1,c,u);else if(S)if(_)R=Ye(n,E,e,i,r,s,o,a,l+1,c,u);else{let T=jn.getPrimitive();T.copy(hh).applyMatrix4(e);let C=Rt(n),P=Ct(n,x);Dt(C,g,wr),Dt(P,g,Sr);let N=T.intersectsBox(wr),D=T.intersectsBox(Sr);R=N&&Ye(E,C,i,e,r,o,s,l,a+1,T,!u)||D&&Ye(E,P,i,e,r,o,s,l,a+1,T,!u),jn.releasePrimitive(T)}else if(A)if(_)R=Ye(n,b,e,i,r,s,o,a,l+1,c,u);else{let T=jn.getPrimitive();T.copy(fh).applyMatrix4(e);let C=Rt(n),P=Ct(n,x);Dt(C,g,wr),Dt(P,g,Sr);let N=T.intersectsBox(wr),D=T.intersectsBox(Sr);R=N&&Ye(b,C,i,e,r,o,s,l,a+1,T,!u)||D&&Ye(b,P,i,e,r,o,s,l,a+1,T,!u),jn.releasePrimitive(T)}}return R}var jm=new At,Er=new Float32Array(6),Qa=class{constructor(){this._roots=null,this.primitiveBuffer=null,this.primitiveBufferStride=null}init(t){t={...$a,...t},Ym(this,t)}getRootRanges(){throw new Error("BVH: getRootRanges() not implemented")}writePrimitiveBounds(){throw new Error("BVH: writePrimitiveBounds() not implemented")}writePrimitiveRangeBounds(t,e,i,r){let s=1/0,o=1/0,a=1/0,l=-1/0,c=-1/0,u=-1/0;for(let h=t,d=t+e;h<d;h++){this.writePrimitiveBounds(h,Er,0);let[g,x,v,y,w,M]=Er;g<s&&(s=g),y>l&&(l=y),x<o&&(o=x),w>c&&(c=w),v<a&&(a=v),M>u&&(u=M)}return i[r+0]=s,i[r+1]=o,i[r+2]=a,i[r+3]=l,i[r+4]=c,i[r+5]=u,i}computePrimitiveBounds(t,e,i){let r=i.offset||0;for(let s=t,o=t+e;s<o;s++){this.writePrimitiveBounds(s,Er,0);let[a,l,c,u,h,d]=Er,g=(a+u)/2,x=(l+h)/2,v=(c+d)/2,y=(u-a)/2,w=(h-l)/2,M=(d-c)/2,m=(s-r)*6;i[m+0]=g,i[m+1]=y+(Math.abs(g)+y)*xr,i[m+2]=x,i[m+3]=w+(Math.abs(x)+w)*xr,i[m+4]=v,i[m+5]=M+(Math.abs(v)+M)*xr}return i}shiftPrimitiveOffsets(t){let e=this._indirectBuffer;if(e)for(let i=0,r=e.length;i<r;i++)e[i]+=t;else{let i=this._roots;for(let r=0;r<i.length;r++){let s=i[r],o=new Uint32Array(s),a=new Uint16Array(s),l=s.byteLength/32;for(let c=0;c<l;c++){let u=8*c,h=2*u;St(h,a)&&(o[u+6]+=t)}}}}traverse(t,e=0){let i=this._roots[e],r=new Uint32Array(i),s=new Uint16Array(i);o(0);function o(a,l=0){let c=a*2,u=St(c,s);if(u){let h=r[a+6],d=s[c+14];t(l,u,new Float32Array(i,a*4,6),h,d)}else{let h=Rt(a),d=Ct(a,r),g=yr(a,r);t(l,u,new Float32Array(i,a*4,6),g)||(o(h,l+1),o(d,l+1))}}}refit(){let t=this._roots;for(let e=0,i=t.length;e<i;e++){let r=t[e],s=new Uint32Array(r),o=new Uint16Array(r),a=new Float32Array(r),l=r.byteLength/32;for(let c=l-1;c>=0;c--){let u=c*8,h=u*2;if(St(h,o)){let g=Ut(u,s),x=Ft(h,o);this.writePrimitiveRangeBounds(g,x,Er,0),a.set(Er,u)}else{let g=Rt(u),x=Ct(u,s);for(let v=0;v<3;v++){let y=a[g+v],w=a[g+v+3],M=a[x+v],m=a[x+v+3];a[u+v]=y<M?y:M,a[u+v+3]=w>m?w:m}}}}}getBoundingBox(t){return t.makeEmpty(),this._roots.forEach(i=>{Dt(0,new Float32Array(i),jm),t.union(jm)}),t}shapecast(t){let{boundsTraverseOrder:e,intersectsBounds:i,intersectsRange:r,intersectsPrimitive:s,scratchPrimitive:o,iterate:a}=t;if(r&&s){let h=r;r=(d,g,x,v,y)=>h(d,g,x,v,y)?!0:a(d,g,this,s,x,v,o)}else r||(s?r=(h,d,g,x)=>a(h,d,this,s,g,x,o):r=(h,d,g)=>g);let l=!1,c=0,u=this._roots;for(let h=0,d=u.length;h<d;h++){let g=u[h];if(l=Zm(this,h,i,r,e,c),l)break;c+=g.byteLength/32}return l}bvhcast(t,e,i){let{intersectsRanges:r}=i;return Jm(this,t,e,r)}};function Km(){return typeof SharedArrayBuffer<"u"}function ph(n){return n.index?n.index.count:n.attributes.position.count}function Kn(n){return ph(n)/3}function ES(n,t=ArrayBuffer){return n>65535?new Uint32Array(new t(4*n)):new Uint16Array(new t(2*n))}function Qm(n,t){if(!n.index){let e=n.attributes.position.count,i=t.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,r=ES(e,i);n.setIndex(new wt(r,1));for(let s=0;s<e;s++)r[s]=s}}function AS(n,t,e){let i=ph(n)/e,r=t||n.drawRange,s=r.start/e,o=(r.start+r.count)/e,a=Math.max(0,s),l=Math.min(i,o)-a;return{offset:Math.floor(a),count:Math.floor(l)}}function TS(n,t){return n.groups.map(e=>({offset:e.start/t,count:e.count/t}))}function mh(n,t,e){let i=AS(n,t,e),r=TS(n,e);if(!r.length)return[i];let s=[],o=i.offset,a=i.offset+i.count,l=ph(n)/e,c=[];for(let d of r){let{offset:g,count:x}=d,v=g,y=isFinite(x)?x:l-g,w=g+y;v<a&&w>o&&(c.push({pos:Math.max(o,v),isStart:!0}),c.push({pos:Math.min(a,w),isStart:!1}))}c.sort((d,g)=>d.pos!==g.pos?d.pos-g.pos:d.type==="end"?-1:1);let u=0,h=null;for(let d of c){let g=d.pos;u!==0&&g!==h&&s.push({offset:h,count:g-h}),u+=d.isStart?1:-1,h=g}return s}function RS(n,t){let e=n[n.length-1],i=e.offset+e.count>2**16,r=n.reduce((c,u)=>c+u.count,0),s=i?4:2,o=t?new SharedArrayBuffer(r*s):new ArrayBuffer(r*s),a=i?new Uint32Array(o):new Uint16Array(o),l=0;for(let c=0;c<n.length;c++){let{offset:u,count:h}=n[c];for(let d=0;d<h;d++)a[l+d]=u+d;l+=h}return a}var tc=class extends Qa{get indirect(){return!!this._indirectBuffer}get primitiveStride(){return null}get primitiveBufferStride(){return this.indirect?1:this.primitiveStride}set primitiveBufferStride(t){}get primitiveBuffer(){return this.indirect?this._indirectBuffer:this.geometry.index.array}set primitiveBuffer(t){}constructor(t,e={}){if(t.isBufferGeometry){if(t.index&&t.index.isInterleavedBufferAttribute)throw new Error("BVH: InterleavedBufferAttribute is not supported for the index attribute.")}else throw new Error("BVH: Only BufferGeometries are supported.");if(e.useSharedArrayBuffer&&!Km())throw new Error("BVH: SharedArrayBuffer is not available.");super(),this.geometry=t,this.resolvePrimitiveIndex=e.indirect?i=>this._indirectBuffer[i]:i=>i,this.primitiveBuffer=null,this.primitiveBufferStride=null,this._indirectBuffer=null,e={...$a,...e},e[Xs]||this.init(e)}init(t){let{geometry:e,primitiveStride:i}=this;if(t.indirect){let r=mh(e,t.range,i),s=RS(r,t.useSharedArrayBuffer);this._indirectBuffer=s}else Qm(e,t);super.init(t),!e.boundingBox&&t.setBoundingBox&&(e.boundingBox=this.getBoundingBox(new At))}getRootRanges(t){return this.indirect?[{offset:0,count:this._indirectBuffer.length}]:mh(this.geometry,t,this.primitiveStride)}raycastObject3D(){throw new Error("BVH: raycastObject3D() not implemented")}};var Re=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(t,e){let i=1/0,r=-1/0;for(let s=0,o=t.length;s<o;s++){let l=t[s][e];i=l<i?l:i,r=l>r?l:r}this.min=i,this.max=r}setFromPoints(t,e){let i=1/0,r=-1/0;for(let s=0,o=e.length;s<o;s++){let a=e[s],l=t.dot(a);i=l<i?l:i,r=l>r?l:r}this.min=i,this.max=r}isSeparated(t){return this.min>t.max||t.min>this.max}};Re.prototype.setFromBox=(function(){let n=new I;return function(e,i){let r=i.min,s=i.max,o=1/0,a=-1/0;for(let l=0;l<=1;l++)for(let c=0;c<=1;c++)for(let u=0;u<=1;u++){n.x=r.x*l+s.x*(1-l),n.y=r.y*c+s.y*(1-c),n.z=r.z*u+s.z*(1-u);let h=e.dot(n);o=Math.min(h,o),a=Math.max(h,a)}this.min=o,this.max=a}})();var CS=(function(){let n=new I,t=new I,e=new I;return function(r,s,o){let a=r.start,l=n,c=s.start,u=t;e.subVectors(a,c),n.subVectors(r.end,r.start),t.subVectors(s.end,s.start);let h=e.dot(u),d=u.dot(l),g=u.dot(u),x=e.dot(l),y=l.dot(l)*g-d*d,w,M;y!==0?w=(h*d-x*g)/y:w=0,M=(h+w*d)/g,o.x=w,o.y=M}})(),Ys=(function(){let n=new et,t=new I,e=new I;return function(r,s,o,a){CS(r,s,n);let l=n.x,c=n.y;if(l>=0&&l<=1&&c>=0&&c<=1){r.at(l,o),s.at(c,a);return}else if(l>=0&&l<=1){c<0?s.at(0,a):s.at(1,a),r.closestPointToPoint(a,!0,o);return}else if(c>=0&&c<=1){l<0?r.at(0,o):r.at(1,o),s.closestPointToPoint(o,!0,a);return}else{let u;l<0?u=r.start:u=r.end;let h;c<0?h=s.start:h=s.end;let d=t,g=e;if(r.closestPointToPoint(h,!0,t),s.closestPointToPoint(u,!0,e),d.distanceToSquared(h)<=g.distanceToSquared(u)){o.copy(d),a.copy(h);return}else{o.copy(u),a.copy(g);return}}}})(),tg=(function(){let n=new I,t=new I,e=new me,i=new It;return function(s,o){let{radius:a,center:l}=s,{a:c,b:u,c:h}=o;if(i.start=c,i.end=u,i.closestPointToPoint(l,!0,n).distanceTo(l)<=a||(i.start=c,i.end=h,i.closestPointToPoint(l,!0,n).distanceTo(l)<=a)||(i.start=u,i.end=h,i.closestPointToPoint(l,!0,n).distanceTo(l)<=a))return!0;let v=o.getPlane(e);if(Math.abs(v.distanceToPoint(l))<=a){let w=v.projectPoint(l,t);if(o.containsPoint(w))return!0}return!1}})();var IS=["x","y","z"],Tn=1e-15,eg=Tn*Tn;function He(n){return Math.abs(n)<Tn}var Xt=class extends bt{constructor(...t){super(...t),this.isExtendedTriangle=!0,this.satAxes=new Array(4).fill().map(()=>new I),this.satBounds=new Array(4).fill().map(()=>new Re),this.points=[this.a,this.b,this.c],this.plane=new me,this.isDegenerateIntoSegment=!1,this.isDegenerateIntoPoint=!1,this.degenerateSegment=new It,this.needsUpdate=!0}intersectsSphere(t){return tg(t,this)}update(){let t=this.a,e=this.b,i=this.c,r=this.points,s=this.satAxes,o=this.satBounds,a=s[0],l=o[0];this.getNormal(a),l.setFromPoints(a,r);let c=s[1],u=o[1];c.subVectors(t,e),u.setFromPoints(c,r);let h=s[2],d=o[2];h.subVectors(e,i),d.setFromPoints(h,r);let g=s[3],x=o[3];g.subVectors(i,t),x.setFromPoints(g,r);let v=c.length(),y=h.length(),w=g.length();this.isDegenerateIntoPoint=!1,this.isDegenerateIntoSegment=!1,v<Tn?y<Tn||w<Tn?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(t),this.degenerateSegment.end.copy(i)):y<Tn?w<Tn?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(e),this.degenerateSegment.end.copy(t)):w<Tn&&(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(i),this.degenerateSegment.end.copy(e)),this.plane.setFromNormalAndCoplanarPoint(a,t),this.needsUpdate=!1}};Xt.prototype.closestPointToSegment=(function(){let n=new I,t=new I,e=new It;return function(r,s=null,o=null){let{start:a,end:l}=r,c=this.points,u,h=1/0;for(let d=0;d<3;d++){let g=(d+1)%3;e.start.copy(c[d]),e.end.copy(c[g]),Ys(e,r,n,t),u=n.distanceToSquared(t),u<h&&(h=u,s&&s.copy(n),o&&o.copy(t))}return this.closestPointToPoint(a,n),u=a.distanceToSquared(n),u<h&&(h=u,s&&s.copy(n),o&&o.copy(a)),this.closestPointToPoint(l,n),u=l.distanceToSquared(n),u<h&&(h=u,s&&s.copy(n),o&&o.copy(l)),Math.sqrt(h)}})();Xt.prototype.intersectsTriangle=(function(){let n=new Xt,t=new Re,e=new Re,i=new I,r=new I,s=new I,o=new I,a=new It,l=new It,c=new I,u=new et,h=new et;function d(m,f,_,p){let R=i;!m.isDegenerateIntoPoint&&!m.isDegenerateIntoSegment?R.copy(m.plane.normal):R.copy(f.plane.normal);let E=m.satBounds,b=m.satAxes;for(let T=1;T<4;T++){let C=E[T],P=b[T];if(t.setFromPoints(P,f.points),C.isSeparated(t)||(o.copy(R).cross(P),t.setFromPoints(o,m.points),e.setFromPoints(o,f.points),t.isSeparated(e)))return!1}let S=f.satBounds,A=f.satAxes;for(let T=1;T<4;T++){let C=S[T],P=A[T];if(t.setFromPoints(P,m.points),C.isSeparated(t)||(o.crossVectors(R,P),t.setFromPoints(o,m.points),e.setFromPoints(o,f.points),t.isSeparated(e)))return!1}return _&&(p||console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."),_.start.set(0,0,0),_.end.set(0,0,0)),!0}function g(m,f,_,p,R,E,b,S,A,T,C){let P=b/(b-S);T.x=p+(R-p)*P,C.start.subVectors(f,m).multiplyScalar(P).add(m),P=b/(b-A),T.y=p+(E-p)*P,C.end.subVectors(_,m).multiplyScalar(P).add(m)}function x(m,f,_,p,R,E,b,S,A,T,C){if(R>0)g(m.c,m.a,m.b,p,f,_,A,b,S,T,C);else if(E>0)g(m.b,m.a,m.c,_,f,p,S,b,A,T,C);else if(S*A>0||b!=0)g(m.a,m.b,m.c,f,_,p,b,S,A,T,C);else if(S!=0)g(m.b,m.a,m.c,_,f,p,S,b,A,T,C);else if(A!=0)g(m.c,m.a,m.b,p,f,_,A,b,S,T,C);else return!0;return!1}function v(m,f,_,p){let R=f.degenerateSegment,E=m.plane.distanceToPoint(R.start),b=m.plane.distanceToPoint(R.end);return He(E)?He(b)?d(m,f,_,p):(_&&(_.start.copy(R.start),_.end.copy(R.start)),m.containsPoint(R.start)):He(b)?(_&&(_.start.copy(R.end),_.end.copy(R.end)),m.containsPoint(R.end)):m.plane.intersectLine(R,i)!=null?(_&&(_.start.copy(i),_.end.copy(i)),m.containsPoint(i)):!1}function y(m,f,_){let p=f.a;return He(m.plane.distanceToPoint(p))&&m.containsPoint(p)?(_&&(_.start.copy(p),_.end.copy(p)),!0):!1}function w(m,f,_){let p=m.degenerateSegment,R=f.a;return p.closestPointToPoint(R,!0,i),R.distanceToSquared(i)<eg?(_&&(_.start.copy(R),_.end.copy(R)),!0):!1}function M(m,f,_,p){if(m.isDegenerateIntoSegment)if(f.isDegenerateIntoSegment){let R=m.degenerateSegment,E=f.degenerateSegment,b=r,S=s;R.delta(b),E.delta(S);let A=i.subVectors(E.start,R.start),T=b.x*S.y-b.y*S.x;if(He(T))return!1;let C=(A.x*S.y-A.y*S.x)/T,P=-(b.x*A.y-b.y*A.x)/T;if(C<0||C>1||P<0||P>1)return!1;let N=R.start.z+b.z*C,D=E.start.z+S.z*P;return He(N-D)?(_&&(_.start.copy(R.start).addScaledVector(b,C),_.end.copy(R.start).addScaledVector(b,C)),!0):!1}else return f.isDegenerateIntoPoint?w(m,f,_):v(f,m,_,p);else{if(m.isDegenerateIntoPoint)return f.isDegenerateIntoPoint?f.a.distanceToSquared(m.a)<eg?(_&&(_.start.copy(m.a),_.end.copy(m.a)),!0):!1:f.isDegenerateIntoSegment?w(f,m,_):y(f,m,_);if(f.isDegenerateIntoPoint)return y(m,f,_);if(f.isDegenerateIntoSegment)return v(m,f,_,p)}}return function(f,_=null,p=!1){this.needsUpdate&&this.update(),f.isExtendedTriangle?f.needsUpdate&&f.update():(n.copy(f),n.update(),f=n);let R=M(this,f,_,p);if(R!==void 0)return R;let E=this.plane,b=f.plane,S=b.distanceToPoint(this.a),A=b.distanceToPoint(this.b),T=b.distanceToPoint(this.c);He(S)&&(S=0),He(A)&&(A=0),He(T)&&(T=0);let C=S*A,P=S*T;if(C>0&&P>0)return!1;let N=E.distanceToPoint(f.a),D=E.distanceToPoint(f.b),U=E.distanceToPoint(f.c);He(N)&&(N=0),He(D)&&(D=0),He(U)&&(U=0);let B=N*D,F=N*U;if(B>0&&F>0)return!1;r.copy(E.normal),s.copy(b.normal);let $=r.cross(s),W=0,H=Math.abs($.x),j=Math.abs($.y);j>H&&(H=j,W=1),Math.abs($.z)>H&&(W=2);let q=IS[W],nt=this.a[q],L=this.b[q],it=this.c[q],G=f.a[q],X=f.b[q],J=f.c[q];if(x(this,nt,L,it,C,P,S,A,T,u,a))return d(this,f,_,p);if(x(f,G,X,J,B,F,N,D,U,h,l))return d(this,f,_,p);if(u.y<u.x){let tt=u.y;u.y=u.x,u.x=tt,c.copy(a.start),a.start.copy(a.end),a.end.copy(c)}if(h.y<h.x){let tt=h.y;h.y=h.x,h.x=tt,c.copy(l.start),l.start.copy(l.end),l.end.copy(c)}return u.y<h.x||h.y<u.x?!1:(_&&(h.x>u.x?_.start.copy(l.start):_.start.copy(a.start),h.y<u.y?_.end.copy(l.end):_.end.copy(a.end)),!0)}})();Xt.prototype.distanceToPoint=(function(){let n=new I;return function(e){return this.closestPointToPoint(e,n),e.distanceTo(n)}})();Xt.prototype.distanceToTriangle=(function(){let n=new I,t=new I,e=["a","b","c"],i=new It,r=new It;return function(o,a=null,l=null){let c=a||l?i:null;if(this.intersectsTriangle(o,c))return(a||l)&&(a&&c.getCenter(a),l&&c.getCenter(l)),0;let u=1/0;for(let h=0;h<3;h++){let d,g=e[h],x=o[g];this.closestPointToPoint(x,n),d=x.distanceToSquared(n),d<u&&(u=d,a&&a.copy(n),l&&l.copy(x));let v=this[g];o.closestPointToPoint(v,n),d=v.distanceToSquared(n),d<u&&(u=d,a&&a.copy(v),l&&l.copy(n))}for(let h=0;h<3;h++){let d=e[h],g=e[(h+1)%3];i.set(this[d],this[g]);for(let x=0;x<3;x++){let v=e[x],y=e[(x+1)%3];r.set(o[v],o[y]),Ys(i,r,n,t);let w=n.distanceToSquared(t);w<u&&(u=w,a&&a.copy(n),l&&l.copy(t))}}return Math.sqrt(u)}})();var $t=class{constructor(t,e,i){this.isOrientedBox=!0,this.min=new I,this.max=new I,this.matrix=new ft,this.invMatrix=new ft,this.points=new Array(8).fill().map(()=>new I),this.satAxes=new Array(3).fill().map(()=>new I),this.satBounds=new Array(3).fill().map(()=>new Re),this.alignedSatBounds=new Array(3).fill().map(()=>new Re),this.needsUpdate=!1,t&&this.min.copy(t),e&&this.max.copy(e),i&&this.matrix.copy(i)}set(t,e,i){this.min.copy(t),this.max.copy(e),this.matrix.copy(i),this.needsUpdate=!0}copy(t){this.min.copy(t.min),this.max.copy(t.max),this.matrix.copy(t.matrix),this.needsUpdate=!0}};$t.prototype.update=(function(){return function(){let t=this.matrix,e=this.min,i=this.max,r=this.points;for(let c=0;c<=1;c++)for(let u=0;u<=1;u++)for(let h=0;h<=1;h++){let d=1*c|2*u|4*h,g=r[d];g.x=c?i.x:e.x,g.y=u?i.y:e.y,g.z=h?i.z:e.z,g.applyMatrix4(t)}let s=this.satBounds,o=this.satAxes,a=r[0];for(let c=0;c<3;c++){let u=o[c],h=s[c],d=1<<c,g=r[d];u.subVectors(a,g),h.setFromPoints(u,r)}let l=this.alignedSatBounds;l[0].setFromPointsField(r,"x"),l[1].setFromPointsField(r,"y"),l[2].setFromPointsField(r,"z"),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1}})();$t.prototype.intersectsBox=(function(){let n=new Re;return function(e){this.needsUpdate&&this.update();let i=e.min,r=e.max,s=this.satBounds,o=this.satAxes,a=this.alignedSatBounds;if(n.min=i.x,n.max=r.x,a[0].isSeparated(n)||(n.min=i.y,n.max=r.y,a[1].isSeparated(n))||(n.min=i.z,n.max=r.z,a[2].isSeparated(n)))return!1;for(let l=0;l<3;l++){let c=o[l],u=s[l];if(n.setFromBox(c,e),u.isSeparated(n))return!1}return!0}})();$t.prototype.intersectsTriangle=(function(){let n=new Xt,t=new Array(3),e=new Re,i=new Re,r=new I;return function(o){this.needsUpdate&&this.update(),o.isExtendedTriangle?o.needsUpdate&&o.update():(n.copy(o),n.update(),o=n);let a=this.satBounds,l=this.satAxes;t[0]=o.a,t[1]=o.b,t[2]=o.c;for(let d=0;d<3;d++){let g=a[d],x=l[d];if(e.setFromPoints(x,t),g.isSeparated(e))return!1}let c=o.satBounds,u=o.satAxes,h=this.points;for(let d=0;d<3;d++){let g=c[d],x=u[d];if(e.setFromPoints(x,h),g.isSeparated(e))return!1}for(let d=0;d<3;d++){let g=l[d];for(let x=0;x<4;x++){let v=u[x];if(r.crossVectors(g,v),e.setFromPoints(r,t),i.setFromPoints(r,h),e.isSeparated(i))return!1}}return!0}})();$t.prototype.closestPointToPoint=(function(){return function(t,e){return this.needsUpdate&&this.update(),e.copy(t).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),e}})();$t.prototype.distanceToPoint=(function(){let n=new I;return function(e){return this.closestPointToPoint(e,n),e.distanceTo(n)}})();$t.prototype.distanceToBox=(function(){let n=["x","y","z"],t=new Array(12).fill().map(()=>new It),e=new Array(12).fill().map(()=>new It),i=new I,r=new I;return function(o,a=0,l=null,c=null){if(this.needsUpdate&&this.update(),this.intersectsBox(o))return(l||c)&&(o.getCenter(r),this.closestPointToPoint(r,i),o.closestPointToPoint(i,r),l&&l.copy(i),c&&c.copy(r)),0;let u=a*a,h=o.min,d=o.max,g=this.points,x=1/0;for(let y=0;y<8;y++){let w=g[y];r.copy(w).clamp(h,d);let M=w.distanceToSquared(r);if(M<x&&(x=M,l&&l.copy(w),c&&c.copy(r),M<u))return Math.sqrt(M)}let v=0;for(let y=0;y<3;y++)for(let w=0;w<=1;w++)for(let M=0;M<=1;M++){let m=(y+1)%3,f=(y+2)%3,_=w<<m|M<<f,p=1<<y|w<<m|M<<f,R=g[_],E=g[p];t[v].set(R,E);let S=n[y],A=n[m],T=n[f],C=e[v],P=C.start,N=C.end;P[S]=h[S],P[A]=w?h[A]:d[A],P[T]=M?h[T]:d[A],N[S]=d[S],N[A]=w?h[A]:d[A],N[T]=M?h[T]:d[A],v++}for(let y=0;y<=1;y++)for(let w=0;w<=1;w++)for(let M=0;M<=1;M++){r.x=y?d.x:h.x,r.y=w?d.y:h.y,r.z=M?d.z:h.z,this.closestPointToPoint(r,i);let m=r.distanceToSquared(i);if(m<x&&(x=m,l&&l.copy(i),c&&c.copy(r),m<u))return Math.sqrt(m)}for(let y=0;y<12;y++){let w=t[y];for(let M=0;M<12;M++){let m=e[M];Ys(w,m,i,r);let f=i.distanceToSquared(r);if(f<x&&(x=f,l&&l.copy(i),c&&c.copy(r),f<u))return Math.sqrt(f)}}return Math.sqrt(x)}})();var gh=class extends Zn{constructor(){super(()=>new Xt)}},fe=new gh;var Zs=new I,xh=new I;function ng(n,t,e={},i=0,r=1/0){let s=i*i,o=r*r,a=1/0,l=null;if(n.shapecast({boundsTraverseOrder:u=>(Zs.copy(t).clamp(u.min,u.max),Zs.distanceToSquared(t)),intersectsBounds:(u,h,d)=>d<a&&d<o,intersectsTriangle:(u,h)=>{u.closestPointToPoint(t,Zs);let d=t.distanceToSquared(Zs);return d<a&&(xh.copy(Zs),a=d,l=h),d<s}}),a===1/0)return null;let c=Math.sqrt(a);return e.point?e.point.copy(xh):e.point=xh.clone(),e.distance=c,e.faceIndex=l,e}var ec=parseInt("186")>=169,PS=parseInt("186")<=161,bi=new I,Mi=new I,wi=new I,nc=new et,ic=new et,rc=new et,ig=new I,rg=new I,sg=new I,Js=new I;function NS(n,t,e,i,r,s,o,a){let l;if(s===Xa?l=n.intersectTriangle(i,e,t,!0,r):l=n.intersectTriangle(t,e,i,s!==Ve,r),l===null)return null;let c=n.origin.distanceTo(r);return c<o||c>a?null:{distance:c,point:r.clone()}}function og(n,t,e,i,r,s,o,a,l,c,u){bi.fromBufferAttribute(t,s),Mi.fromBufferAttribute(t,o),wi.fromBufferAttribute(t,a);let h=NS(n,bi,Mi,wi,Js,l,c,u);if(h){if(i){nc.fromBufferAttribute(i,s),ic.fromBufferAttribute(i,o),rc.fromBufferAttribute(i,a),h.uv=new et;let g=bt.getInterpolation(Js,bi,Mi,wi,nc,ic,rc,h.uv);ec||(h.uv=g)}if(r){nc.fromBufferAttribute(r,s),ic.fromBufferAttribute(r,o),rc.fromBufferAttribute(r,a),h.uv1=new et;let g=bt.getInterpolation(Js,bi,Mi,wi,nc,ic,rc,h.uv1);ec||(h.uv1=g),PS&&(h.uv2=h.uv1)}if(e){ig.fromBufferAttribute(e,s),rg.fromBufferAttribute(e,o),sg.fromBufferAttribute(e,a),h.normal=new I;let g=bt.getInterpolation(Js,bi,Mi,wi,ig,rg,sg,h.normal);h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1),ec||(h.normal=g)}let d={a:s,b:o,c:a,normal:new I,materialIndex:0};if(bt.getNormal(bi,Mi,wi,d.normal),h.face=d,h.faceIndex=s,ec){let g=new I;bt.getBarycoord(Js,bi,Mi,wi,g),h.barycoord=g}}return h}function ag(n){return n&&n.isMaterial?n.side:n}function Ar(n,t,e,i,r,s,o){let a=i*3,l=a+0,c=a+1,u=a+2,{index:h,groups:d}=n;n.index&&(l=h.getX(l),c=h.getX(c),u=h.getX(u));let{position:g,normal:x,uv:v,uv1:y}=n.attributes;if(Array.isArray(t)){let w=i*3;for(let M=0,m=d.length;M<m;M++){let{start:f,count:_,materialIndex:p}=d[M];if(w>=f&&w<f+_){let R=ag(t[p]),E=og(e,g,x,v,y,l,c,u,R,s,o);if(E)if(E.faceIndex=i,E.face.materialIndex=p,r)r.push(E);else return E}}}else{let w=ag(t),M=og(e,g,x,v,y,l,c,u,w,s,o);if(M)if(M.faceIndex=i,M.face.materialIndex=0,r)r.push(M);else return M}return null}function Bt(n,t,e,i){let r=n.a,s=n.b,o=n.c,a=t,l=t+1,c=t+2;e&&(a=e.getX(a),l=e.getX(l),c=e.getX(c)),r.x=i.getX(a),r.y=i.getY(a),r.z=i.getZ(a),s.x=i.getX(l),s.y=i.getY(l),s.z=i.getZ(l),o.x=i.getX(c),o.y=i.getY(c),o.z=i.getZ(c)}function cg(n,t,e,i,r,s,o,a){let{geometry:l,_indirectBuffer:c}=n;for(let u=i,h=i+r;u<h;u++)Ar(l,t,e,u,s,o,a)}function lg(n,t,e,i,r,s,o){let{geometry:a,_indirectBuffer:l}=n,c=1/0,u=null;for(let h=i,d=i+r;h<d;h++){let g;g=Ar(a,t,e,h,null,s,o),g&&g.distance<c&&(u=g,c=g.distance)}return u}function ug(n,t,e,i,r,s,o){let{geometry:a}=e,{index:l}=a,c=a.attributes.position;for(let u=n,h=t+n;u<h;u++){let d;if(d=u,Bt(o,d*3,l,c),o.needsUpdate=!0,i(o,d,r,s))return!0}return!1}function hg(n,t=null){t&&Array.isArray(t)&&(t=new Set(t));let e=n.geometry,i=e.index?e.index.array:null,r=e.attributes.position,s,o,a,l,c=0,u=n._roots;for(let d=0,g=u.length;d<g;d++)s=u[d],o=new Uint32Array(s),a=new Uint16Array(s),l=new Float32Array(s),h(0,c),c+=s.byteLength;function h(d,g,x=!1){let v=d*2;if(St(v,a)){let y=Ut(d,o),w=Ft(v,a),M=1/0,m=1/0,f=1/0,_=-1/0,p=-1/0,R=-1/0;for(let E=3*y,b=3*(y+w);E<b;E++){let S=i[E],A=r.getX(S),T=r.getY(S),C=r.getZ(S);A<M&&(M=A),A>_&&(_=A),T<m&&(m=T),T>p&&(p=T),C<f&&(f=C),C>R&&(R=C)}return l[d+0]!==M||l[d+1]!==m||l[d+2]!==f||l[d+3]!==_||l[d+4]!==p||l[d+5]!==R?(l[d+0]=M,l[d+1]=m,l[d+2]=f,l[d+3]=_,l[d+4]=p,l[d+5]=R,!0):!1}else{let y=Rt(d),w=Ct(d,o),M=x,m=!1,f=!1;if(t){if(!M){let S=y/8+g/32,A=w/8+g/32;m=t.has(S),f=t.has(A),M=!m&&!f}}else m=!0,f=!0;let _=M||m,p=M||f,R=!1;_&&(R=h(y,g,M));let E=!1;p&&(E=h(w,g,M));let b=R||E;if(b)for(let S=0;S<3;S++){let A=y+S,T=w+S,C=l[A],P=l[A+3],N=l[T],D=l[T+3];l[d+S]=C<N?C:N,l[d+S+3]=P>D?P:D}return b}}}function Ge(n,t,e,i,r){let s,o,a,l,c,u,h=1/e.direction.x,d=1/e.direction.y,g=1/e.direction.z,x=e.origin.x,v=e.origin.y,y=e.origin.z,w=t[n],M=t[n+3],m=t[n+1],f=t[n+3+1],_=t[n+2],p=t[n+3+2];return h>=0?(s=(w-x)*h,o=(M-x)*h):(s=(M-x)*h,o=(w-x)*h),d>=0?(a=(m-v)*d,l=(f-v)*d):(a=(f-v)*d,l=(m-v)*d),s>l||a>o||((a>s||isNaN(s))&&(s=a),(l<o||isNaN(o))&&(o=l),g>=0?(c=(_-y)*g,u=(p-y)*g):(c=(p-y)*g,u=(_-y)*g),s>u||c>o)?!1:((c>s||s!==s)&&(s=c),(u<o||o!==o)&&(o=u),s<=r&&o>=i)}function fg(n,t,e,i,r,s,o,a){let{geometry:l,_indirectBuffer:c}=n;for(let u=i,h=i+r;u<h;u++){let d=c?c[u]:u;Ar(l,t,e,d,s,o,a)}}function dg(n,t,e,i,r,s,o){let{geometry:a,_indirectBuffer:l}=n,c=1/0,u=null;for(let h=i,d=i+r;h<d;h++){let g;g=Ar(a,t,e,l?l[h]:h,null,s,o),g&&g.distance<c&&(u=g,c=g.distance)}return u}function pg(n,t,e,i,r,s,o){let{geometry:a}=e,{index:l}=a,c=a.attributes.position;for(let u=n,h=t+n;u<h;u++){let d;if(d=e.resolveTriangleIndex(u),Bt(o,d*3,l,c),o.needsUpdate=!0,i(o,d,r,s))return!0}return!1}function mg(n,t,e,i,r,s,o){_t.setBuffer(n._roots[t]),_h(0,n,e,i,r,s,o),_t.clearBuffer()}function _h(n,t,e,i,r,s,o){let{float32Array:a,uint16Array:l,uint32Array:c}=_t,u=n*2;if(St(u,l)){let d=Ut(n,c),g=Ft(u,l);cg(t,e,i,d,g,r,s,o)}else{let d=Rt(n);Ge(d,a,i,s,o)&&_h(d,t,e,i,r,s,o);let g=Ct(n,c);Ge(g,a,i,s,o)&&_h(g,t,e,i,r,s,o)}}var LS=["x","y","z"];function gg(n,t,e,i,r,s){_t.setBuffer(n._roots[t]);let o=yh(0,n,e,i,r,s);return _t.clearBuffer(),o}function yh(n,t,e,i,r,s){let{float32Array:o,uint16Array:a,uint32Array:l}=_t,c=n*2;if(St(c,a)){let h=Ut(n,l),d=Ft(c,a);return lg(t,e,i,h,d,r,s)}else{let h=yr(n,l),d=LS[h],x=i.direction[d]>=0,v,y;x?(v=Rt(n),y=Ct(n,l)):(v=Ct(n,l),y=Rt(n));let M=Ge(v,o,i,r,s)?yh(v,t,e,i,r,s):null;if(M){let _=M.point[d];if(x?_<=o[y+h]:_>=o[y+h+3])return M}let f=Ge(y,o,i,r,s)?yh(y,t,e,i,r,s):null;return M&&f?M.distance<=f.distance?M:f:M||f||null}}var sc=new At,Tr=new Xt,Rr=new Xt,js=new ft,xg=new $t,oc=new $t;function _g(n,t,e,i){_t.setBuffer(n._roots[t]);let r=vh(0,n,e,i);return _t.clearBuffer(),r}function vh(n,t,e,i,r=null){let{float32Array:s,uint16Array:o,uint32Array:a}=_t,l=n*2;if(r===null&&(e.boundingBox||e.computeBoundingBox(),xg.set(e.boundingBox.min,e.boundingBox.max,i),r=xg),St(l,o)){let u=t.geometry,h=u.index,d=u.attributes.position,g=e.index,x=e.attributes.position,v=Ut(n,a),y=Ft(l,o);if(js.copy(i).invert(),e.boundsTree)return Dt(n,s,oc),oc.matrix.copy(js),oc.needsUpdate=!0,e.boundsTree.shapecast({intersectsBounds:M=>oc.intersectsBox(M),intersectsTriangle:M=>{M.a.applyMatrix4(i),M.b.applyMatrix4(i),M.c.applyMatrix4(i),M.needsUpdate=!0;for(let m=v*3,f=(y+v)*3;m<f;m+=3)if(Bt(Rr,m,h,d),Rr.needsUpdate=!0,M.intersectsTriangle(Rr))return!0;return!1}});{let w=Kn(e);for(let M=v*3,m=(y+v)*3;M<m;M+=3){Bt(Tr,M,h,d),Tr.a.applyMatrix4(js),Tr.b.applyMatrix4(js),Tr.c.applyMatrix4(js),Tr.needsUpdate=!0;for(let f=0,_=w*3;f<_;f+=3)if(Bt(Rr,f,g,x),Rr.needsUpdate=!0,Tr.intersectsTriangle(Rr))return!0}}}else{let u=Rt(n),h=Ct(n,a);return Dt(u,s,sc),!!(r.intersectsBox(sc)&&vh(u,t,e,i,r)||(Dt(h,s,sc),r.intersectsBox(sc)&&vh(h,t,e,i,r)))}}var ac=new ft,bh=new $t,Ks=new $t,DS=new I,US=new I,BS=new I,FS=new I;function yg(n,t,e,i={},r={},s=0,o=1/0){t.boundingBox||t.computeBoundingBox(),bh.set(t.boundingBox.min,t.boundingBox.max,e),bh.needsUpdate=!0;let a=n.geometry,l=a.attributes.position,c=a.index,u=t.attributes.position,h=t.index,d=fe.getPrimitive(),g=fe.getPrimitive(),x=DS,v=US,y=null,w=null;r&&(y=BS,w=FS);let M=1/0,m=null,f=null;return ac.copy(e).invert(),Ks.matrix.copy(ac),n.shapecast({boundsTraverseOrder:_=>bh.distanceToBox(_),intersectsBounds:(_,p,R)=>R<M&&R<o?(p&&(Ks.min.copy(_.min),Ks.max.copy(_.max),Ks.needsUpdate=!0),!0):!1,intersectsRange:(_,p)=>{if(t.boundsTree)return t.boundsTree.shapecast({boundsTraverseOrder:E=>Ks.distanceToBox(E),intersectsBounds:(E,b,S)=>S<M&&S<o,intersectsRange:(E,b)=>{for(let S=E,A=E+b;S<A;S++){Bt(g,3*S,h,u),g.a.applyMatrix4(e),g.b.applyMatrix4(e),g.c.applyMatrix4(e),g.needsUpdate=!0;for(let T=_,C=_+p;T<C;T++){Bt(d,3*T,c,l),d.needsUpdate=!0;let P=d.distanceToTriangle(g,x,y);if(P<M&&(v.copy(x),w&&w.copy(y),M=P,m=T,f=S),P<s)return!0}}}});{let R=Kn(t);for(let E=0,b=R;E<b;E++){Bt(g,3*E,h,u),g.a.applyMatrix4(e),g.b.applyMatrix4(e),g.c.applyMatrix4(e),g.needsUpdate=!0;for(let S=_,A=_+p;S<A;S++){Bt(d,3*S,c,l),d.needsUpdate=!0;let T=d.distanceToTriangle(g,x,y);if(T<M&&(v.copy(x),w&&w.copy(y),M=T,m=S,f=E),T<s)return!0}}}}}),fe.releasePrimitive(d),fe.releasePrimitive(g),M===1/0?null:(i.point?i.point.copy(v):i.point=v.clone(),i.distance=M,i.faceIndex=m,r&&(r.point?r.point.copy(w):r.point=w.clone(),r.point.applyMatrix4(ac),v.applyMatrix4(ac),r.distance=v.sub(r.point).length(),r.faceIndex=f),i)}function vg(n,t=null){t&&Array.isArray(t)&&(t=new Set(t));let e=n.geometry,i=e.index?e.index.array:null,r=e.attributes.position,s,o,a,l,c=0,u=n._roots;for(let d=0,g=u.length;d<g;d++)s=u[d],o=new Uint32Array(s),a=new Uint16Array(s),l=new Float32Array(s),h(0,c),c+=s.byteLength;function h(d,g,x=!1){let v=d*2;if(St(v,a)){let y=Ut(d,o),w=Ft(v,a),M=1/0,m=1/0,f=1/0,_=-1/0,p=-1/0,R=-1/0;for(let E=y,b=y+w;E<b;E++){let S=3*n.resolveTriangleIndex(E);for(let A=0;A<3;A++){let T=S+A;T=i?i[T]:T;let C=r.getX(T),P=r.getY(T),N=r.getZ(T);C<M&&(M=C),C>_&&(_=C),P<m&&(m=P),P>p&&(p=P),N<f&&(f=N),N>R&&(R=N)}}return l[d+0]!==M||l[d+1]!==m||l[d+2]!==f||l[d+3]!==_||l[d+4]!==p||l[d+5]!==R?(l[d+0]=M,l[d+1]=m,l[d+2]=f,l[d+3]=_,l[d+4]=p,l[d+5]=R,!0):!1}else{let y=Rt(d),w=Ct(d,o),M=x,m=!1,f=!1;if(t){if(!M){let S=y/8+g/32,A=w/8+g/32;m=t.has(S),f=t.has(A),M=!m&&!f}}else m=!0,f=!0;let _=M||m,p=M||f,R=!1;_&&(R=h(y,g,M));let E=!1;p&&(E=h(w,g,M));let b=R||E;if(b)for(let S=0;S<3;S++){let A=y+S,T=w+S,C=l[A],P=l[A+3],N=l[T],D=l[T+3];l[d+S]=C<N?C:N,l[d+S+3]=P>D?P:D}return b}}}function bg(n,t,e,i,r,s,o){_t.setBuffer(n._roots[t]),Mh(0,n,e,i,r,s,o),_t.clearBuffer()}function Mh(n,t,e,i,r,s,o){let{float32Array:a,uint16Array:l,uint32Array:c}=_t,u=n*2;if(St(u,l)){let d=Ut(n,c),g=Ft(u,l);fg(t,e,i,d,g,r,s,o)}else{let d=Rt(n);Ge(d,a,i,s,o)&&Mh(d,t,e,i,r,s,o);let g=Ct(n,c);Ge(g,a,i,s,o)&&Mh(g,t,e,i,r,s,o)}}var OS=["x","y","z"];function Mg(n,t,e,i,r,s){_t.setBuffer(n._roots[t]);let o=wh(0,n,e,i,r,s);return _t.clearBuffer(),o}function wh(n,t,e,i,r,s){let{float32Array:o,uint16Array:a,uint32Array:l}=_t,c=n*2;if(St(c,a)){let h=Ut(n,l),d=Ft(c,a);return dg(t,e,i,h,d,r,s)}else{let h=yr(n,l),d=OS[h],x=i.direction[d]>=0,v,y;x?(v=Rt(n),y=Ct(n,l)):(v=Ct(n,l),y=Rt(n));let M=Ge(v,o,i,r,s)?wh(v,t,e,i,r,s):null;if(M){let _=M.point[d];if(x?_<=o[y+h]:_>=o[y+h+3])return M}let f=Ge(y,o,i,r,s)?wh(y,t,e,i,r,s):null;return M&&f?M.distance<=f.distance?M:f:M||f||null}}var cc=new At,Cr=new Xt,Ir=new Xt,Qs=new ft,wg=new $t,lc=new $t;function Sg(n,t,e,i){_t.setBuffer(n._roots[t]);let r=Sh(0,n,e,i);return _t.clearBuffer(),r}function Sh(n,t,e,i,r=null){let{float32Array:s,uint16Array:o,uint32Array:a}=_t,l=n*2;if(r===null&&(e.boundingBox||e.computeBoundingBox(),wg.set(e.boundingBox.min,e.boundingBox.max,i),r=wg),St(l,o)){let u=t.geometry,h=u.index,d=u.attributes.position,g=e.index,x=e.attributes.position,v=Ut(n,a),y=Ft(l,o);if(Qs.copy(i).invert(),e.boundsTree)return Dt(n,s,lc),lc.matrix.copy(Qs),lc.needsUpdate=!0,e.boundsTree.shapecast({intersectsBounds:M=>lc.intersectsBox(M),intersectsTriangle:M=>{M.a.applyMatrix4(i),M.b.applyMatrix4(i),M.c.applyMatrix4(i),M.needsUpdate=!0;for(let m=v,f=y+v;m<f;m++)if(Bt(Ir,3*t.resolveTriangleIndex(m),h,d),Ir.needsUpdate=!0,M.intersectsTriangle(Ir))return!0;return!1}});{let w=Kn(e);for(let M=v,m=y+v;M<m;M++){let f=t.resolveTriangleIndex(M);Bt(Cr,3*f,h,d),Cr.a.applyMatrix4(Qs),Cr.b.applyMatrix4(Qs),Cr.c.applyMatrix4(Qs),Cr.needsUpdate=!0;for(let _=0,p=w*3;_<p;_+=3)if(Bt(Ir,_,g,x),Ir.needsUpdate=!0,Cr.intersectsTriangle(Ir))return!0}}}else{let u=Rt(n),h=Ct(n,a);return Dt(u,s,cc),!!(r.intersectsBox(cc)&&Sh(u,t,e,i,r)||(Dt(h,s,cc),r.intersectsBox(cc)&&Sh(h,t,e,i,r)))}}var uc=new ft,Eh=new $t,to=new $t,kS=new I,zS=new I,VS=new I,HS=new I;function Eg(n,t,e,i={},r={},s=0,o=1/0){t.boundingBox||t.computeBoundingBox(),Eh.set(t.boundingBox.min,t.boundingBox.max,e),Eh.needsUpdate=!0;let a=n.geometry,l=a.attributes.position,c=a.index,u=t.attributes.position,h=t.index,d=fe.getPrimitive(),g=fe.getPrimitive(),x=kS,v=zS,y=null,w=null;r&&(y=VS,w=HS);let M=1/0,m=null,f=null;return uc.copy(e).invert(),to.matrix.copy(uc),n.shapecast({boundsTraverseOrder:_=>Eh.distanceToBox(_),intersectsBounds:(_,p,R)=>R<M&&R<o?(p&&(to.min.copy(_.min),to.max.copy(_.max),to.needsUpdate=!0),!0):!1,intersectsRange:(_,p)=>{if(t.boundsTree){let R=t.boundsTree;return R.shapecast({boundsTraverseOrder:E=>to.distanceToBox(E),intersectsBounds:(E,b,S)=>S<M&&S<o,intersectsRange:(E,b)=>{for(let S=E,A=E+b;S<A;S++){let T=R.resolveTriangleIndex(S);Bt(g,3*T,h,u),g.a.applyMatrix4(e),g.b.applyMatrix4(e),g.c.applyMatrix4(e),g.needsUpdate=!0;for(let C=_,P=_+p;C<P;C++){let N=n.resolveTriangleIndex(C);Bt(d,3*N,c,l),d.needsUpdate=!0;let D=d.distanceToTriangle(g,x,y);if(D<M&&(v.copy(x),w&&w.copy(y),M=D,m=C,f=S),D<s)return!0}}}})}else{let R=Kn(t);for(let E=0,b=R;E<b;E++){Bt(g,3*E,h,u),g.a.applyMatrix4(e),g.b.applyMatrix4(e),g.c.applyMatrix4(e),g.needsUpdate=!0;for(let S=_,A=_+p;S<A;S++){let T=n.resolveTriangleIndex(S);Bt(d,3*T,c,l),d.needsUpdate=!0;let C=d.distanceToTriangle(g,x,y);if(C<M&&(v.copy(x),w&&w.copy(y),M=C,m=S,f=E),C<s)return!0}}}}}),fe.releasePrimitive(d),fe.releasePrimitive(g),M===1/0?null:(i.point?i.point.copy(v):i.point=v.clone(),i.distance=M,i.faceIndex=m,r&&(r.point?r.point.copy(w):r.point=w.clone(),r.point.applyMatrix4(uc),v.applyMatrix4(uc),r.distance=v.sub(r.point).length(),r.faceIndex=f),i)}function Ah(n,t,e){return n===null?null:(n.point.applyMatrix4(t.matrixWorld),n.distance=n.point.distanceTo(e.ray.origin),n.object=t,n)}var hc=new $t,fc=new ge,Ag=new I,Tg=new ft,Rg=new I,Th=["getX","getY","getZ"],Pr=class n extends tc{static serialize(t,e={}){e={cloneBuffers:!0,...e};let i=t.geometry,r=t._roots,s=t._indirectBuffer,o=i.getIndex(),a={version:1,roots:null,index:null,indirectBuffer:null};return e.cloneBuffers?(a.roots=r.map(l=>l.slice()),a.index=o?o.array.slice():null,a.indirectBuffer=s?s.slice():null):(a.roots=r,a.index=o?o.array:null,a.indirectBuffer=s),a}static deserialize(t,e,i={}){i={setIndex:!0,indirect:!!t.indirectBuffer,...i};let{index:r,roots:s,indirectBuffer:o}=t;t.version||(console.warn("MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data."),l(s));let a=new n(e,{...i,[Xs]:!0});if(a._roots=s,a._indirectBuffer=o||null,i.setIndex){let c=e.getIndex();if(c===null){let u=new wt(t.index,1,!1);e.setIndex(u)}else c.array!==r&&(c.array.set(r),c.needsUpdate=!0)}return a;function l(c){for(let u=0;u<c.length;u++){let h=c[u],d=new Uint32Array(h),g=new Uint16Array(h);for(let x=0,v=h.byteLength/32;x<v;x++){let y=8*x,w=2*y;St(w,g)||(d[y+6]=d[y+6]/8-x)}}}}get primitiveStride(){return 3}get resolveTriangleIndex(){return this.resolvePrimitiveIndex}constructor(t,e={}){e.maxLeafTris&&(console.warn('MeshBVH: "maxLeafTris" option has been deprecated. Use maxLeafSize, instead.'),e={...e,maxLeafSize:e.maxLeafTris}),super(t,e)}shiftTriangleOffsets(t){return super.shiftPrimitiveOffsets(t)}writePrimitiveBounds(t,e,i){let r=this.geometry,s=this._indirectBuffer,o=r.attributes.position,a=r.index?r.index.array:null,c=(s?s[t]:t)*3,u=c+0,h=c+1,d=c+2;a&&(u=a[u],h=a[h],d=a[d]);for(let g=0;g<3;g++){let x=o[Th[g]](u),v=o[Th[g]](h),y=o[Th[g]](d),w=x;v<w&&(w=v),y<w&&(w=y);let M=x;v>M&&(M=v),y>M&&(M=y),e[i+g]=w,e[i+g+3]=M}return e}computePrimitiveBounds(t,e,i){let r=this.geometry,s=this._indirectBuffer,o=r.attributes.position,a=r.index?r.index.array:null,l=o.normalized;if(t<0||e+t-i.offset>i.length/6)throw new Error("MeshBVH: compute triangle bounds range is invalid.");let c=o.array,u=o.offset||0,h=3;o.isInterleavedBufferAttribute&&(h=o.data.stride);let d=["getX","getY","getZ"],g=i.offset;for(let x=t,v=t+e;x<v;x++){let w=(s?s[x]:x)*3,M=(x-g)*6,m=w+0,f=w+1,_=w+2;a&&(m=a[m],f=a[f],_=a[_]),l||(m=m*h+u,f=f*h+u,_=_*h+u);for(let p=0;p<3;p++){let R,E,b;l?(R=o[d[p]](m),E=o[d[p]](f),b=o[d[p]](_)):(R=c[m+p],E=c[f+p],b=c[_+p]);let S=R;E<S&&(S=E),b<S&&(S=b);let A=R;E>A&&(A=E),b>A&&(A=b);let T=(A-S)/2,C=p*2;i[M+C+0]=S+T,i[M+C+1]=T+(Math.abs(S)+T)*xr}}return i}raycastObject3D(t,e,i=[]){let{material:r}=t;if(r===void 0)return;Tg.copy(t.matrixWorld).invert(),fc.copy(e.ray).applyMatrix4(Tg),Rg.setFromMatrixScale(t.matrixWorld),Ag.copy(fc.direction).multiply(Rg);let s=Ag.length(),o=e.near/s,a=e.far/s;if(e.firstHitOnly===!0){let l=this.raycastFirst(fc,r,o,a);l=Ah(l,t,e),l&&i.push(l)}else{let l=this.raycast(fc,r,o,a);for(let c=0,u=l.length;c<u;c++){let h=Ah(l[c],t,e);h&&i.push(h)}}return i}refit(t=null){return(this.indirect?vg:hg)(this,t)}raycast(t,e=gr,i=0,r=1/0){let s=this._roots,o=[],a=this.indirect?bg:mg;for(let l=0,c=s.length;l<c;l++)a(this,l,e,t,o,i,r);return o}raycastFirst(t,e=gr,i=0,r=1/0){let s=this._roots,o=null,a=this.indirect?Mg:gg;for(let l=0,c=s.length;l<c;l++){let u=a(this,l,e,t,i,r);u!=null&&(o==null||u.distance<o.distance)&&(o=u)}return o}intersectsGeometry(t,e){let i=!1,r=this._roots,s=this.indirect?Sg:_g;for(let o=0,a=r.length;o<a&&(i=s(this,o,t,e),!i);o++);return i}shapecast(t){let e=fe.getPrimitive(),i=super.shapecast({...t,intersectsPrimitive:t.intersectsTriangle,scratchPrimitive:e,iterate:this.indirect?pg:ug});return fe.releasePrimitive(e),i}bvhcast(t,e,i){let{intersectsRanges:r,intersectsTriangles:s}=i,o=fe.getPrimitive(),a=this.geometry.index,l=this.geometry.attributes.position,c=this.indirect?x=>{let v=this.resolveTriangleIndex(x);Bt(o,v*3,a,l)}:x=>{Bt(o,x*3,a,l)},u=fe.getPrimitive(),h=t.geometry.index,d=t.geometry.attributes.position,g=t.indirect?x=>{let v=t.resolveTriangleIndex(x);Bt(u,v*3,h,d)}:x=>{Bt(u,x*3,h,d)};if(s){if(!(t instanceof n))throw new Error('MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.');let x=(v,y,w,M,m,f,_,p)=>{for(let R=w,E=w+M;R<E;R++){g(R),u.a.applyMatrix4(e),u.b.applyMatrix4(e),u.c.applyMatrix4(e),u.needsUpdate=!0;for(let b=v,S=v+y;b<S;b++)if(c(b),o.needsUpdate=!0,s(o,u,b,R,m,f,_,p))return!0}return!1};if(r){let v=r;r=function(y,w,M,m,f,_,p,R){return v(y,w,M,m,f,_,p,R)?!0:x(y,w,M,m,f,_,p,R)}}else r=x}return super.bvhcast(t,e,{intersectsRanges:r})}intersectsBox(t,e){return hc.set(t.min,t.max,e),hc.needsUpdate=!0,this.shapecast({intersectsBounds:i=>hc.intersectsBox(i),intersectsTriangle:i=>hc.intersectsTriangle(i)})}intersectsSphere(t){return this.shapecast({intersectsBounds:e=>t.intersectsBox(e),intersectsTriangle:e=>e.intersectsSphere(t)})}closestPointToGeometry(t,e,i={},r={},s=0,o=1/0){return(this.indirect?Eg:yg)(this,t,e,i,r,s,o)}closestPointToPoint(t,e={},i=0,r=1/0){return ng(this,t,e,i,r)}};var Cg=Math.pow(10,-Math.log10(1e-6)),GS=5e-7*Cg;function Ze(n){return~~(n*Cg+GS)}function Ig(n){return`${Ze(n.x)},${Ze(n.y)}`}function Rh(n){return`${Ze(n.x)},${Ze(n.y)},${Ze(n.z)}`}function Pg(n){return`${Ze(n.x)},${Ze(n.y)},${Ze(n.z)},${Ze(n.w)}`}function Ng(n,t,e){e.direction.subVectors(t,n).normalize();let i=n.dot(e.direction);return e.origin.copy(n).addScaledVector(e.direction,-i),e}function dc(){return typeof SharedArrayBuffer<"u"}function Lg(n){if(n.buffer instanceof SharedArrayBuffer)return n;let t=n.constructor,e=n.buffer,i=new SharedArrayBuffer(e.byteLength),r=new Uint8Array(e);return new Uint8Array(i).set(r,0),new t(i)}function WS(n){return n.index?n.index.count:n.attributes.position.count}function Nr(n){return WS(n)/3}var XS=1e-8,$S=new I;function Ug(n){return~~(n/3)}function Bg(n){return n%3}function Dg(n,t){return n.start-t.start}function Ch(n,t){return $S.subVectors(t,n.origin).dot(n.direction)}function Fg(n,t,e,i=XS){n.sort(Dg),t.sort(Dg);for(let a=0;a<n.length;a++){let l=n[a];for(let c=0;c<t.length;c++){let u=t[c];if(!(u.start>l.end)){if(l.end<u.start||u.end<l.start)continue;if(l.start<=u.start&&l.end>=u.end)s(u.end,l.end)||n.splice(a+1,0,{start:u.end,end:l.end,index:l.index}),l.end=u.start,u.start=0,u.end=0;else if(l.start>=u.start&&l.end<=u.end)s(l.end,u.end)||t.splice(c+1,0,{start:l.end,end:u.end,index:u.index}),u.end=l.start,l.start=0,l.end=0;else if(l.start<=u.start&&l.end<=u.end){let h=l.end;l.end=u.start,u.start=h}else if(l.start>=u.start&&l.end>=u.end){let h=u.end;u.end=l.start,l.start=h}else throw new Error}if(e.has(l.index)||e.set(l.index,[]),e.has(u.index)||e.set(u.index,[]),e.get(l.index).push(u.index),e.get(u.index).push(l.index),o(u)&&(t.splice(c,1),c--),o(l)){n.splice(a,1),a--;break}}}r(n),r(t);function r(a){for(let l=0;l<a.length;l++)o(a[l])&&(a.splice(l,1),l--)}function s(a,l){return Math.abs(l-a)<i}function o(a){return Math.abs(a.end-a.start)<i}}var pc=class{constructor(){this._rays=[]}addRay(t){this._rays.push(t)}findClosestRay(t){let e=this._rays,i=t.clone();i.direction.multiplyScalar(-1);let r=1/0,s=null;for(let l=0,c=e.length;l<c;l++){let u=e[l];if(o(u,t)&&o(u,i))continue;let h=a(u,t),d=a(u,i),g=Math.min(h,d);g<r&&(r=g,s=u)}return s;function o(l,c){let u=l.origin.distanceTo(c.origin)>1e-5;return l.direction.angleTo(c.direction)>1e-4||u}function a(l,c){let u=l.origin.distanceTo(c.origin),h=l.direction.angleTo(c.direction);return u/1e-5+h/1e-4}}};var Ih=new I,Ph=new I,mc=new ge;function Og(n,t,e){let i=n.attributes,r=n.index,s=i.position,o=new Map,a=new Map,l=Array.from(t),c=new pc;for(let u=0,h=l.length;u<h;u++){let d=l[u],g=Ug(d),x=Bg(d),v=3*g+x,y=3*g+(x+1)%3;r&&(v=r.getX(v),y=r.getX(y)),Ih.fromBufferAttribute(s,v),Ph.fromBufferAttribute(s,y),Ng(Ih,Ph,mc);let w,M=c.findClosestRay(mc);M===null&&(M=mc.clone(),c.addRay(M)),a.has(M)||a.set(M,{forward:[],reverse:[],ray:M}),w=a.get(M);let m=Ch(M,Ih),f=Ch(M,Ph);m>f&&([m,f]=[f,m]),mc.direction.dot(M.direction)<0?w.reverse.push({start:m,end:f,index:d}):w.forward.push({start:m,end:f,index:d})}return a.forEach(({forward:u,reverse:h},d)=>{Fg(u,h,o,e),u.length===0&&h.length===0&&a.delete(d)}),{disjointConnectivityMap:o,fragmentMap:a}}var qS=new et,Nh=new I,YS=new Se,Lh=["","",""],Lr=class{constructor(){this.data=null,this.disjointConnections=null,this.unmatchedDisjointEdges=null,this.unmatchedEdges=-1,this.matchedEdges=-1,this.useDrawRange=!0,this.useAllAttributes=!1,this.matchDisjointEdges=!1,this.degenerateEpsilon=1e-8}getSiblingTriangleIndex(t,e){let i=this.data[t*3+e];return i===-1?-1:~~(i/3)}getSiblingEdgeIndex(t,e){let i=this.data[t*3+e];return i===-1?-1:i%3}getDisjointSiblingTriangleIndices(t,e){let i=t*3+e,r=this.disjointConnections.get(i);return r?r.map(s=>~~(s/3)):[]}getDisjointSiblingEdgeIndices(t,e){let i=t*3+e,r=this.disjointConnections.get(i);return r?r.map(s=>s%3):[]}isFullyConnected(){return this.unmatchedEdges===0}updateFrom(t){let{useAllAttributes:e,useDrawRange:i,matchDisjointEdges:r,degenerateEpsilon:s}=this,o=e?m:M,a=new Map,{attributes:l}=t,c=e?Object.keys(l):null,u=t.index,h=l.position,d=Nr(t),g=d,x=0;i&&(x=t.drawRange.start,t.drawRange.count!==1/0&&(d=~~(t.drawRange.count/3)));let v=this.data;(!v||v.length<3*g)&&(v=new Int32Array(3*g)),v.fill(-1);let y=0,w=new Set;for(let f=x,_=d*3+x;f<_;f+=3){let p=f;for(let R=0;R<3;R++){let E=p+R;u&&(E=u.getX(E)),Lh[R]=o(E)}for(let R=0;R<3;R++){let E=(R+1)%3,b=Lh[R],S=Lh[E],A=`${S}_${b}`;if(a.has(A)){let T=p+R,C=a.get(A);v[T]=C,v[C]=T,a.delete(A),y+=2,w.delete(C)}else{let T=`${b}_${S}`,C=p+R;a.set(T,C),w.add(C)}}}if(r){let{fragmentMap:f,disjointConnectivityMap:_}=Og(t,w,s);w.clear(),f.forEach(({forward:p,reverse:R})=>{p.forEach(({index:E})=>w.add(E)),R.forEach(({index:E})=>w.add(E))}),this.unmatchedDisjointEdges=f,this.disjointConnections=_,y=d*3-w.size}this.matchedEdges=y,this.unmatchedEdges=w.size,this.data=v;function M(f){return Nh.fromBufferAttribute(h,f),Rh(Nh)}function m(f){let _="";for(let p=0,R=c.length;p<R;p++){let E=l[c[p]],b;switch(E.itemSize){case 1:b=Ze(E.getX(f));break;case 2:b=Ig(qS.fromBufferAttribute(E,f));break;case 3:b=Rh(Nh.fromBufferAttribute(E,f));break;case 4:b=Pg(YS.fromBufferAttribute(E,f));break}_!==""&&(_+="|"),_+=b}return _}}};var Qn=class extends wn{constructor(...t){super(...t),this.isBrush=!0,this._previousMatrix=new ft,this._previousMatrix.elements.fill(0),this._halfEdges=null,this._boundsTree=null,this._groupIndices=null,this._hash=null}markUpdated(){this._previousMatrix.copy(this.matrix)}isDirty(){let{matrix:t,_previousMatrix:e}=this,i=t.elements,r=e.elements;for(let s=0;s<16;s++)if(i[s]!==r[s])return!0;return!1}prepareGeometry(){let t=this.geometry,e=t.attributes,i=dc(),r=t.index,s=t.attributes.position,o=r?`${r.uuid}_${r.count}_${r.version}`:"-1_-1_-1",a=`${s.uuid}_${s.count}_${s.version}`,l=`${t.uuid}_${o}_${a}`;if(this._hash===l)return;if(this._hash=l,i)for(let d in e){let g=e[d];if(g.isInterleavedBufferAttribute)throw new Error("Brush: InterleavedBufferAttributes are not supported.");g.array=Lg(g.array)}t.boundsTree=new Pr(t,{maxLeafSize:3,indirect:!0,useSharedArrayBuffer:i}),t.halfEdges||(t.halfEdges=new Lr),t.halfEdges.updateFrom(t);let c=Nr(t);(!t.groupIndices||t.groupIndices.length!==c)&&(t.groupIndices=new Uint16Array(c));let u=t.groupIndices,h=t.groups;for(let d=0,g=h.length;d<g;d++){let{start:x,count:v}=h[d];for(let y=x/3,w=(x+v)/3;y<w;y++)u[y]=d}}disposeCacheData(){let{geometry:t}=this;t.halfEdges=null,t.boundsTree=null,t.groupIndices=null}};var ZS=Object.getOwnPropertyNames,Ce=(n,t)=>function(){return t||(0,n[ZS(n)[0]])((t={exports:{}}).exports,t),t.exports},gc=Ce({"node_modules/binary-search-bounds/search-bounds.js"(n,t){"use strict";function e(l,c,u,h,d){for(var g=d+1;h<=d;){var x=h+d>>>1,v=l[x],y=u!==void 0?u(v,c):v-c;y>=0?(g=x,d=x-1):h=x+1}return g}function i(l,c,u,h,d){for(var g=d+1;h<=d;){var x=h+d>>>1,v=l[x],y=u!==void 0?u(v,c):v-c;y>0?(g=x,d=x-1):h=x+1}return g}function r(l,c,u,h,d){for(var g=h-1;h<=d;){var x=h+d>>>1,v=l[x],y=u!==void 0?u(v,c):v-c;y<0?(g=x,h=x+1):d=x-1}return g}function s(l,c,u,h,d){for(var g=h-1;h<=d;){var x=h+d>>>1,v=l[x],y=u!==void 0?u(v,c):v-c;y<=0?(g=x,h=x+1):d=x-1}return g}function o(l,c,u,h,d){for(;h<=d;){var g=h+d>>>1,x=l[g],v=u!==void 0?u(x,c):x-c;if(v===0)return g;v<=0?h=g+1:d=g-1}return-1}function a(l,c,u,h,d,g){return typeof u=="function"?g(l,c,u,h===void 0?0:h|0,d===void 0?l.length-1:d|0):g(l,c,void 0,u===void 0?0:u|0,h===void 0?l.length-1:h|0)}t.exports={ge:function(l,c,u,h,d){return a(l,c,u,h,d,e)},gt:function(l,c,u,h,d){return a(l,c,u,h,d,i)},lt:function(l,c,u,h,d){return a(l,c,u,h,d,r)},le:function(l,c,u,h,d){return a(l,c,u,h,d,s)},eq:function(l,c,u,h,d){return a(l,c,u,h,d,o)}}}}),Dh=Ce({"node_modules/two-product/two-product.js"(n,t){"use strict";t.exports=i;var e=+(Math.pow(2,27)+1);function i(r,s,o){var a=r*s,l=e*r,c=l-r,u=l-c,h=r-u,d=e*s,g=d-s,x=d-g,v=s-x,y=a-u*x,w=y-h*x,M=w-u*v,m=h*v-M;return o?(o[0]=m,o[1]=a,o):[m,a]}}}),kg=Ce({"node_modules/robust-sum/robust-sum.js"(n,t){"use strict";t.exports=i;function e(r,s){var o=r+s,a=o-r,l=o-a,c=s-a,u=r-l,h=u+c;return h?[h,o]:[o]}function i(r,s){var o=r.length|0,a=s.length|0;if(o===1&&a===1)return e(r[0],s[0]);var l=o+a,c=new Array(l),u=0,h=0,d=0,g=Math.abs,x=r[h],v=g(x),y=s[d],w=g(y),M,m;v<w?(m=x,h+=1,h<o&&(x=r[h],v=g(x))):(m=y,d+=1,d<a&&(y=s[d],w=g(y))),h<o&&v<w||d>=a?(M=x,h+=1,h<o&&(x=r[h],v=g(x))):(M=y,d+=1,d<a&&(y=s[d],w=g(y)));for(var f=M+m,_=f-M,p=m-_,R=p,E=f,b,S,A,T,C;h<o&&d<a;)v<w?(M=x,h+=1,h<o&&(x=r[h],v=g(x))):(M=y,d+=1,d<a&&(y=s[d],w=g(y))),m=R,f=M+m,_=f-M,p=m-_,p&&(c[u++]=p),b=E+f,S=b-E,A=b-S,T=f-S,C=E-A,R=C+T,E=b;for(;h<o;)M=x,m=R,f=M+m,_=f-M,p=m-_,p&&(c[u++]=p),b=E+f,S=b-E,A=b-S,T=f-S,C=E-A,R=C+T,E=b,h+=1,h<o&&(x=r[h]);for(;d<a;)M=y,m=R,f=M+m,_=f-M,p=m-_,p&&(c[u++]=p),b=E+f,S=b-E,A=b-S,T=f-S,C=E-A,R=C+T,E=b,d+=1,d<a&&(y=s[d]);return R&&(c[u++]=R),E&&(c[u++]=E),u||(c[u++]=0),c.length=u,c}}}),JS=Ce({"node_modules/two-sum/two-sum.js"(n,t){"use strict";t.exports=e;function e(i,r,s){var o=i+r,a=o-i,l=o-a,c=r-a,u=i-l;return s?(s[0]=u+c,s[1]=o,s):[u+c,o]}}}),zg=Ce({"node_modules/robust-scale/robust-scale.js"(n,t){"use strict";var e=Dh(),i=JS();t.exports=r;function r(s,o){var a=s.length;if(a===1){var l=e(s[0],o);return l[0]?l:[l[1]]}var c=new Array(2*a),u=[.1,.1],h=[.1,.1],d=0;e(s[0],o,u),u[0]&&(c[d++]=u[0]);for(var g=1;g<a;++g){e(s[g],o,h);var x=u[1];i(x,h[0],u),u[0]&&(c[d++]=u[0]);var v=h[1],y=u[1],w=v+y,M=w-v,m=y-M;u[1]=w,m&&(c[d++]=m)}return u[1]&&(c[d++]=u[1]),d===0&&(c[d++]=0),c.length=d,c}}}),Vg=Ce({"node_modules/robust-subtract/robust-diff.js"(n,t){"use strict";t.exports=i;function e(r,s){var o=r+s,a=o-r,l=o-a,c=s-a,u=r-l,h=u+c;return h?[h,o]:[o]}function i(r,s){var o=r.length|0,a=s.length|0;if(o===1&&a===1)return e(r[0],-s[0]);var l=o+a,c=new Array(l),u=0,h=0,d=0,g=Math.abs,x=r[h],v=g(x),y=-s[d],w=g(y),M,m;v<w?(m=x,h+=1,h<o&&(x=r[h],v=g(x))):(m=y,d+=1,d<a&&(y=-s[d],w=g(y))),h<o&&v<w||d>=a?(M=x,h+=1,h<o&&(x=r[h],v=g(x))):(M=y,d+=1,d<a&&(y=-s[d],w=g(y)));for(var f=M+m,_=f-M,p=m-_,R=p,E=f,b,S,A,T,C;h<o&&d<a;)v<w?(M=x,h+=1,h<o&&(x=r[h],v=g(x))):(M=y,d+=1,d<a&&(y=-s[d],w=g(y))),m=R,f=M+m,_=f-M,p=m-_,p&&(c[u++]=p),b=E+f,S=b-E,A=b-S,T=f-S,C=E-A,R=C+T,E=b;for(;h<o;)M=x,m=R,f=M+m,_=f-M,p=m-_,p&&(c[u++]=p),b=E+f,S=b-E,A=b-S,T=f-S,C=E-A,R=C+T,E=b,h+=1,h<o&&(x=r[h]);for(;d<a;)M=y,m=R,f=M+m,_=f-M,p=m-_,p&&(c[u++]=p),b=E+f,S=b-E,A=b-S,T=f-S,C=E-A,R=C+T,E=b,d+=1,d<a&&(y=-s[d]);return R&&(c[u++]=R),E&&(c[u++]=E),u||(c[u++]=0),c.length=u,c}}}),jS=Ce({"node_modules/robust-orientation/orientation.js"(n,t){"use strict";var e=Dh(),i=kg(),r=zg(),s=Vg(),o=5,a=11102230246251565e-32,l=(3+16*a)*a,c=(7+56*a)*a;function u(f,_,p,R){return function(b,S,A){var T=f(f(_(S[1],A[0]),_(-A[1],S[0])),f(_(b[1],S[0]),_(-S[1],b[0]))),C=f(_(b[1],A[0]),_(-A[1],b[0])),P=R(T,C);return P[P.length-1]}}function h(f,_,p,R){return function(b,S,A,T){var C=f(f(p(f(_(A[1],T[0]),_(-T[1],A[0])),S[2]),f(p(f(_(S[1],T[0]),_(-T[1],S[0])),-A[2]),p(f(_(S[1],A[0]),_(-A[1],S[0])),T[2]))),f(p(f(_(S[1],T[0]),_(-T[1],S[0])),b[2]),f(p(f(_(b[1],T[0]),_(-T[1],b[0])),-S[2]),p(f(_(b[1],S[0]),_(-S[1],b[0])),T[2])))),P=f(f(p(f(_(A[1],T[0]),_(-T[1],A[0])),b[2]),f(p(f(_(b[1],T[0]),_(-T[1],b[0])),-A[2]),p(f(_(b[1],A[0]),_(-A[1],b[0])),T[2]))),f(p(f(_(S[1],A[0]),_(-A[1],S[0])),b[2]),f(p(f(_(b[1],A[0]),_(-A[1],b[0])),-S[2]),p(f(_(b[1],S[0]),_(-S[1],b[0])),A[2])))),N=R(C,P);return N[N.length-1]}}function d(f,_,p,R){return function(b,S,A,T,C){var P=f(f(f(p(f(p(f(_(T[1],C[0]),_(-C[1],T[0])),A[2]),f(p(f(_(A[1],C[0]),_(-C[1],A[0])),-T[2]),p(f(_(A[1],T[0]),_(-T[1],A[0])),C[2]))),S[3]),f(p(f(p(f(_(T[1],C[0]),_(-C[1],T[0])),S[2]),f(p(f(_(S[1],C[0]),_(-C[1],S[0])),-T[2]),p(f(_(S[1],T[0]),_(-T[1],S[0])),C[2]))),-A[3]),p(f(p(f(_(A[1],C[0]),_(-C[1],A[0])),S[2]),f(p(f(_(S[1],C[0]),_(-C[1],S[0])),-A[2]),p(f(_(S[1],A[0]),_(-A[1],S[0])),C[2]))),T[3]))),f(p(f(p(f(_(A[1],T[0]),_(-T[1],A[0])),S[2]),f(p(f(_(S[1],T[0]),_(-T[1],S[0])),-A[2]),p(f(_(S[1],A[0]),_(-A[1],S[0])),T[2]))),-C[3]),f(p(f(p(f(_(T[1],C[0]),_(-C[1],T[0])),S[2]),f(p(f(_(S[1],C[0]),_(-C[1],S[0])),-T[2]),p(f(_(S[1],T[0]),_(-T[1],S[0])),C[2]))),b[3]),p(f(p(f(_(T[1],C[0]),_(-C[1],T[0])),b[2]),f(p(f(_(b[1],C[0]),_(-C[1],b[0])),-T[2]),p(f(_(b[1],T[0]),_(-T[1],b[0])),C[2]))),-S[3])))),f(f(p(f(p(f(_(S[1],C[0]),_(-C[1],S[0])),b[2]),f(p(f(_(b[1],C[0]),_(-C[1],b[0])),-S[2]),p(f(_(b[1],S[0]),_(-S[1],b[0])),C[2]))),T[3]),f(p(f(p(f(_(S[1],T[0]),_(-T[1],S[0])),b[2]),f(p(f(_(b[1],T[0]),_(-T[1],b[0])),-S[2]),p(f(_(b[1],S[0]),_(-S[1],b[0])),T[2]))),-C[3]),p(f(p(f(_(A[1],T[0]),_(-T[1],A[0])),S[2]),f(p(f(_(S[1],T[0]),_(-T[1],S[0])),-A[2]),p(f(_(S[1],A[0]),_(-A[1],S[0])),T[2]))),b[3]))),f(p(f(p(f(_(A[1],T[0]),_(-T[1],A[0])),b[2]),f(p(f(_(b[1],T[0]),_(-T[1],b[0])),-A[2]),p(f(_(b[1],A[0]),_(-A[1],b[0])),T[2]))),-S[3]),f(p(f(p(f(_(S[1],T[0]),_(-T[1],S[0])),b[2]),f(p(f(_(b[1],T[0]),_(-T[1],b[0])),-S[2]),p(f(_(b[1],S[0]),_(-S[1],b[0])),T[2]))),A[3]),p(f(p(f(_(S[1],A[0]),_(-A[1],S[0])),b[2]),f(p(f(_(b[1],A[0]),_(-A[1],b[0])),-S[2]),p(f(_(b[1],S[0]),_(-S[1],b[0])),A[2]))),-T[3]))))),N=f(f(f(p(f(p(f(_(T[1],C[0]),_(-C[1],T[0])),A[2]),f(p(f(_(A[1],C[0]),_(-C[1],A[0])),-T[2]),p(f(_(A[1],T[0]),_(-T[1],A[0])),C[2]))),b[3]),p(f(p(f(_(T[1],C[0]),_(-C[1],T[0])),b[2]),f(p(f(_(b[1],C[0]),_(-C[1],b[0])),-T[2]),p(f(_(b[1],T[0]),_(-T[1],b[0])),C[2]))),-A[3])),f(p(f(p(f(_(A[1],C[0]),_(-C[1],A[0])),b[2]),f(p(f(_(b[1],C[0]),_(-C[1],b[0])),-A[2]),p(f(_(b[1],A[0]),_(-A[1],b[0])),C[2]))),T[3]),p(f(p(f(_(A[1],T[0]),_(-T[1],A[0])),b[2]),f(p(f(_(b[1],T[0]),_(-T[1],b[0])),-A[2]),p(f(_(b[1],A[0]),_(-A[1],b[0])),T[2]))),-C[3]))),f(f(p(f(p(f(_(A[1],C[0]),_(-C[1],A[0])),S[2]),f(p(f(_(S[1],C[0]),_(-C[1],S[0])),-A[2]),p(f(_(S[1],A[0]),_(-A[1],S[0])),C[2]))),b[3]),p(f(p(f(_(A[1],C[0]),_(-C[1],A[0])),b[2]),f(p(f(_(b[1],C[0]),_(-C[1],b[0])),-A[2]),p(f(_(b[1],A[0]),_(-A[1],b[0])),C[2]))),-S[3])),f(p(f(p(f(_(S[1],C[0]),_(-C[1],S[0])),b[2]),f(p(f(_(b[1],C[0]),_(-C[1],b[0])),-S[2]),p(f(_(b[1],S[0]),_(-S[1],b[0])),C[2]))),A[3]),p(f(p(f(_(S[1],A[0]),_(-A[1],S[0])),b[2]),f(p(f(_(b[1],A[0]),_(-A[1],b[0])),-S[2]),p(f(_(b[1],S[0]),_(-S[1],b[0])),A[2]))),-C[3])))),D=R(P,N);return D[D.length-1]}}function g(f){var _=f===3?u:f===4?h:d;return _(i,e,r,s)}var x=g(3),v=g(4),y=[function(){return 0},function(){return 0},function(_,p){return p[0]-_[0]},function(_,p,R){var E=(_[1]-R[1])*(p[0]-R[0]),b=(_[0]-R[0])*(p[1]-R[1]),S=E-b,A;if(E>0){if(b<=0)return S;A=E+b}else if(E<0){if(b>=0)return S;A=-(E+b)}else return S;var T=l*A;return S>=T||S<=-T?S:x(_,p,R)},function(_,p,R,E){var b=_[0]-E[0],S=p[0]-E[0],A=R[0]-E[0],T=_[1]-E[1],C=p[1]-E[1],P=R[1]-E[1],N=_[2]-E[2],D=p[2]-E[2],U=R[2]-E[2],B=S*P,F=A*C,$=A*T,W=b*P,H=b*C,j=S*T,st=N*(B-F)+D*($-W)+U*(H-j),q=(Math.abs(B)+Math.abs(F))*Math.abs(N)+(Math.abs($)+Math.abs(W))*Math.abs(D)+(Math.abs(H)+Math.abs(j))*Math.abs(U),nt=c*q;return st>nt||-st>nt?st:v(_,p,R,E)}];function w(f){var _=y[f.length];return _||(_=y[f.length]=g(f.length)),_.apply(void 0,f)}function M(f,_,p,R,E,b,S){return function(T,C,P,N,D){switch(arguments.length){case 0:case 1:return 0;case 2:return R(T,C);case 3:return E(T,C,P);case 4:return b(T,C,P,N);case 5:return S(T,C,P,N,D)}for(var U=new Array(arguments.length),B=0;B<arguments.length;++B)U[B]=arguments[B];return f(U)}}function m(){for(;y.length<=o;)y.push(g(y.length));t.exports=M.apply(void 0,[w].concat(y));for(var f=0;f<=o;++f)t.exports[f]=y[f]}m()}}),KS=Ce({"node_modules/cdt2d/lib/monotone.js"(n,t){"use strict";var e=gc(),i=jS()[3],r=0,s=1,o=2;t.exports=v;function a(y,w,M,m,f){this.a=y,this.b=w,this.idx=M,this.lowerIds=m,this.upperIds=f}function l(y,w,M,m){this.a=y,this.b=w,this.type=M,this.idx=m}function c(y,w){var M=y.a[0]-w.a[0]||y.a[1]-w.a[1]||y.type-w.type;return M||y.type!==r&&(M=i(y.a,y.b,w.b),M)?M:y.idx-w.idx}function u(y,w){return i(y.a,y.b,w)}function h(y,w,M,m,f){for(var _=e.lt(w,m,u),p=e.gt(w,m,u),R=_;R<p;++R){for(var E=w[R],b=E.lowerIds,A=b.length;A>1&&i(M[b[A-2]],M[b[A-1]],m)>0;)y.push([b[A-1],b[A-2],f]),A-=1;b.length=A,b.push(f);for(var S=E.upperIds,A=S.length;A>1&&i(M[S[A-2]],M[S[A-1]],m)<0;)y.push([S[A-2],S[A-1],f]),A-=1;S.length=A,S.push(f)}}function d(y,w){var M;return y.a[0]<w.a[0]?M=i(y.a,y.b,w.a):M=i(w.b,w.a,y.a),M||(w.b[0]<y.b[0]?M=i(y.a,y.b,w.b):M=i(w.b,w.a,y.b),M||y.idx-w.idx)}function g(y,w,M){var m=e.le(y,M,d),f=y[m],_=f.upperIds,p=_[_.length-1];f.upperIds=[p],y.splice(m+1,0,new a(M.a,M.b,M.idx,[p],_))}function x(y,w,M){var m=M.a;M.a=M.b,M.b=m;var f=e.eq(y,M,d),_=y[f],p=y[f-1];p.upperIds=_.upperIds,y.splice(f,1)}function v(y,w){for(var M=y.length,m=w.length,f=[],_=0;_<M;++_)f.push(new l(y[_],null,r,_));for(var _=0;_<m;++_){var p=w[_],R=y[p[0]],E=y[p[1]];R[0]<E[0]?f.push(new l(R,E,o,_),new l(E,R,s,_)):R[0]>E[0]&&f.push(new l(E,R,o,_),new l(R,E,s,_))}f.sort(c);for(var b=f[0].a[0]-(1+Math.abs(f[0].a[0]))*Math.pow(2,-52),S=[new a([b,1],[b,0],-1,[],[],[],[])],A=[],_=0,T=f.length;_<T;++_){var C=f[_],P=C.type;P===r?h(A,S,y,C.a,C.idx):P===o?g(S,y,C):x(S,y,C)}return A}}}),QS=Ce({"node_modules/cdt2d/lib/triangulation.js"(n,t){"use strict";var e=gc();t.exports=o;function i(a,l){this.stars=a,this.edges=l}var r=i.prototype;function s(a,l,c){for(var u=1,h=a.length;u<h;u+=2)if(a[u-1]===l&&a[u]===c){a[u-1]=a[h-2],a[u]=a[h-1],a.length=h-2;return}}r.isConstraint=(function(){var a=[0,0];function l(c,u){return c[0]-u[0]||c[1]-u[1]}return function(c,u){return a[0]=Math.min(c,u),a[1]=Math.max(c,u),e.eq(this.edges,a,l)>=0}})(),r.removeTriangle=function(a,l,c){var u=this.stars;s(u[a],l,c),s(u[l],c,a),s(u[c],a,l)},r.addTriangle=function(a,l,c){var u=this.stars;u[a].push(l,c),u[l].push(c,a),u[c].push(a,l)},r.opposite=function(a,l){for(var c=this.stars[l],u=1,h=c.length;u<h;u+=2)if(c[u]===a)return c[u-1];return-1},r.flip=function(a,l){var c=this.opposite(a,l),u=this.opposite(l,a);this.removeTriangle(a,l,c),this.removeTriangle(l,a,u),this.addTriangle(a,u,c),this.addTriangle(l,c,u)},r.edges=function(){for(var a=this.stars,l=[],c=0,u=a.length;c<u;++c)for(var h=a[c],d=0,g=h.length;d<g;d+=2)l.push([h[d],h[d+1]]);return l},r.cells=function(){for(var a=this.stars,l=[],c=0,u=a.length;c<u;++c)for(var h=a[c],d=0,g=h.length;d<g;d+=2){var x=h[d],v=h[d+1];c<Math.min(x,v)&&l.push([c,x,v])}return l};function o(a,l){for(var c=new Array(a),u=0;u<a;++u)c[u]=[];return new i(c,l)}}}),tE=Ce({"node_modules/robust-in-sphere/in-sphere.js"(n,t){"use strict";var e=Dh(),i=kg(),r=Vg(),s=zg(),o=6;function a(m){var f=m===3?h:m===4?d:m===5?g:x;return f(i,r,e,s)}function l(){return 0}function c(){return 0}function u(){return 0}function h(m,f,_,p){function R(E,b,S){var A=_(E[0],E[0]),T=p(A,b[0]),C=p(A,S[0]),P=_(b[0],b[0]),N=p(P,E[0]),D=p(P,S[0]),U=_(S[0],S[0]),B=p(U,E[0]),F=p(U,b[0]),$=m(f(F,D),f(N,T)),W=f(B,C),H=f($,W);return H[H.length-1]}return R}function d(m,f,_,p){function R(E,b,S,A){var T=m(_(E[0],E[0]),_(E[1],E[1])),C=p(T,b[0]),P=p(T,S[0]),N=p(T,A[0]),D=m(_(b[0],b[0]),_(b[1],b[1])),U=p(D,E[0]),B=p(D,S[0]),F=p(D,A[0]),$=m(_(S[0],S[0]),_(S[1],S[1])),W=p($,E[0]),H=p($,b[0]),j=p($,A[0]),st=m(_(A[0],A[0]),_(A[1],A[1])),q=p(st,E[0]),nt=p(st,b[0]),L=p(st,S[0]),it=m(m(p(f(L,j),b[1]),m(p(f(nt,F),-S[1]),p(f(H,B),A[1]))),m(p(f(nt,F),E[1]),m(p(f(q,N),-b[1]),p(f(U,C),A[1])))),G=m(m(p(f(L,j),E[1]),m(p(f(q,N),-S[1]),p(f(W,P),A[1]))),m(p(f(H,B),E[1]),m(p(f(W,P),-b[1]),p(f(U,C),S[1])))),X=f(it,G);return X[X.length-1]}return R}function g(m,f,_,p){function R(E,b,S,A,T){var C=m(_(E[0],E[0]),m(_(E[1],E[1]),_(E[2],E[2]))),P=p(C,b[0]),N=p(C,S[0]),D=p(C,A[0]),U=p(C,T[0]),B=m(_(b[0],b[0]),m(_(b[1],b[1]),_(b[2],b[2]))),F=p(B,E[0]),$=p(B,S[0]),W=p(B,A[0]),H=p(B,T[0]),j=m(_(S[0],S[0]),m(_(S[1],S[1]),_(S[2],S[2]))),st=p(j,E[0]),q=p(j,b[0]),nt=p(j,A[0]),L=p(j,T[0]),it=m(_(A[0],A[0]),m(_(A[1],A[1]),_(A[2],A[2]))),G=p(it,E[0]),X=p(it,b[0]),J=p(it,S[0]),tt=p(it,T[0]),at=m(_(T[0],T[0]),m(_(T[1],T[1]),_(T[2],T[2]))),k=p(at,E[0]),z=p(at,b[0]),O=p(at,S[0]),V=p(at,A[0]),Z=m(m(m(p(m(p(f(V,tt),S[1]),m(p(f(O,L),-A[1]),p(f(J,nt),T[1]))),b[2]),m(p(m(p(f(V,tt),b[1]),m(p(f(z,H),-A[1]),p(f(X,W),T[1]))),-S[2]),p(m(p(f(O,L),b[1]),m(p(f(z,H),-S[1]),p(f(q,$),T[1]))),A[2]))),m(p(m(p(f(J,nt),b[1]),m(p(f(X,W),-S[1]),p(f(q,$),A[1]))),-T[2]),m(p(m(p(f(V,tt),b[1]),m(p(f(z,H),-A[1]),p(f(X,W),T[1]))),E[2]),p(m(p(f(V,tt),E[1]),m(p(f(k,U),-A[1]),p(f(G,D),T[1]))),-b[2])))),m(m(p(m(p(f(z,H),E[1]),m(p(f(k,U),-b[1]),p(f(F,P),T[1]))),A[2]),m(p(m(p(f(X,W),E[1]),m(p(f(G,D),-b[1]),p(f(F,P),A[1]))),-T[2]),p(m(p(f(J,nt),b[1]),m(p(f(X,W),-S[1]),p(f(q,$),A[1]))),E[2]))),m(p(m(p(f(J,nt),E[1]),m(p(f(G,D),-S[1]),p(f(st,N),A[1]))),-b[2]),m(p(m(p(f(X,W),E[1]),m(p(f(G,D),-b[1]),p(f(F,P),A[1]))),S[2]),p(m(p(f(q,$),E[1]),m(p(f(st,N),-b[1]),p(f(F,P),S[1]))),-A[2]))))),Y=m(m(m(p(m(p(f(V,tt),S[1]),m(p(f(O,L),-A[1]),p(f(J,nt),T[1]))),E[2]),p(m(p(f(V,tt),E[1]),m(p(f(k,U),-A[1]),p(f(G,D),T[1]))),-S[2])),m(p(m(p(f(O,L),E[1]),m(p(f(k,U),-S[1]),p(f(st,N),T[1]))),A[2]),p(m(p(f(J,nt),E[1]),m(p(f(G,D),-S[1]),p(f(st,N),A[1]))),-T[2]))),m(m(p(m(p(f(O,L),b[1]),m(p(f(z,H),-S[1]),p(f(q,$),T[1]))),E[2]),p(m(p(f(O,L),E[1]),m(p(f(k,U),-S[1]),p(f(st,N),T[1]))),-b[2])),m(p(m(p(f(z,H),E[1]),m(p(f(k,U),-b[1]),p(f(F,P),T[1]))),S[2]),p(m(p(f(q,$),E[1]),m(p(f(st,N),-b[1]),p(f(F,P),S[1]))),-T[2])))),K=f(Z,Y);return K[K.length-1]}return R}function x(m,f,_,p){function R(E,b,S,A,T,C){var P=m(m(_(E[0],E[0]),_(E[1],E[1])),m(_(E[2],E[2]),_(E[3],E[3]))),N=p(P,b[0]),D=p(P,S[0]),U=p(P,A[0]),B=p(P,T[0]),F=p(P,C[0]),$=m(m(_(b[0],b[0]),_(b[1],b[1])),m(_(b[2],b[2]),_(b[3],b[3]))),W=p($,E[0]),H=p($,S[0]),j=p($,A[0]),st=p($,T[0]),q=p($,C[0]),nt=m(m(_(S[0],S[0]),_(S[1],S[1])),m(_(S[2],S[2]),_(S[3],S[3]))),L=p(nt,E[0]),it=p(nt,b[0]),G=p(nt,A[0]),X=p(nt,T[0]),J=p(nt,C[0]),tt=m(m(_(A[0],A[0]),_(A[1],A[1])),m(_(A[2],A[2]),_(A[3],A[3]))),at=p(tt,E[0]),k=p(tt,b[0]),z=p(tt,S[0]),O=p(tt,T[0]),V=p(tt,C[0]),Z=m(m(_(T[0],T[0]),_(T[1],T[1])),m(_(T[2],T[2]),_(T[3],T[3]))),Y=p(Z,E[0]),K=p(Z,b[0]),ot=p(Z,S[0]),lt=p(Z,A[0]),ut=p(Z,C[0]),qt=m(m(_(C[0],C[0]),_(C[1],C[1])),m(_(C[2],C[2]),_(C[3],C[3]))),yt=p(qt,E[0]),mt=p(qt,b[0]),Pt=p(qt,S[0]),Nt=p(qt,A[0]),Lt=p(qt,T[0]),kc=m(m(m(p(m(m(p(m(p(f(Lt,ut),A[1]),m(p(f(Nt,V),-T[1]),p(f(lt,O),C[1]))),S[2]),p(m(p(f(Lt,ut),S[1]),m(p(f(Pt,J),-T[1]),p(f(ot,X),C[1]))),-A[2])),m(p(m(p(f(Nt,V),S[1]),m(p(f(Pt,J),-A[1]),p(f(z,G),C[1]))),T[2]),p(m(p(f(lt,O),S[1]),m(p(f(ot,X),-A[1]),p(f(z,G),T[1]))),-C[2]))),b[3]),m(p(m(m(p(m(p(f(Lt,ut),A[1]),m(p(f(Nt,V),-T[1]),p(f(lt,O),C[1]))),b[2]),p(m(p(f(Lt,ut),b[1]),m(p(f(mt,q),-T[1]),p(f(K,st),C[1]))),-A[2])),m(p(m(p(f(Nt,V),b[1]),m(p(f(mt,q),-A[1]),p(f(k,j),C[1]))),T[2]),p(m(p(f(lt,O),b[1]),m(p(f(K,st),-A[1]),p(f(k,j),T[1]))),-C[2]))),-S[3]),p(m(m(p(m(p(f(Lt,ut),S[1]),m(p(f(Pt,J),-T[1]),p(f(ot,X),C[1]))),b[2]),p(m(p(f(Lt,ut),b[1]),m(p(f(mt,q),-T[1]),p(f(K,st),C[1]))),-S[2])),m(p(m(p(f(Pt,J),b[1]),m(p(f(mt,q),-S[1]),p(f(it,H),C[1]))),T[2]),p(m(p(f(ot,X),b[1]),m(p(f(K,st),-S[1]),p(f(it,H),T[1]))),-C[2]))),A[3]))),m(m(p(m(m(p(m(p(f(Nt,V),S[1]),m(p(f(Pt,J),-A[1]),p(f(z,G),C[1]))),b[2]),p(m(p(f(Nt,V),b[1]),m(p(f(mt,q),-A[1]),p(f(k,j),C[1]))),-S[2])),m(p(m(p(f(Pt,J),b[1]),m(p(f(mt,q),-S[1]),p(f(it,H),C[1]))),A[2]),p(m(p(f(z,G),b[1]),m(p(f(k,j),-S[1]),p(f(it,H),A[1]))),-C[2]))),-T[3]),p(m(m(p(m(p(f(lt,O),S[1]),m(p(f(ot,X),-A[1]),p(f(z,G),T[1]))),b[2]),p(m(p(f(lt,O),b[1]),m(p(f(K,st),-A[1]),p(f(k,j),T[1]))),-S[2])),m(p(m(p(f(ot,X),b[1]),m(p(f(K,st),-S[1]),p(f(it,H),T[1]))),A[2]),p(m(p(f(z,G),b[1]),m(p(f(k,j),-S[1]),p(f(it,H),A[1]))),-T[2]))),C[3])),m(p(m(m(p(m(p(f(Lt,ut),A[1]),m(p(f(Nt,V),-T[1]),p(f(lt,O),C[1]))),b[2]),p(m(p(f(Lt,ut),b[1]),m(p(f(mt,q),-T[1]),p(f(K,st),C[1]))),-A[2])),m(p(m(p(f(Nt,V),b[1]),m(p(f(mt,q),-A[1]),p(f(k,j),C[1]))),T[2]),p(m(p(f(lt,O),b[1]),m(p(f(K,st),-A[1]),p(f(k,j),T[1]))),-C[2]))),E[3]),p(m(m(p(m(p(f(Lt,ut),A[1]),m(p(f(Nt,V),-T[1]),p(f(lt,O),C[1]))),E[2]),p(m(p(f(Lt,ut),E[1]),m(p(f(yt,F),-T[1]),p(f(Y,B),C[1]))),-A[2])),m(p(m(p(f(Nt,V),E[1]),m(p(f(yt,F),-A[1]),p(f(at,U),C[1]))),T[2]),p(m(p(f(lt,O),E[1]),m(p(f(Y,B),-A[1]),p(f(at,U),T[1]))),-C[2]))),-b[3])))),m(m(m(p(m(m(p(m(p(f(Lt,ut),b[1]),m(p(f(mt,q),-T[1]),p(f(K,st),C[1]))),E[2]),p(m(p(f(Lt,ut),E[1]),m(p(f(yt,F),-T[1]),p(f(Y,B),C[1]))),-b[2])),m(p(m(p(f(mt,q),E[1]),m(p(f(yt,F),-b[1]),p(f(W,N),C[1]))),T[2]),p(m(p(f(K,st),E[1]),m(p(f(Y,B),-b[1]),p(f(W,N),T[1]))),-C[2]))),A[3]),p(m(m(p(m(p(f(Nt,V),b[1]),m(p(f(mt,q),-A[1]),p(f(k,j),C[1]))),E[2]),p(m(p(f(Nt,V),E[1]),m(p(f(yt,F),-A[1]),p(f(at,U),C[1]))),-b[2])),m(p(m(p(f(mt,q),E[1]),m(p(f(yt,F),-b[1]),p(f(W,N),C[1]))),A[2]),p(m(p(f(k,j),E[1]),m(p(f(at,U),-b[1]),p(f(W,N),A[1]))),-C[2]))),-T[3])),m(p(m(m(p(m(p(f(lt,O),b[1]),m(p(f(K,st),-A[1]),p(f(k,j),T[1]))),E[2]),p(m(p(f(lt,O),E[1]),m(p(f(Y,B),-A[1]),p(f(at,U),T[1]))),-b[2])),m(p(m(p(f(K,st),E[1]),m(p(f(Y,B),-b[1]),p(f(W,N),T[1]))),A[2]),p(m(p(f(k,j),E[1]),m(p(f(at,U),-b[1]),p(f(W,N),A[1]))),-T[2]))),C[3]),p(m(m(p(m(p(f(Nt,V),S[1]),m(p(f(Pt,J),-A[1]),p(f(z,G),C[1]))),b[2]),p(m(p(f(Nt,V),b[1]),m(p(f(mt,q),-A[1]),p(f(k,j),C[1]))),-S[2])),m(p(m(p(f(Pt,J),b[1]),m(p(f(mt,q),-S[1]),p(f(it,H),C[1]))),A[2]),p(m(p(f(z,G),b[1]),m(p(f(k,j),-S[1]),p(f(it,H),A[1]))),-C[2]))),E[3]))),m(m(p(m(m(p(m(p(f(Nt,V),S[1]),m(p(f(Pt,J),-A[1]),p(f(z,G),C[1]))),E[2]),p(m(p(f(Nt,V),E[1]),m(p(f(yt,F),-A[1]),p(f(at,U),C[1]))),-S[2])),m(p(m(p(f(Pt,J),E[1]),m(p(f(yt,F),-S[1]),p(f(L,D),C[1]))),A[2]),p(m(p(f(z,G),E[1]),m(p(f(at,U),-S[1]),p(f(L,D),A[1]))),-C[2]))),-b[3]),p(m(m(p(m(p(f(Nt,V),b[1]),m(p(f(mt,q),-A[1]),p(f(k,j),C[1]))),E[2]),p(m(p(f(Nt,V),E[1]),m(p(f(yt,F),-A[1]),p(f(at,U),C[1]))),-b[2])),m(p(m(p(f(mt,q),E[1]),m(p(f(yt,F),-b[1]),p(f(W,N),C[1]))),A[2]),p(m(p(f(k,j),E[1]),m(p(f(at,U),-b[1]),p(f(W,N),A[1]))),-C[2]))),S[3])),m(p(m(m(p(m(p(f(Pt,J),b[1]),m(p(f(mt,q),-S[1]),p(f(it,H),C[1]))),E[2]),p(m(p(f(Pt,J),E[1]),m(p(f(yt,F),-S[1]),p(f(L,D),C[1]))),-b[2])),m(p(m(p(f(mt,q),E[1]),m(p(f(yt,F),-b[1]),p(f(W,N),C[1]))),S[2]),p(m(p(f(it,H),E[1]),m(p(f(L,D),-b[1]),p(f(W,N),S[1]))),-C[2]))),-A[3]),p(m(m(p(m(p(f(z,G),b[1]),m(p(f(k,j),-S[1]),p(f(it,H),A[1]))),E[2]),p(m(p(f(z,G),E[1]),m(p(f(at,U),-S[1]),p(f(L,D),A[1]))),-b[2])),m(p(m(p(f(k,j),E[1]),m(p(f(at,U),-b[1]),p(f(W,N),A[1]))),S[2]),p(m(p(f(it,H),E[1]),m(p(f(L,D),-b[1]),p(f(W,N),S[1]))),-A[2]))),C[3]))))),zc=m(m(m(p(m(m(p(m(p(f(Lt,ut),A[1]),m(p(f(Nt,V),-T[1]),p(f(lt,O),C[1]))),S[2]),p(m(p(f(Lt,ut),S[1]),m(p(f(Pt,J),-T[1]),p(f(ot,X),C[1]))),-A[2])),m(p(m(p(f(Nt,V),S[1]),m(p(f(Pt,J),-A[1]),p(f(z,G),C[1]))),T[2]),p(m(p(f(lt,O),S[1]),m(p(f(ot,X),-A[1]),p(f(z,G),T[1]))),-C[2]))),E[3]),m(p(m(m(p(m(p(f(Lt,ut),A[1]),m(p(f(Nt,V),-T[1]),p(f(lt,O),C[1]))),E[2]),p(m(p(f(Lt,ut),E[1]),m(p(f(yt,F),-T[1]),p(f(Y,B),C[1]))),-A[2])),m(p(m(p(f(Nt,V),E[1]),m(p(f(yt,F),-A[1]),p(f(at,U),C[1]))),T[2]),p(m(p(f(lt,O),E[1]),m(p(f(Y,B),-A[1]),p(f(at,U),T[1]))),-C[2]))),-S[3]),p(m(m(p(m(p(f(Lt,ut),S[1]),m(p(f(Pt,J),-T[1]),p(f(ot,X),C[1]))),E[2]),p(m(p(f(Lt,ut),E[1]),m(p(f(yt,F),-T[1]),p(f(Y,B),C[1]))),-S[2])),m(p(m(p(f(Pt,J),E[1]),m(p(f(yt,F),-S[1]),p(f(L,D),C[1]))),T[2]),p(m(p(f(ot,X),E[1]),m(p(f(Y,B),-S[1]),p(f(L,D),T[1]))),-C[2]))),A[3]))),m(m(p(m(m(p(m(p(f(Nt,V),S[1]),m(p(f(Pt,J),-A[1]),p(f(z,G),C[1]))),E[2]),p(m(p(f(Nt,V),E[1]),m(p(f(yt,F),-A[1]),p(f(at,U),C[1]))),-S[2])),m(p(m(p(f(Pt,J),E[1]),m(p(f(yt,F),-S[1]),p(f(L,D),C[1]))),A[2]),p(m(p(f(z,G),E[1]),m(p(f(at,U),-S[1]),p(f(L,D),A[1]))),-C[2]))),-T[3]),p(m(m(p(m(p(f(lt,O),S[1]),m(p(f(ot,X),-A[1]),p(f(z,G),T[1]))),E[2]),p(m(p(f(lt,O),E[1]),m(p(f(Y,B),-A[1]),p(f(at,U),T[1]))),-S[2])),m(p(m(p(f(ot,X),E[1]),m(p(f(Y,B),-S[1]),p(f(L,D),T[1]))),A[2]),p(m(p(f(z,G),E[1]),m(p(f(at,U),-S[1]),p(f(L,D),A[1]))),-T[2]))),C[3])),m(p(m(m(p(m(p(f(Lt,ut),S[1]),m(p(f(Pt,J),-T[1]),p(f(ot,X),C[1]))),b[2]),p(m(p(f(Lt,ut),b[1]),m(p(f(mt,q),-T[1]),p(f(K,st),C[1]))),-S[2])),m(p(m(p(f(Pt,J),b[1]),m(p(f(mt,q),-S[1]),p(f(it,H),C[1]))),T[2]),p(m(p(f(ot,X),b[1]),m(p(f(K,st),-S[1]),p(f(it,H),T[1]))),-C[2]))),E[3]),p(m(m(p(m(p(f(Lt,ut),S[1]),m(p(f(Pt,J),-T[1]),p(f(ot,X),C[1]))),E[2]),p(m(p(f(Lt,ut),E[1]),m(p(f(yt,F),-T[1]),p(f(Y,B),C[1]))),-S[2])),m(p(m(p(f(Pt,J),E[1]),m(p(f(yt,F),-S[1]),p(f(L,D),C[1]))),T[2]),p(m(p(f(ot,X),E[1]),m(p(f(Y,B),-S[1]),p(f(L,D),T[1]))),-C[2]))),-b[3])))),m(m(m(p(m(m(p(m(p(f(Lt,ut),b[1]),m(p(f(mt,q),-T[1]),p(f(K,st),C[1]))),E[2]),p(m(p(f(Lt,ut),E[1]),m(p(f(yt,F),-T[1]),p(f(Y,B),C[1]))),-b[2])),m(p(m(p(f(mt,q),E[1]),m(p(f(yt,F),-b[1]),p(f(W,N),C[1]))),T[2]),p(m(p(f(K,st),E[1]),m(p(f(Y,B),-b[1]),p(f(W,N),T[1]))),-C[2]))),S[3]),p(m(m(p(m(p(f(Pt,J),b[1]),m(p(f(mt,q),-S[1]),p(f(it,H),C[1]))),E[2]),p(m(p(f(Pt,J),E[1]),m(p(f(yt,F),-S[1]),p(f(L,D),C[1]))),-b[2])),m(p(m(p(f(mt,q),E[1]),m(p(f(yt,F),-b[1]),p(f(W,N),C[1]))),S[2]),p(m(p(f(it,H),E[1]),m(p(f(L,D),-b[1]),p(f(W,N),S[1]))),-C[2]))),-T[3])),m(p(m(m(p(m(p(f(ot,X),b[1]),m(p(f(K,st),-S[1]),p(f(it,H),T[1]))),E[2]),p(m(p(f(ot,X),E[1]),m(p(f(Y,B),-S[1]),p(f(L,D),T[1]))),-b[2])),m(p(m(p(f(K,st),E[1]),m(p(f(Y,B),-b[1]),p(f(W,N),T[1]))),S[2]),p(m(p(f(it,H),E[1]),m(p(f(L,D),-b[1]),p(f(W,N),S[1]))),-T[2]))),C[3]),p(m(m(p(m(p(f(lt,O),S[1]),m(p(f(ot,X),-A[1]),p(f(z,G),T[1]))),b[2]),p(m(p(f(lt,O),b[1]),m(p(f(K,st),-A[1]),p(f(k,j),T[1]))),-S[2])),m(p(m(p(f(ot,X),b[1]),m(p(f(K,st),-S[1]),p(f(it,H),T[1]))),A[2]),p(m(p(f(z,G),b[1]),m(p(f(k,j),-S[1]),p(f(it,H),A[1]))),-T[2]))),E[3]))),m(m(p(m(m(p(m(p(f(lt,O),S[1]),m(p(f(ot,X),-A[1]),p(f(z,G),T[1]))),E[2]),p(m(p(f(lt,O),E[1]),m(p(f(Y,B),-A[1]),p(f(at,U),T[1]))),-S[2])),m(p(m(p(f(ot,X),E[1]),m(p(f(Y,B),-S[1]),p(f(L,D),T[1]))),A[2]),p(m(p(f(z,G),E[1]),m(p(f(at,U),-S[1]),p(f(L,D),A[1]))),-T[2]))),-b[3]),p(m(m(p(m(p(f(lt,O),b[1]),m(p(f(K,st),-A[1]),p(f(k,j),T[1]))),E[2]),p(m(p(f(lt,O),E[1]),m(p(f(Y,B),-A[1]),p(f(at,U),T[1]))),-b[2])),m(p(m(p(f(K,st),E[1]),m(p(f(Y,B),-b[1]),p(f(W,N),T[1]))),A[2]),p(m(p(f(k,j),E[1]),m(p(f(at,U),-b[1]),p(f(W,N),A[1]))),-T[2]))),S[3])),m(p(m(m(p(m(p(f(ot,X),b[1]),m(p(f(K,st),-S[1]),p(f(it,H),T[1]))),E[2]),p(m(p(f(ot,X),E[1]),m(p(f(Y,B),-S[1]),p(f(L,D),T[1]))),-b[2])),m(p(m(p(f(K,st),E[1]),m(p(f(Y,B),-b[1]),p(f(W,N),T[1]))),S[2]),p(m(p(f(it,H),E[1]),m(p(f(L,D),-b[1]),p(f(W,N),S[1]))),-T[2]))),-A[3]),p(m(m(p(m(p(f(z,G),b[1]),m(p(f(k,j),-S[1]),p(f(it,H),A[1]))),E[2]),p(m(p(f(z,G),E[1]),m(p(f(at,U),-S[1]),p(f(L,D),A[1]))),-b[2])),m(p(m(p(f(k,j),E[1]),m(p(f(at,U),-b[1]),p(f(W,N),A[1]))),S[2]),p(m(p(f(it,H),E[1]),m(p(f(L,D),-b[1]),p(f(W,N),S[1]))),-A[2]))),T[3]))))),Wr=f(kc,zc);return Wr[Wr.length-1]}return R}var v=[l,c,u];function y(m){var f=v[m.length];return f||(f=v[m.length]=a(m.length)),f.apply(void 0,m)}function w(m,f,_,p,R,E,b,S){function A(T,C,P,N,D,U){switch(arguments.length){case 0:case 1:return 0;case 2:return p(T,C);case 3:return R(T,C,P);case 4:return E(T,C,P,N);case 5:return b(T,C,P,N,D);case 6:return S(T,C,P,N,D,U)}for(var B=new Array(arguments.length),F=0;F<arguments.length;++F)B[F]=arguments[F];return m(B)}return A}function M(){for(;v.length<=o;)v.push(a(v.length));t.exports=w.apply(void 0,[y].concat(v));for(var m=0;m<=o;++m)t.exports[m]=v[m]}M()}}),eE=Ce({"node_modules/cdt2d/lib/delaunay.js"(n,t){"use strict";var e=tE()[4],i=gc();t.exports=s;function r(o,a,l,c,u,h){var d=a.opposite(c,u);if(!(d<0)){if(u<c){var g=c;c=u,u=g,g=h,h=d,d=g}a.isConstraint(c,u)||e(o[c],o[u],o[h],o[d])<0&&l.push(c,u)}}function s(o,a){for(var l=[],c=o.length,u=a.stars,h=0;h<c;++h)for(var d=u[h],g=1;g<d.length;g+=2){var x=d[g];if(!(x<h)&&!a.isConstraint(h,x)){for(var v=d[g-1],y=-1,w=1;w<d.length;w+=2)if(d[w-1]===x){y=d[w];break}y<0||e(o[h],o[x],o[v],o[y])<0&&l.push(h,x)}}for(;l.length>0;){for(var x=l.pop(),h=l.pop(),v=-1,y=-1,d=u[h],M=1;M<d.length;M+=2){var m=d[M-1],f=d[M];m===x?y=f:f===x&&(v=m)}v<0||y<0||e(o[h],o[x],o[v],o[y])>=0||(a.flip(h,x),r(o,a,l,v,h,y),r(o,a,l,h,y,v),r(o,a,l,y,x,v),r(o,a,l,x,v,y))}}}}),nE=Ce({"node_modules/cdt2d/lib/filter.js"(n,t){"use strict";var e=gc();t.exports=l;function i(c,u,h,d,g,x,v){this.cells=c,this.neighbor=u,this.flags=d,this.constraint=h,this.active=g,this.next=x,this.boundary=v}var r=i.prototype;function s(c,u){return c[0]-u[0]||c[1]-u[1]||c[2]-u[2]}r.locate=(function(){var c=[0,0,0];return function(u,h,d){var g=u,x=h,v=d;return h<d?h<u&&(g=h,x=d,v=u):d<u&&(g=d,x=u,v=h),g<0?-1:(c[0]=g,c[1]=x,c[2]=v,e.eq(this.cells,c,s))}})();function o(c,u){for(var h=c.cells(),d=h.length,g=0;g<d;++g){var x=h[g],v=x[0],y=x[1],w=x[2];y<w?y<v&&(x[0]=y,x[1]=w,x[2]=v):w<v&&(x[0]=w,x[1]=v,x[2]=y)}h.sort(s);for(var M=new Array(d),g=0;g<M.length;++g)M[g]=0;var m=[],f=[],_=new Array(3*d),p=new Array(3*d),R=null;u&&(R=[]);for(var E=new i(h,_,p,M,m,f,R),g=0;g<d;++g)for(var x=h[g],b=0;b<3;++b){var v=x[b],y=x[(b+1)%3],S=_[3*g+b]=E.locate(y,v,c.opposite(y,v)),A=p[3*g+b]=c.isConstraint(v,y);S<0&&(A?f.push(g):(m.push(g),M[g]=1),u&&R.push([y,v,-1]))}return E}function a(c,u,h){for(var d=0,g=0;g<c.length;++g)u[g]===h&&(c[d++]=c[g]);return c.length=d,c}function l(c,u,h){var d=o(c,h);if(u===0)return h?d.cells.concat(d.boundary):d.cells;for(var g=1,x=d.active,v=d.next,y=d.flags,w=d.cells,M=d.constraint,m=d.neighbor;x.length>0||v.length>0;){for(;x.length>0;){var f=x.pop();if(y[f]!==-g){y[f]=g;for(var _=w[f],p=0;p<3;++p){var R=m[3*f+p];R>=0&&y[R]===0&&(M[3*f+p]?v.push(R):(x.push(R),y[R]=g))}}}var E=v;v=x,x=E,v.length=0,g=-g}var b=a(w,y,u);return h?b.concat(d.boundary):b}}}),iE=Ce({"node_modules/cdt2d/cdt2d.js"(n,t){var e=KS(),i=QS(),r=eE(),s=nE();t.exports=u;function o(h){return[Math.min(h[0],h[1]),Math.max(h[0],h[1])]}function a(h,d){return h[0]-d[0]||h[1]-d[1]}function l(h){return h.map(o).sort(a)}function c(h,d,g){return d in h?h[d]:g}function u(h,d,g){Array.isArray(d)?(g=g||{},d=d||[]):(g=d||{},d=[]);var x=!!c(g,"delaunay",!0),v=!!c(g,"interior",!0),y=!!c(g,"exterior",!0),w=!!c(g,"infinity",!1);if(!v&&!y||h.length===0)return[];var M=e(h,d);if(x||v!==y||w){for(var m=i(h.length,l(d)),f=0;f<M.length;++f){var _=M[f];m.addTriangle(_[0],_[1],_[2])}return x&&r(h,m),y?v?w?s(m,0,w):m.cells():s(m,1,w):s(m,-1)}else return M}}}),Hg=iE();var Ie=class{constructor(t){this.createFn=t,this._pool=[],this._index=0}getInstance(){return this._index>=this._pool.length&&this._pool.push(this.createFn()),this._pool[this._index++]}clear(){this._index=0}reset(){this._pool.length=0,this._index=0}};var Gg=1e-16,rE=1e-16,Si=new I,Wg=new I,Xg=new Ie(()=>({param:0,index:0})),sE=new Ie(()=>new I);function oE(n,t,e,i){Xg.clear(),t.length=0,e.length=0;for(let c=0,u=n.length;c<u;c++){let h=n[c];l(h.start),l(h.end)}for(let c=0,u=n.length;c<u;c++){let h=n[c];for(let d=c+1;d<u;d++){let g=n[d];h.distanceSqToLine3(g,Si,Wg)<Gg*i&&l(Wg)}}let r=[];for(let c=0,u=n.length;c<u;c++){r.length=0;let h=n[c];for(let d=0,g=t.length;d<g;d++){let x=t[d],v=h.closestPointToPointParameter(x,!0);if(h.at(v,Si),x.distanceToSquared(Si)<Gg*i){let y=Xg.getInstance();y.param=v,y.index=d,r.push(y)}}r.sort(a);for(let d=0,g=r.length-1;d<g;d++){let x=r[d].index,v=r[d+1].index;x!==v&&e.push([x,v])}}let s=new Set,o=0;for(let c=0,u=e.length;c<u;c++){let h=e[c],d=Math.min(h[0],h[1]),g=Math.max(h[0],h[1]),x=d+","+g;s.has(x)||(s.add(x),e[o++]=h)}e.length=o;function a(c,u){return c.param-u.param}function l(c){for(let u=0;u<t.length;u++){let h=t[u];if(c===h||c.distanceToSquared(h)<rE*i)return u}return t.push(sE.getInstance().copy(c)),t.length-1}}var eo=class{constructor(){this.trianglePool=new Ie(()=>new Xt),this.linePool=new Ie(()=>new It),this.triangles=[],this.triangleIndices=[],this.constrainedEdges=[],this.triangleConnectivity=[],this.normal=new I,this.projOrigin=new I,this.projU=new I,this.projV=new I,this.baseTri=new Xt,this.baseIndices=new Array(3)}initialize(t,e=null,i=null,r=null){this.reset();let{normal:s,baseTri:o,projU:a,projV:l,projOrigin:c,constrainedEdges:u,linePool:h,baseIndices:d}=this;t.getNormal(s),o.copy(t),o.update(),d[0]=e,d[1]=i,d[2]=r,u.length=0;let g=h.getInstance();g.start.copy(o.a),g.end.copy(o.b);let x=h.getInstance();x.start.copy(o.b),x.end.copy(o.c);let v=h.getInstance();v.start.copy(o.c),v.end.copy(o.a),u.push(g,x,v),c.copy(o.a),a.subVectors(o.b,o.a).normalize(),l.crossVectors(s,a).normalize()}addConstraintEdge(t){let{constrainedEdges:e,linePool:i}=this,r=i.getInstance().copy(t);e.push(r)}_to2D(t,e){let{projOrigin:i,projU:r,projV:s}=this;return Si.subVectors(t,i),e.set(Si.dot(r),Si.dot(s),0)}_from2D(t,e,i){let{projOrigin:r,projU:s,projV:o}=this;return i.copy(r).addScaledVector(s,t).addScaledVector(o,e),i}triangulate(){let{triangles:t,trianglePool:e,triangleConnectivity:i,triangleIndices:r,linePool:s,baseTri:o,constrainedEdges:a,baseIndices:l}=this;t.length=0,e.clear();let c=[];for(let w=0,M=a.length;w<M;w++){let m=a[w],f=s.getInstance();this._to2D(m.start,f.start),this._to2D(m.end,f.end),c.push(f)}let u=0;for(let w=0;w<3;w++){let M=this._to2D(o.points[w],Si);u=Math.max(u,Math.abs(M.x),Math.abs(M.y))}let h=[],d=[];oE(c,h,d,u);let g=[];for(let w=0,M=h.length;w<M;w++){let m=h[w];g.push([m.x,m.y])}let x=Hg(g,d,{exterior:!1}),v=new Map;for(let w=0,M=d.length;w<M;w++){let m=d[w];v.set(`${m[0]}_${m[1]}`,-1),v.set(`${m[1]}_${m[0]}`,-1)}let y=`${l[0]}_${l[1]}_${l[2]}_`;for(let w=0,M=x.length;w<M;w++){let m=x[w],[f,_,p]=m,R=e.getInstance();this._from2D(g[f][0],g[f][1],R.a),this._from2D(g[_][0],g[_][1],R.b),this._from2D(g[p][0],g[p][1],R.c),t.push(R);let E=[];i.push(E);let b=[];r.push(b);for(let S=0;S<3;S++){let A=m[S];b.push(A<3?l[A]:y+A);let T=m[(S+1)%3],C=`${A}_${T}`;if(v.has(C)){let P=v.get(C);P!==-1&&(E.push(P),i[P].push(w))}else{let P=`${T}_${A}`;v.set(P,w)}}}}reset(){this.trianglePool.clear(),this.linePool.clear(),this.triangles.length=0,this.triangleIndices.length=0,this.triangleConnectivity.length=0,this.constrainedEdges.length=0}};var aE=1e-14,Uh=new I,$g=new I,qg=new I;function Je(n,t=aE){Uh.subVectors(n.b,n.a),$g.subVectors(n.c,n.a),qg.subVectors(n.b,n.c);let e=Uh.angleTo($g),i=Uh.angleTo(qg),r=Math.PI-e-i;return Math.abs(e)<t||Math.abs(i)<t||Math.abs(r)<t||n.a.distanceToSquared(n.b)<t||n.a.distanceToSquared(n.c)<t||n.b.distanceToSquared(n.c)<t}var Bh=1e-10,no=1e-10,Rn=new It,Yt=new It,Cn=new I,Yg=new I,Zg=new I,xc=new me,Fh=new Xt,io=class{constructor(){this.trianglePool=new Ie(()=>new bt),this.triangles=[],this.normal=new I}initialize(t){this.reset();let{triangles:e,trianglePool:i,normal:r}=this;if(Array.isArray(t))for(let s=0,o=t.length;s<o;s++){let a=t[s];if(s===0)a.getNormal(r);else if(Math.abs(1-a.getNormal(Cn).dot(r))>Bh)throw new Error("Triangle Splitter: Cannot initialize with triangles that have different normals.");let l=i.getInstance();l.copy(a),e.push(l)}else{t.getNormal(r);let s=i.getInstance();s.copy(t),e.push(s)}}splitByTriangle(t,e){let{triangles:i}=this;if(e){for(let s=0,o=i.length;s<o;s++){let a=i[s];a.coplanarCount=0}let r=[t.a,t.b,t.c];for(let s=0;s<3;s++){let o=(s+1)%3,a=r[s],l=r[o];t.getNormal(Yg).normalize(),Cn.subVectors(l,a).normalize(),Zg.crossVectors(Yg,Cn),xc.setFromNormalAndCoplanarPoint(Zg,a),this.splitByPlane(xc,t)}}else t.getPlane(xc),this.splitByPlane(xc,t)}splitByPlane(t,e){let{triangles:i,trianglePool:r}=this;Fh.copy(e),Fh.needsUpdate=!0;for(let s=0,o=i.length;s<o;s++){let a=i[s];if(!Fh.intersectsTriangle(a,Rn,!0))continue;let{a:l,b:c,c:u}=a,h=0,d=-1,g=!1,x=[],v=[],y=[l,c,u];for(let w=0;w<3;w++){let M=(w+1)%3;Rn.start.copy(y[w]),Rn.end.copy(y[M]);let m=t.distanceToPoint(Rn.start),f=t.distanceToPoint(Rn.end);if(Math.abs(m)<no&&Math.abs(f)<no){g=!0;break}if(m>0?x.push(w):v.push(w),Math.abs(m)<no)continue;let _=!!t.intersectLine(Rn,Cn);!_&&Math.abs(f)<no&&(Cn.copy(Rn.end),_=!0),_&&!(Cn.distanceTo(Rn.start)<Bh)&&(Cn.distanceTo(Rn.end)<Bh&&(d=w),h===0?Yt.start.copy(Cn):Yt.end.copy(Cn),h++)}if(!g&&h===2&&Yt.distance()>no)if(d!==-1){d=(d+1)%3;let w=0;w===d&&(w=(w+1)%3);let M=w+1;M===d&&(M=(M+1)%3);let m=r.getInstance();m.a.copy(y[M]),m.b.copy(Yt.end),m.c.copy(Yt.start),Je(m)||i.push(m),a.a.copy(y[w]),a.b.copy(Yt.start),a.c.copy(Yt.end),Je(a)&&(i.splice(s,1),s--,o--)}else{let w=x.length>=2?v[0]:x[0];if(w===0){let p=Yt.start;Yt.start=Yt.end,Yt.end=p}let M=(w+1)%3,m=(w+2)%3,f=r.getInstance(),_=r.getInstance();y[M].distanceToSquared(Yt.start)<y[m].distanceToSquared(Yt.end)?(f.a.copy(y[M]),f.b.copy(Yt.start),f.c.copy(Yt.end),_.a.copy(y[M]),_.b.copy(y[m]),_.c.copy(Yt.start)):(f.a.copy(y[m]),f.b.copy(Yt.start),f.c.copy(Yt.end),_.a.copy(y[M]),_.b.copy(y[m]),_.c.copy(Yt.end)),a.a.copy(y[w]),a.b.copy(Yt.end),a.c.copy(Yt.start),Je(f)||i.push(f),Je(_)||i.push(_),Je(a)&&(i.splice(s,1),s--,o--)}else h===3&&console.warn("TriangleClipper: Coplanar clip not handled")}}reset(){this.triangles.length=0,this.trianglePool.clear()}};var ro=class{constructor(){this.coplanarSet=new Map,this.intersectionSet=new Map,this.edgeSet=new Map,this.ids=[]}add(t,e,i=!1){let{intersectionSet:r,coplanarSet:s,ids:o}=this;r.has(t)||(r.set(t,[]),o.push(t)),r.get(t).push(e),i&&(s.has(t)||s.set(t,new Set),s.get(t).add(e))}addIntersectionEdge(t,e){let{edgeSet:i}=this;i.has(t)||i.set(t,new Set),i.get(t).add(e)}getIntersectionEdges(t){return this.edgeSet.get(t)||null}};var Oh=1e-10,cE=1e-15,lE=1e-10,uE=1e-10,Jg=new It,Dr=new It,jg=new I,Kg=new I,Qg=new I,kh=new me,Ur=new I,_c=new I;function e0(n,t){n.getNormal(Ur),t.getNormal(_c);let e=Ur.dot(_c);if(Math.abs(1-Math.abs(e))>=lE)return!1;let i=Ur.dot(n.a),r=Ur.dot(t.a);return Math.abs(i-r)<uE}function t0(n,t,e,i){let r=0,s=1;n.delta(jg);let o=[t.a,t.b,t.c];for(let a=0;a<3;a++){let l=o[a],c=o[(a+1)%3];Kg.subVectors(c,l),Qg.crossVectors(e,Kg),kh.setFromNormalAndCoplanarPoint(Qg,l);let u=kh.distanceToPoint(n.start),h=kh.normal.dot(jg);if(Math.abs(h)<cE){if(u<-Oh)return null;continue}let d=-u/h;if(h>0?r=Math.max(r,d):s=Math.min(s,d),r>s+Oh)return null}return s-r<Oh?null:(n.at(r,i.start),n.at(s,i.end),i)}function zh(n,t,e){let i=0;n.getNormal(Ur),t.getNormal(_c);let r=[t.a,t.b,t.c];for(let o=0;o<3;o++){Dr.start.copy(r[o]),Dr.end.copy(r[(o+1)%3]);let a=t0(Dr,n,Ur,Jg);a!==null&&(i>=e.length&&e.push(new It),e[i].copy(a),i++)}let s=[n.a,n.b,n.c];for(let o=0;o<3;o++){Dr.start.copy(s[o]),Dr.end.copy(s[(o+1)%3]);let a=t0(Dr,t,_c,Jg);a!==null&&(i>=e.length&&e.push(new It),e[i].copy(a),i++)}return i}var Br=new ge,n0=new ft,yc=new It,Vh=[],vc=new Ie(()=>new It),Fr=-1,Or=1,so=-2,oo=2,kr=0,Ei=1,Mc=2,bc=null;function Hh(n){bc=n}function Gh(n,t,e=null){n.getMidpoint(Br.origin),n.getNormal(Br.direction),e&&(Br.origin.applyMatrix4(e),Br.direction.transformDirection(e));let i=t.raycastFirst(Br,Ve);return!!(i&&Br.direction.dot(i.face.normal)>0)?Fr:Or}function r0(n,t){let e=new ro,i=new ro;return vc.clear(),n0.copy(n.matrixWorld).invert().multiply(t.matrixWorld),n.geometry.boundsTree.bvhcast(t.geometry.boundsTree,n0,{intersectsTriangles(r,s,o,a){if(!Je(r)&&!Je(s)){let c=(e0(r,s)?zh(r,s,Vh):0)>2;if(c||r.intersectsTriangle(s,yc,!0)){let h=n.geometry.boundsTree.resolveTriangleIndex(o),d=t.geometry.boundsTree.resolveTriangleIndex(a);if(e.add(h,d,c),i.add(d,h,c),c){let g=zh(r,s,Vh);for(let x=0;x<g;x++){let v=vc.getInstance().copy(Vh[x]);e.addIntersectionEdge(h,v),i.addIntersectionEdge(d,v)}}else{let g=vc.getInstance().copy(yc),x=vc.getInstance().copy(yc);e.addIntersectionEdge(h,g),i.addIntersectionEdge(d,x)}bc&&(bc.addEdge(yc),bc.addIntersectingTriangles(o,r,a,s))}}return!1}}),{aIntersections:e,bIntersections:i}}function Wh(n,t,e=!1){switch(n){case 0:if(t===Or||t===oo&&!e)return Ei;break;case 1:if(e){if(t===Fr)return kr}else if(t===Or||t===so)return Ei;break;case 2:if(e){if(t===Or||t===so)return Ei}else if(t===Fr)return kr;break;case 4:if(t===Fr)return kr;if(t===Or)return Ei;break;case 3:if(t===Fr||t===oo&&!e)return Ei;break;case 5:if(!e&&(t===Or||t===so))return Ei;break;case 6:if(!e&&(t===Fr||t===oo))return Ei;break;default:throw new Error(`Unrecognized CSG operation enum "${n}".`)}return Mc}var Xh=class{constructor(t){this.triangle=new bt().copy(t),this.intersects={}}addTriangle(t,e){this.intersects[t]=new bt().copy(e)}getIntersectArray(){let t=[],{intersects:e}=this;for(let i in e)t.push(e[i]);return t}},wc=class{constructor(){this.data={}}addTriangleIntersection(t,e,i,r){let{data:s}=this;s[t]||(s[t]=new Xh(e)),s[t].addTriangle(i,r)}getTrianglesAsArray(t=null){let{data:e}=this,i=[];if(t!==null)t in e&&i.push(e[t].triangle);else for(let r in e)i.push(e[r].triangle);return i}getTriangleIndices(){return Object.keys(this.data).map(t=>parseInt(t))}getIntersectionIndices(t){let{data:e}=this;return e[t]?Object.keys(e[t].intersects).map(i=>parseInt(i)):[]}getIntersectionsAsArray(t=null,e=null){let{data:i}=this,r=new Set,s=[],o=a=>{if(i[a])if(e!==null)i[a].intersects[e]&&s.push(i[a].intersects[e]);else{let l=i[a].intersects;for(let c in l)r.has(c)||(r.add(c),s.push(l[c]))}};if(t!==null)o(t);else for(let a in i)o(a);return s}reset(){this.data={}}},Sc=class{constructor(){this.enabled=!1,this.triangleIntersectsA=new wc,this.triangleIntersectsB=new wc,this.intersectionEdges=[]}addIntersectingTriangles(t,e,i,r){let{triangleIntersectsA:s,triangleIntersectsB:o}=this;s.addTriangleIntersection(t,e,i,r),o.addTriangleIntersection(i,r,t,e)}addEdge(t){this.intersectionEdges.push(t.clone())}reset(){this.triangleIntersectsA.reset(),this.triangleIntersectsB.reset(),this.intersectionEdges=[]}init(){this.enabled&&(this.reset(),Hh(this))}complete(){this.enabled&&Hh(null)}};var Pe=new ft,Ai=new ft,xe=new ft,ei=new dt,je=new bt,Ti=new bt,Ke=new bt,ti=new bt,Ri=[],un=[],Ec=new Set,s0=new I,o0=new I,a0=new Ie(()=>new bt),c0=new I,Ac=[];function h0(n,t,e,i,r,s={}){let{useGroups:o=!0}=s,{aIntersections:a,bIntersections:l}=r0(n,t),c=[],u=null,h;return h=o?0:-1,u0(n,t,a,e,!1,r,h),l0(n,t,a,e,!1,i,r,h),e.findIndex(g=>g!==6&&g!==5)!==-1&&(r.forEach(g=>g.clearIndexMap()),h=o?n.geometry.groups.length||1:-1,u0(t,n,l,e,!0,r,h),l0(t,n,l,e,!0,i,r,h)),r.forEach(g=>g.clearIndexMap()),Ri.length=0,{groups:c,materials:u}}function l0(n,t,e,i,r,s,o,a=0){Pe.copy(t.matrixWorld).invert().multiply(n.matrixWorld),Ai.copy(Pe).invert(),r?xe.copy(Pe):xe.identity();let l=xe.determinant()<0;ei.getNormalMatrix(xe).multiplyScalar(l?-1:1);let c=n.geometry.groupIndices,u=n.geometry.index,h=n.geometry.attributes.position,d=t.geometry.boundsTree,g=t.geometry.index,x=t.geometry.attributes.position,v=e.ids;for(let y=0,w=v.length;y<w;y++){let M=v[y],m=a===-1?0:c[M]+a,f=3*M,_=f+0,p=f+1,R=f+2;u&&(_=u.getX(_),p=u.getX(p),R=u.getX(R)),je.a.fromBufferAttribute(h,_),je.b.fromBufferAttribute(h,p),je.c.fromBufferAttribute(h,R),r&&(je.a.applyMatrix4(Pe),je.b.applyMatrix4(Pe),je.c.applyMatrix4(Pe)),s.reset(),s.initialize(je,_,p,R),Ac.length=0,a0.clear(),je.getNormal(o0);let E=e.coplanarSet.get(M);if(E)for(let T of E){let C=3*T,P=C+0,N=C+1,D=C+2;g&&(P=g.getX(P),N=g.getX(N),D=g.getX(D));let U=a0.getInstance();U.a.fromBufferAttribute(x,P),U.b.fromBufferAttribute(x,N),U.c.fromBufferAttribute(x,D),r||(U.a.applyMatrix4(Ai),U.b.applyMatrix4(Ai),U.c.applyMatrix4(Ai)),Ac.push(U)}if(s.addConstraintEdge){let T=e.getIntersectionEdges(M);if(T)for(let C of T)s.addConstraintEdge(C);s.triangulate()}else{let C=e.intersectionSet.get(M);for(let P=0,N=C.length;P<N;P++){let D=C[P],U=E&&E.has(D),B=3*D,F=B+0,$=B+1,W=B+2;g&&(F=g.getX(F),$=g.getX($),W=g.getX(W)),Ti.a.fromBufferAttribute(x,F),Ti.b.fromBufferAttribute(x,$),Ti.c.fromBufferAttribute(x,W),r||(Ti.a.applyMatrix4(Ai),Ti.b.applyMatrix4(Ai),Ti.c.applyMatrix4(Ai)),s.splitByTriangle(Ti,U)}}let{triangles:b,triangleIndices:S=[],triangleConnectivity:A=[]}=s;for(let T=0,C=o.length;T<C;T++)o[T].initInterpolatedAttributeData(n.geometry,xe,ei,_,p,R);Ec.clear();for(let T=0,C=b.length;T<C;T++){if(Ec.has(T))continue;let P=b[T],N=r?null:Pe,D=null;P.getMidpoint(s0);for(let U=0,B=Ac.length;U<B;U++){let F=Ac[U];if(F.containsPoint(s0)){F.getNormal(c0),D=o0.dot(c0)>0?oo:so;break}}D===null&&(D=Gh(P,d,N)),Ri.length=0,un.length=0;for(let U=0,B=i.length;U<B;U++){let F=Wh(i[U],D,r);F!==Mc&&(Ri.push(F),un.push(o[U]))}if(un.length!==0){let U=[T];for(;U.length>0;){let B=U.pop();if(Ec.has(B))continue;Ec.add(B);let F=S[B],$=null,W=null,H=null;F&&($=F[0],W=F[1],H=F[2]);let j=b[B];je.getBarycoord(j.a,ti.a),je.getBarycoord(j.b,ti.b),je.getBarycoord(j.c,ti.c);for(let st=0,q=un.length;st<q;st++){let nt=un[st],it=Ri[st]===kr,G=l!==it;nt.appendInterpolatedAttributeData(m,ti.a,$,G),G?(nt.appendInterpolatedAttributeData(m,ti.c,H,G),nt.appendInterpolatedAttributeData(m,ti.b,W,G)):(nt.appendInterpolatedAttributeData(m,ti.b,W,G),nt.appendInterpolatedAttributeData(m,ti.c,H,G))}}}}}return v.length}function u0(n,t,e,i,r,s,o=0){Pe.copy(t.matrixWorld).invert().multiply(n.matrixWorld),r?xe.copy(Pe):xe.identity();let a=xe.determinant()<0;ei.getNormalMatrix(xe).multiplyScalar(a?-1:1);let l=t.geometry.boundsTree,c=n.geometry.groupIndices,u=n.geometry.index,d=n.geometry.attributes.position,g=[],x=n.geometry.halfEdges,v=new Set(e.ids),y=Nr(n.geometry);for(let w=0;w<y&&v.size!==y;w++){if(v.has(w))continue;v.add(w),g.push(w);let M=3*w,m=M+0,f=M+1,_=M+2;u&&(m=u.getX(m),f=u.getX(f),_=u.getX(_)),Ke.a.fromBufferAttribute(d,m),Ke.b.fromBufferAttribute(d,f),Ke.c.fromBufferAttribute(d,_),r&&(Ke.a.applyMatrix4(Pe),Ke.b.applyMatrix4(Pe),Ke.c.applyMatrix4(Pe));let p=Gh(Ke,l,r?null:Pe);Ri.length=0,un.length=0;for(let R=0,E=i.length;R<E;R++){let b=Wh(i[R],p,r);b!==Mc&&(Ri.push(b),un.push(s[R]))}for(;g.length>0;){let R=g.pop();for(let E=0;E<3;E++){let b=x.getSiblingTriangleIndex(R,E);b!==-1&&!v.has(b)&&(g.push(b),v.add(b))}if(un.length!==0){let E=3*R,b=E+0,S=E+1,A=E+2;u&&(b=u.getX(b),S=u.getX(S),A=u.getX(A));let T=o===-1?0:c[R]+o;if(Ke.a.fromBufferAttribute(d,b),Ke.b.fromBufferAttribute(d,S),Ke.c.fromBufferAttribute(d,A),!Je(Ke))for(let C=0,P=un.length;C<P;C++){let N=un[C],B=Ri[C]===kr!==a;N.appendIndexFromGeometry(n.geometry,xe,ei,T,b,B),B?(N.appendIndexFromGeometry(n.geometry,xe,ei,T,A,B),N.appendIndexFromGeometry(n.geometry,xe,ei,T,S,B)):(N.appendIndexFromGeometry(n.geometry,xe,ei,T,S,B),N.appendIndexFromGeometry(n.geometry,xe,ei,T,A,B))}}}}}function dE(n){return n=~~n,n+4-n%4}var Tc=class{constructor(t,e=500){this.expansionFactor=1.5,this.type=t,this.length=0,this.array=null,this.setSize(e)}setType(t){if(t===this.type)return;if(this.length!==0)throw new Error("TypeBackedArray: Cannot change the type while there is used data in the buffer.");let e=this.array.buffer;this.array=new t(e),this.type=t}setSize(t){if(this.array&&t===this.array.length)return;let e=this.type,i=dc()?SharedArrayBuffer:ArrayBuffer,r=new e(new i(dE(t*e.BYTES_PER_ELEMENT)));this.array&&r.set(this.array,0),this.array=r}expand(){let{array:t,expansionFactor:e}=this;this.setSize(t.length*e)}push(...t){let{array:e,length:i}=this;i+t.length>e.length&&(this.expand(),e=this.array);for(let r=0,s=t.length;r<s;r++)e[i+r]=t[r];this.length+=t.length}clear(){this.length=0}};var _e=new I,$h=new I,qh=new I,Yh=new I,Rc=new Se,pE=new Se,mE=new Se,gE=new Se;function xE(n,t,e,i,r,s=!1,o=!1){return r.set(0,0,0,0).addScaledVector(n,i.x).addScaledVector(t,i.y).addScaledVector(e,i.z),s&&r.normalize(),o&&r.multiplyScalar(-1),r}function f0(n,t,e){switch(t){case 1:e.push(n.x);break;case 2:e.push(n.x,n.y);break;case 3:e.push(n.x,n.y,n.z);break;case 4:e.push(n.x,n.y,n.z,n.w);break}}var ao=class extends Tc{get count(){return this.length/this.itemSize}constructor(...t){super(...t),this.itemSize=1,this.normalized=!1}},Cc=class{constructor(){this.attributeData={},this.groupIndices=[],this.forwardIndexMap=new Map,this.invertedIndexMap=new Map,this.interpolatedFields={}}initFromGeometry(t,e){this.clear();let{attributeData:i}=this,r=t.attributes;for(let s=0,o=e.length;s<o;s++){let a=e[s],l=r[a],c=l.array.constructor;i[a]||(i[a]=new ao(c)),i[a].setType(c),i[a].itemSize=l.itemSize,i[a].normalized=l.normalized}for(let s in i.attributes)e.includes(s)||i.delete(s)}initInterpolatedAttributeData(t,e,i,r,s,o){let{attributeData:a,interpolatedFields:l}=this,{attributes:c}=t;for(let u in a){let h=c[u];if(!h)throw new Error(`CSG Operations: Attribute ${u} not available on geometry.`);let d,g,x;if(u==="position"?(d=$h.fromBufferAttribute(h,r).applyMatrix4(e),g=qh.fromBufferAttribute(h,s).applyMatrix4(e),x=Yh.fromBufferAttribute(h,o).applyMatrix4(e)):u==="normal"?(d=$h.fromBufferAttribute(h,r).applyNormalMatrix(i),g=qh.fromBufferAttribute(h,s).applyNormalMatrix(i),x=Yh.fromBufferAttribute(h,o).applyNormalMatrix(i)):u==="tangent"?(d=$h.fromBufferAttribute(h,r).transformDirection(e),g=qh.fromBufferAttribute(h,s).transformDirection(e),x=Yh.fromBufferAttribute(h,o).transformDirection(e)):(d=pE.fromBufferAttribute(h,r),g=mE.fromBufferAttribute(h,s),x=gE.fromBufferAttribute(h,o)),!l[u])l[u]=[d.clone(),g.clone(),x.clone()];else{let v=l[u];v[0].copy(d),v[1].copy(g),v[2].copy(x)}}}appendInterpolatedAttributeData(t,e,i=null,r=!1){let{groupIndices:s,attributeData:o,interpolatedFields:a,forwardIndexMap:l,invertedIndexMap:c}=this;for(;s.length<=t;)s.push(new ao(Uint32Array));let u=r?c:l,h=s[t];if(i!==null&&u.has(i))h.push(u.get(i));else{u.set(i,o.position.count),h.push(o.position.count);for(let d in a){let g=o[d],x=d==="normal"||d==="tangent",v=r&&x,y=g.itemSize,[w,M,m]=a[d];xE(w,M,m,e,Rc,x,v),f0(Rc,y,g)}}}appendIndexFromGeometry(t,e,i,r,s,o=!1){let{groupIndices:a,attributeData:l,forwardIndexMap:c,invertedIndexMap:u}=this;for(;a.length<=r;)a.push(new ao(Uint32Array));let h=o?u:c,d=a[r];if(s!==null&&h.has(s))d.push(h.get(s));else{h.set(s,l.position.count),d.push(l.position.count);let{attributes:g}=t;for(let x in l){let v=l[x],y=g[x];if(!y)throw new Error(`CSG Operations: Attribute ${x} not available on geometry.`);let w=y.itemSize;x==="position"?(_e.fromBufferAttribute(y,s).applyMatrix4(e),v.push(_e.x,_e.y,_e.z)):x==="normal"?(_e.fromBufferAttribute(y,s).applyNormalMatrix(i),o&&_e.multiplyScalar(-1),v.push(_e.x,_e.y,_e.z)):x==="tangent"?(_e.fromBufferAttribute(y,s).transformDirection(e),o&&_e.multiplyScalar(-1),v.push(_e.x,_e.y,_e.z)):(Rc.fromBufferAttribute(y,s),f0(Rc,w,v))}}}buildGeometry(t,e){let i=!1,{groupIndices:r,attributeData:s}=this,{attributes:o,index:a}=t;for(let u in s){let h=s[u],{type:d,itemSize:g,normalized:x,length:v,count:y}=h,w=h.array.buffer,M=o[u];(!M||M.count<y||M.array.type!==d)&&(M=new wt(new d(v),g,x),t.setAttribute(u,M),i=!0),M.array.set(new d(w,0,v),0),M.needsUpdate=!0}let l=r.reduce((u,h)=>h.count+u,0);(!t.index||a.count<l||a.array.type!==Uint32Array)&&(t.setIndex(new wt(new Uint32Array(l),1)),i=!0),t.clearGroups();let c=0;for(let u=0,h=Math.min(e.length,r.length);u<h;u++){let{index:d,materialIndex:g}=e[u],{count:x}=r[d],v=r[d].array.buffer;x!==0&&(t.index.array.set(new Uint32Array(v,0,x),c),t.addGroup(c,x,g),c+=x)}t.setDrawRange(0,c),t.boundsTree=null,t.boundingBox=null,t.boundingSphere=null,i&&t.dispose()}clearIndexMap(){this.forwardIndexMap.clear(),this.invertedIndexMap.clear()}clear(){let{groupIndices:t,attributeData:e}=this;this.interpolatedFields={};for(let i in e)e[i].clear();t.forEach(i=>{i.clear()}),this.clearIndexMap()}};function d0(n,t){for(let e in n.attributes)t.includes(e)||(n.deleteAttribute(e),n.dispose());return n}function p0(n,t){let e=[];for(let i=0,r=n.length;i<r;i++){let s=n[i],o=t[s.materialIndex];e.push({...s,materialIndex:t.indexOf(o)})}return e}function m0(n,t){let e=[],i=new Map;for(let r=0,s=n.length;r<s;r++){let o=n[r];i.has(o.materialIndex)||(i.set(o.materialIndex,e.length),e.push(t[o.materialIndex])),o.materialIndex=i.get(o.materialIndex)}return e}function g0(n){for(let t=0;t<n.length-1;t++){let e=n[t],i=n[t+1];if(e.materialIndex===i.materialIndex){let r=e.start,s=i.start+i.count;i.start=r,i.count=s-r,n.splice(t,1),t--}}}function Zh(n,t){let e=t;return Array.isArray(t)||(e=[],n.forEach(i=>{e[i.materialIndex]=t})),e}var Ic=class{get useCDTClipping(){return this.triangleSplitter instanceof eo}set useCDTClipping(t){t!==this.useCDTClipping&&(this.triangleSplitter=t?new eo:new io)}constructor(){this.triangleSplitter=new io,this.geometryBuilders=[],this.attributes=["position","uv","normal"],this.useGroups=!0,this.consolidateGroups=!0,this.removeUnusedMaterials=!0,this.debug=new Sc}getGroupRanges(t){return!this.useGroups||t.groups.length===0?[{start:0,count:1/0,materialIndex:0}]:t.groups.map(i=>({...i}))}evaluate(t,e,i,r=new Qn){let s=!0;if(Array.isArray(i)||(i=[i]),Array.isArray(r)||(r=[r],s=!1),r.length!==i.length)throw new Error("Evaluator: operations and target array passed as different sizes.");t.prepareGeometry(),e.prepareGeometry();let{triangleSplitter:o,geometryBuilders:a,attributes:l,useGroups:c,consolidateGroups:u,removeUnusedMaterials:h,debug:d}=this;for(;a.length<r.length;)a.push(new Cc);r.forEach((m,f)=>{a[f].initFromGeometry(t.geometry,l),d0(m.geometry,l)}),d.init(),h0(t,e,i,o,a,{useGroups:c}),d.complete();let g=this.getGroupRanges(t.geometry),x=Zh(g,t.material),v=this.getGroupRanges(e.geometry),y=Zh(v,e.material);v.forEach(m=>m.materialIndex+=x.length);let w=[...x,...y],M=[...g,...v].map((m,f)=>({...m,index:f}));return c?c&&u&&(M=p0(M,w),M.sort((m,f)=>m.materialIndex-f.materialIndex)):M=[{start:0,count:1/0,index:0,materialIndex:0}],r.forEach((m,f)=>{let _=m.geometry;a[f].buildGeometry(_,M),t.matrixWorld.decompose(m.position,m.quaternion,m.scale),m.updateMatrix(),m.matrixWorld.copy(t.matrixWorld),c?(m.material=w,u&&g0(_.groups),h&&(m.material=m0(_.groups,w))):m.material=w[0]}),s?r:r[0]}evaluateHierarchy(t,e=new Qn){t.updateMatrixWorld(!0);let i=(s,o)=>{let a=s.children;for(let l=0,c=a.length;l<c;l++){let u=a[l];u.isOperationGroup?i(u,o):o(u)}},r=s=>{let o=s.children,a=!1;for(let c=0,u=o.length;c<u;c++){let h=o[c];a=r(h)||a}let l=s.isDirty();if(l&&s.markUpdated(),a&&!s.isOperationGroup){let c;return i(s,u=>{c?c=this.evaluate(c,u,u.operation):c=this.evaluate(s,u,u.operation)}),s._cachedGeometry=c.geometry,s._cachedMaterials=c.material,!0}else return a||l};return r(t),e.geometry=t._cachedGeometry,e.material=t._cachedMaterials,e}reset(){this.triangleSplitter.reset()}};var co=class extends Lr{updateFrom(t){let e=t.attributes.position,i=t.index,r=i?.count??e.count,{start:s,count:o}=t.drawRange;if(this.useAllAttributes||this.matchDisjointEdges||this.useDrawRange&&(s!==0||o!==1/0)||!Number.isSafeInteger(e.count*e.count))return super.updateFrom(t);let a=new Int32Array(e.count),l=new Map,c=new Map,u=new Int32Array(3),h=new Int32Array(r).fill(-1),d=0;for(let g=0;g<r;g+=3){for(let x=0;x<3;x++){let v=i?i.getX(g+x):g+x,y=a[v];if(!y){let w=e.getX(v)*1e6+.5|0,M=e.getY(v)*1e6+.5|0,m=e.getZ(v)*1e6+.5|0,f=w+","+M+","+m;y=l.get(f),y===void 0&&(y=l.size+1,l.set(f,y)),a[v]=y}u[x]=y-1}for(let x=0;x<3;x++){let v=u[x],y=u[(x+1)%3],w=y*e.count+v,M=c.get(w);M===void 0?c.set(v*e.count+y,g+x):(h[g+x]=M,h[M]=g+x,c.delete(w),d+=2)}}this.matchedEdges=d,this.unmatchedEdges=r-d,this.data=h}};var yE=new I(0,1,0),Jh=new Ic;Jh.useGroups=!1;Jh.attributes=["position","normal","uv"];var x0=new cn;function zr(n,t,e,i,r=0){let s=new I(...t).normalize();if(!(e>0&&e<1e4&&i>0&&i<1e5)||s.lengthSq()<.9)throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0435 \u0440\u0430\u0437\u043C\u0435\u0440\u044B \u043E\u0442\u0432\u0435\u0440\u0441\u0442\u0438\u044F.");let o=new dr(e,e,i+r*2,24,1);return o.applyQuaternion(new Jt().setFromUnitVectors(yE,s)),o.translate(...new I(...n).addScaledVector(s,i/2)),o}function lo(n,t,{retainSource:e=!1}={}){let i=new Qn(n,x0);i.updateMatrixWorld(!0);for(let r of t){i.geometry.halfEdges??=new co,r.halfEdges??=new co;let s=new Qn(r,x0);s.updateMatrixWorld(!0);let o=Jh.evaluate(i,s,1);if(!o.geometry.attributes.position.count)throw new Error("\u041E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u0443\u0434\u0430\u043B\u0438\u043B\u0430 \u0432\u0441\u044E \u0434\u0435\u0442\u0430\u043B\u044C.");i.geometry!==n&&i.geometry.dispose(),i=o}return i.geometry!==n&&!e&&n.dispose(),i.geometry.computeBoundingBox(),i.geometry}function _0(n){let t=n,e=[],i=t.holes||[],r=(l,c=1)=>e.push(zr(l.position,l.direction,l.radius*c,l.depth)),s=(l,c)=>{let u=new _i(...l);u.translate(...c),e.push(u)},o=(l,c,u)=>{let h=new I(...c).sub(new I(...l));h.length()>.001&&e.push(zr(l,h.toArray(),u,h.length()))},a=l=>{let c=new Wn;c.absarc(0,0,l.radius,0,Math.PI*2,!1);let u=new En;u.absarc(0,0,Math.max(1,l.radius-1.2),0,Math.PI*2,!0),c.holes.push(u);let h=new Ae(c,{depth:Math.max(1,l.depth-1),bevelEnabled:!1,curveSegments:24});h.applyQuaternion(new Jt().setFromUnitVectors(new I(0,0,1),new I(...l.direction).normalize())),h.translate(...l.position),e.push(h),r({...l,position:new I(...l.position).addScaledVector(new I(...l.direction),l.depth-1).toArray(),depth:1})};if(t.drillingOnly||Ln(t.paramType))return e;if([3,8].includes(t.paramType))i.forEach(l=>r(l,.98));else if(t.paramType===1){let l=Math.max(t.max[1]-t.min[1],t.max[2]-t.min[2])/2,c=t.max[0]-t.min[0];if(!(l>0&&c>0))return e;e.push(zr([t.min[0],0,0],[1,0,0],l,Math.min(2,c))),e.push(zr([t.min[0]+2,0,0],[1,0,0],l*.82,Math.max(1,c-4)));let u=new Ns(l*.82,2,20);u.rotateZ(-Math.PI/2),u.translate(t.max[0]-1,0,0),e.push(u)}else if([2,9].includes(t.paramType))i.forEach(l=>r(l,l.radius>=7?.97:.75));else if([4,12].includes(t.paramType)){let l=i.find(c=>c.radius>=12);if(!l)return e;if(a(l),t.paramType===4){let u=i.filter(h=>Math.abs(h.direction[1])>.9)[0]?.position[0]??t.max[0]-1.5;s([7,3,Math.max(32,t.max[2]-t.min[2])],[u,1.5,0]),s([Math.max(1,u-l.position[0]),5,12],[(u+l.position[0])/2,l.position[1],0])}else s([7,36,3],[20,0,1.5]),o([l.position[0],0,1.5],[20,0,1.5],4)}return e}function y0(n,t=30,{silhouettesOnly:e=!1}={}){let i=n.getAttribute("position"),r=n.getIndex(),s=new Map,o=new bt,a=new I,l=[o.a,o.b,o.c],c=Math.cos(qu.degToRad(t)),u=y=>`${Math.round(y.x*1e4)},${Math.round(y.y*1e4)},${Math.round(y.z*1e4)}`;for(let y=0;y<(r?r.count:i.count);y+=3){for(let M=0;M<3;M++)l[M].fromBufferAttribute(i,r?r.getX(y+M):y+M);if(o.getNormal(a),!Number.isFinite(a.lengthSq())||a.lengthSq()<.5)continue;let w=l.map(u);if(new Set(w).size===3)for(let M=0;M<3;M++){let m=(M+1)%3,f=w[M]<w[m]?w[M]+"|"+w[m]:w[m]+"|"+w[M],_=s.get(f);_?(_.count++,_.count===2&&(_.b=a.clone())):s.set(f,{p:l[M].clone(),q:l[m].clone(),a:a.clone(),b:null,count:1})}}let h=[],d=[],g=[],x=[];for(let y of s.values()){let w=y.b?y.a.dot(y.b):1;if(y.count===2&&w>1-1e-7)continue;let M=y.count!==2||w<=c;if(!(e&&M)){h.push(...y.p,...y.q);for(let m=0;m<2;m++)d.push(...y.a),g.push(...y.b||y.a),x.push(Number(M))}}let v=new gt;return v.setAttribute("position",new pt(h,3)),v.setAttribute("contourNormalA",new pt(d,3)),v.setAttribute("contourNormalB",new pt(g,3)),v.setAttribute("contourAlways",new pt(x,1)),v}function v0(n){return vE(new ln({...n,name:"XRayHardwareContours"}))}function vE(n){return n.userData.contourShader=!0,n.onBeforeCompile=t=>{t.vertexShader=`attribute vec3 contourNormalA;
attribute vec3 contourNormalB;
attribute float contourAlways;
varying float vContourVisible;
`+t.vertexShader,t.vertexShader=t.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
    vec3 contourView = isOrthographic ? vec3(0.0,0.0,1.0) : normalize(-mvPosition.xyz);
    float facingA = dot(normalize(normalMatrix * contourNormalA),contourView);
    float facingB = dot(normalize(normalMatrix * contourNormalB),contourView);
    vContourVisible = contourAlways > 0.5 || facingA * facingB <= 0.0 ? 1.0 : 0.0;
`),t.fragmentShader=`varying float vContourVisible;
`+t.fragmentShader,t.fragmentShader=t.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
    if(vContourVisible < 0.5) discard;
`)},n.customProgramCacheKey=()=>"bazis_hardware_contours_v1",n}function bE(n){let t=n.attributes.position,e=n.index,i=[],r=new I,s=new I,o=new I,a=new I;for(let l=0;l<(e?.count??t.count);l+=3){let c=[0,1,2].map(d=>e?e.getX(l+d):l+d);r.fromBufferAttribute(t,c[0]),s.fromBufferAttribute(t,c[1]),o.fromBufferAttribute(t,c[2]);let u=Math.max(r.distanceTo(s),s.distanceTo(o),o.distanceTo(r)),h=a.subVectors(s,r).cross(o.clone().sub(r)).length();u>.001&&h/u>.001&&i.push(...c)}return new gt().setAttribute("position",t).setIndex(i)}function b0(n,{silhouettes:t=!1}={}){let e=bE(n);if(!e.index.count)return e.dispose(),new gt().setAttribute("position",new pt([],3));let i=new Sn(e,30),r=i.attributes.position,s=new Pr(e,{maxLeafSize:8}),o=e.attributes.position,a=e.index,l=[],c=new I,u=new I,h=new I,d=new bt,g=new I,x=new I,v=new ge,y={},w=new I,M=new I,m=new I,f=new I;function _(R,E){v.origin.copy(R).addScaledVector(E,.08),v.direction.copy(E).negate();let b=s.raycastFirst(v,Ve,0,.16);return b&&Math.abs(b.distance-.08)<.015}for(let R=0;R<r.count;R+=2){c.fromBufferAttribute(r,R),u.fromBufferAttribute(r,R+1),h.addVectors(c,u).multiplyScalar(.5),s.closestPointToPoint(h,y);let E=y.faceIndex;d.a.fromBufferAttribute(o,a?a.getX(E*3):E*3),d.b.fromBufferAttribute(o,a?a.getX(E*3+1):E*3+1),d.c.fromBufferAttribute(o,a?a.getX(E*3+2):E*3+2),d.getNormal(g),x.subVectors(u,c).normalize().cross(g).multiplyScalar(.035);let b=S=>(w.copy(c).lerp(u,S),_(w.clone().add(x),g)&&_(w.clone().sub(x),g));if(g.lengthSq()>.9){if(b(.5))continue;let S=c.distanceToSquared(u);if(S>100&&b(.2113248654)&&b(.7886751346)){M.subVectors(u,c);let A=[0,1];for(let T=0;T<o.count;T++){m.fromBufferAttribute(o,T),f.subVectors(m,c);let C=f.dot(M)/S;C>0&&C<1&&f.addScaledVector(M,-C).lengthSq()<4e-4&&A.push(C)}A.sort((T,C)=>T-C);for(let T=1;T<A.length;T++){let C=A[T-1],P=A[T];(P-C)**2*S<1e-6||b((C+P)/2)||l.push(...w.copy(c).lerp(u,C),...w.copy(c).lerp(u,P))}continue}}l.push(...c,...u)}i.dispose();let p=new gt().setAttribute("position",new pt(l,3));if(t){let R=y0(e,30,{silhouettesOnly:!0}),E=l.length/3,b=Array(l.length).fill(0),S=Array(E).fill(1);p.setAttribute("position",new pt([...l,...R.attributes.position.array],3));for(let A of["contourNormalA","contourNormalB"])p.setAttribute(A,new pt([...b,...R.attributes[A].array],3));p.setAttribute("contourAlways",new pt([...S,...R.attributes.contourAlways.array],1)),R.dispose()}return e.dispose(),p}var w0=.04,Pc=(n,t)=>Math.hypot(n[0]-t[0],n[1]-t[1])<w0,Vr=(n,t)=>Math.hypot(n[0]-t[0],n[1]-t[1])<1e-8,Hr=Object.freeze({errorMm:.05,arcSegments:4096,contourPoints:2e5}),Nc=Math.PI*2,ME=n=>(n%Nc+Nc)%Nc;function M0(n,t,e,i,r=4){if(!(t>0)||!Number.isFinite(t)||!Array.isArray(n)||n.length!==2||!n.every(Number.isFinite)||!Number.isFinite(e)||!Number.isFinite(i)||!i)throw Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0434\u0443\u0433\u0430 \u043A\u043E\u043D\u0442\u0443\u0440\u0430.");let s=Math.min(Math.PI/24,4*Math.asin(Math.sqrt(Math.min(1,Hr.errorMm/(2*t))))),o=Math.abs(i),a=Math.sign(i),l=Math.max(r,Math.ceil(o/s));if(!Number.isSafeInteger(l)||l>Hr.arcSegments)throw Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u0430\u044F \u0434\u0443\u0433\u0430 \u043A\u043E\u043D\u0442\u0443\u0440\u0430: \u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u043F\u0440\u0435\u0434\u0435\u043B \u0442\u043E\u0447\u043D\u043E\u0441\u0442\u0438 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F.");let c=Array.from({length:l+1},(u,h)=>{let d=o*h/l,g=e+a*d;return{progress:d,point:[n[0]+Math.cos(g)*t,n[1]+Math.sin(g)*t]}});for(let[u,h]of[[0,[t,0]],[Math.PI/2,[0,t]],[Math.PI,[-t,0]],[Math.PI*1.5,[0,-t]]]){let d=ME(a*(u-e));if(d>1e-12&&d<o-1e-12){let g=[n[0]+h[0],n[1]+h[1]],x=c.find(v=>Math.abs(v.progress-d)<1e-12);x?x.point=g:c.push({progress:d,point:g})}}if(c.length-1>Hr.arcSegments)throw Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u0430\u044F \u0434\u0443\u0433\u0430 \u043A\u043E\u043D\u0442\u0443\u0440\u0430: \u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u043F\u0440\u0435\u0434\u0435\u043B \u0442\u043E\u0447\u043D\u043E\u0441\u0442\u0438 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F.");return c.sort((u,h)=>u.progress-h.progress).map(u=>u.point)}function Ne(n){if(n.type==="line")return[n.a,n.b];if(n.type==="circle"){if(!(n.radius>0))throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0440\u0430\u0434\u0438\u0443\u0441 \u043E\u043A\u0440\u0443\u0436\u043D\u043E\u0441\u0442\u0438.");let a=M0(n.c,n.radius,0,(n.direction===0?-1:1)*Nc,64);return a[0]=[n.c[0]+n.radius,n.c[1]],a[a.length-1]=a[0],a}let t=Math.atan2(n.a[1]-n.c[1],n.a[0]-n.c[0]),e=Math.atan2(n.b[1]-n.c[1],n.b[0]-n.c[0]),i=Math.hypot(n.a[0]-n.c[0],n.a[1]-n.c[1]),r=Math.hypot(n.b[0]-n.c[0],n.b[1]-n.c[1]);if(Math.abs(i-r)>w0||![0,1].includes(n.direction))throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u0434\u0443\u0433\u0430.");let s=e-t;n.direction&&s<=0&&(s+=2*Math.PI),!n.direction&&s>=0&&(s-=2*Math.PI);let o=M0(n.c,i,t,s);return o[0]=n.a,o[o.length-1]=n.b,o}function wE(n,t){let e=!1;for(let i=0,r=t.length-1;i<t.length;r=i++){let s=t[i],o=t[r];s[1]>n[1]!=o[1]>n[1]&&n[0]<(o[0]-s[0])*(n[1]-s[1])/(o[1]-s[1])+s[0]&&(e=!e)}return e}function ye(n){let t=[],e=[],i=0;for(let s of n){let o=Ne(s);if(i+=o.length,i>Hr.contourPoints)throw Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0443\u0440: \u043F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u043F\u0440\u0435\u0434\u0435\u043B \u0442\u043E\u0447\u0435\u043A \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F.");t.push(o)}for(;t.length;){let s=t.shift().slice();for(;!Vr(s[0],s[s.length-1]);){let l=s[s.length-1],c=t.findIndex(h=>Vr(l,h[0])||Vr(l,h[h.length-1]));if(c<0){if(Pc(s[0],l))break;c=t.findIndex(h=>Pc(l,h[0])||Pc(l,h[h.length-1]))}if(c<0)throw new Error("\u041A\u043E\u043D\u0442\u0443\u0440 \u0434\u0435\u0442\u0430\u043B\u0438 \u043D\u0435 \u0437\u0430\u043C\u043A\u043D\u0443\u0442.");let u=t.splice(c,1)[0];!Vr(l,u[0])&&(Vr(l,u[u.length-1])||!Pc(l,u[0]))&&(u=u.slice().reverse()),s.push(...u.slice(1))}if(s=s.slice(0,-1).filter((l,c,u)=>!c||!Vr(l,u[c-1])),s.length<3)throw new Error("\u041F\u0443\u0441\u0442\u043E\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0434\u0435\u0442\u0430\u043B\u0438.");let o=s.map(l=>new et(...l)),a=Math.abs(se.area(o));if(a<1e-10)throw new Error("\u041A\u043E\u043D\u0442\u0443\u0440 \u043D\u0443\u043B\u0435\u0432\u043E\u0439 \u043F\u043B\u043E\u0449\u0430\u0434\u0438.");e.push({points:s,vectors:o,area:a})}e.sort((s,o)=>o.area-s.area);let r=[];for(let s=0;s<e.length;s++){let o=e[s],a=e.slice(0,s).filter(l=>wE(o.points[0],l.points));a.length%2===0?(o.shape=new Wn(o.vectors),r.push(o.shape)):a.reverse().find(c=>c.shape).shape.holes.push(new En(o.vectors))}return r}var uo=(n,t)=>Math.hypot(n[0]-t[0],n[1]-t[1])<.04;function jh(n){if(!n?.length)throw new Error("\u0422\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u044F \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442.");let t=n.map(Ne),e=t.shift().slice();for(;t.length;){let l=e.at(-1),c=t.findIndex(h=>uo(l,h[0])||uo(l,h.at(-1)));if(c<0)throw new Error("\u0422\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u044F \u0441\u043E\u0441\u0442\u043E\u0438\u0442 \u0438\u0437 \u043D\u0435\u0441\u0432\u044F\u0437\u0430\u043D\u043D\u044B\u0445 \u0443\u0447\u0430\u0441\u0442\u043A\u043E\u0432.");let u=t.splice(c,1)[0];uo(l,u[0])||(u=u.slice().reverse()),e.push(...u.slice(1))}if(e=e.filter((l,c,u)=>!c||!uo(l,u[c-1])),e.length<2||e.length>4096)throw new Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u0430\u044F \u0434\u043B\u0438\u043D\u0430 \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u0438.");let i=uo(e[0],e.at(-1));i&&(e[e.length-1]=e[0].slice());let r=e.length-1,o=e.slice(1).map((l,c)=>new et(l[0]-e[c][0],l[1]-e[c][1]).normalize()).map(l=>new et(-l.y,l.x)),a=e.map((l,c)=>{let u=c?o[c-1]:i?o.at(-1):o[0],h=c<r?o[c]:i?o[0]:o.at(-1),d=1+u.dot(h);if(d<.01)throw new Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043E\u0441\u0442\u0440\u044B\u0439 \u0440\u0430\u0437\u0432\u043E\u0440\u043E\u0442 \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u0438.");return u.clone().add(h).divideScalar(d)});return{points:e,frames:a,closed:i,count:r}}function ho(n,t){let{points:e,frames:i,closed:r,count:s}=jh(t),o=ye(n);if(o.reduce((h,d)=>h+d.getPoints().length+d.holes.reduce((g,x)=>g+x.getPoints().length,0),0)*e.length>2e5)throw new Error("\u0422\u0435\u043B\u043E \u043F\u043E \u0442\u0440\u0430\u0435\u043A\u0442\u043E\u0440\u0438\u0438 \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u043E\u0435.");let l=new Ae(o,{depth:s,steps:s,bevelEnabled:!1}),c=l;if(r){c=new gt;for(let[h,d]of Object.entries(l.attributes)){let g=[];for(let x=0;x<d.count;x++)if(Math.abs(l.attributes.normal.getZ(x))<.5)for(let v=0;v<d.itemSize;v++)g.push(d.array[x*d.itemSize+v]);c.setAttribute(h,new pt(g,d.itemSize))}l.dispose()}let u=c.attributes.position;for(let h=0;h<u.count;h++){let d=u.getX(h),g=u.getY(h),x=Math.round(u.getZ(h));u.setXYZ(h,e[x][0]+i[x].x*d,e[x][1]+i[x].y*d,g)}return c.computeVertexNormals(),c}Nn();var Kh=(n,t)=>Math.hypot(n[0]-t[0],n[1]-t[1])<.04;function S0(n){let t=n.map(i=>({element:i,points:Ne(i)})),e=[];for(;t.length;){let i=t.findIndex(s=>!t.some(o=>s!==o&&Kh(o.points.at(-1),s.points[0])));i<0&&(i=0);let r=[t.splice(i,1)[0]];for(;!Kh(r[0].points[0],r.at(-1).points.at(-1));){let s=t.findIndex(o=>Kh(r.at(-1).points.at(-1),o.points[0]));if(s<0)break;r.push(t.splice(s,1)[0])}e.push(r.map(s=>s.element))}return e}function E0(n,t){let e=t.extrusionOffset||0,i=Math.min(t.thickness,Math.abs(n.depth));return n.depth>0?[e,e+i]:[e+t.thickness-i,e+t.thickness]}function SE(n,t){n.computeBoundingBox();let e=n.getAttribute("position"),i=n.index,r=s=>i?i.getX(s):s;for(let[s,o]of[["min",-1],["max",1]]){let a=n.boundingBox[s].z;if(a!==t[s].z)continue;let l=!1,c=!0;for(let h=0;h<(i?.count??e.count);h+=3){let d=r(h),g=r(h+1),x=r(h+2),v=+(e.getZ(d)===a)+ +(e.getZ(g)===a)+ +(e.getZ(x)===a);if(!v)continue;let y=e.getX(g)-e.getX(d),w=e.getY(g)-e.getY(d),M=e.getX(x)-e.getX(d),m=e.getY(x)-e.getY(d);if(y*m!==w*M)if(v===3)l=!0;else{c=!1;break}}if(!l||!c)continue;let u=a+o*Math.max(.015,Math.abs(a)*2**-22);for(let h=0;h<e.count;h++)e.getZ(h)===a&&e.setZ(h,u);e.needsUpdate=!0}return n.computeBoundingBox(),n.boundingSphere&&n.computeBoundingSphere(),n}function A0(n,t,{csgBounds:e}={}){let i=s=>e?SE(s,e):s;if(n.kind==="pocket"){let[s,o]=E0(n,t),a=new Ae(ye(n.contour),{depth:o-s,bevelEnabled:!1,steps:1});return a.translate(0,0,s),[i(a)]}let r=[];try{for(let s of S0(n.trajectory))r.push(i(ho(n.contour,s)));return r}catch(s){throw r.forEach(o=>o.dispose()),s}}function T0(n,t){if(n.kind==="pocket"){let[o,a]=E0(n,t),l=de(n.contour);return ye(n.contour).map(c=>{let u=c.getPoints().map(h=>[h.x,h.y]);for(let h of c.holes){let d=h.getPoints().map(g=>[g.x,g.y]);u.push(u[0],...d,d[0],u[0])}return{low:o,high:a,points:u,width:l.width,length:l.height}})}let e=de(n.contour),i=t.extrusionOffset||0,r=Math.max(i,e.min[1]),s=Math.min(i+t.thickness,e.max[1]);return S0(n.trajectory).map(o=>{let{points:a,frames:l}=jh(o),c=d=>a.map((g,x)=>[g[0]+l[x].x*d,g[1]+l[x].y*d]),u=[...c(e.min[0]),...c(e.max[0]).reverse()],h=a.slice(1).reduce((d,g,x)=>d+Math.hypot(g[0]-a[x][0],g[1]-a[x][1]),0);return{low:r,high:s,width:e.width,length:h,points:u}})}var Lc=(n,t)=>Math.hypot(n[0]-t[0],n[1]-t[1])<.025,Qh=n=>n.reduce((t,e,i)=>{let r=n[(i+1)%n.length];return t+e[0]*r[1]-r[0]*e[1]},0)/2,R0=n=>{let t=n.filter((e,i)=>!i||!Lc(e,n[i-1]));return t.length>1&&Lc(t[0],t.at(-1))&&t.pop(),t};function C0(n,[t,e]){let i=R0(n),r=Math.sign(Qh(i)),s=c=>[Math.abs(c[0])<.025,Math.abs(c[0]-t)<.025,Math.abs(c[1])<.025,Math.abs(c[1]-e)<.025],o=i.findIndex(c=>s(c).some(Boolean));if(o<0)return[];let a=[],l=[i[o]];for(let c=1;c<=i.length;c++){let u=i[(o+c)%i.length];if(l.push(u),!s(u).some(Boolean))continue;let h=s(l[0]).findIndex((d,g)=>d&&s(u)[g]);if(h>=0&&l.length>=3&&Math.abs(Qh(l))>.025&&a.push({points:l,boundaryPoints:l,edge:["left","right","bottom","top"][h]}),h<0&&l.length>=3){let d=s(l[0]),g=s(u),x=d.flatMap((y,w)=>y?g.flatMap((M,m)=>M&&Math.floor(w/2)!==Math.floor(m/2)?[[w,m]]:[]):[])[0],v=l.slice(1,-1).some((y,w)=>{let M=l[w],m=l[w+2],f=[y[0]-M[0],y[1]-M[1]],_=[m[0]-y[0],m[1]-y[1]];return r*(f[0]*_[1]-f[1]*_[0])<-1e-6*Math.hypot(...f)*Math.hypot(..._)});if(x&&v){let y=x.find(m=>m<2)===0?0:t,w=x.find(m=>m>=2)===2?0:e,M=[...l,[y,w]];Math.abs(Qh(M))>.025&&a.push({points:M,boundaryPoints:l,corner:!0,edges:x.map(m=>["left","right","bottom","top"][m])})}}l=[u]}return a}function Dc(n,t,{closed:e=!0}={}){let i=e?R0(n):n,r=[];for(let o of t){let a=o.points;if(!a?.length)continue;let l=null;for(let x=0;x<i.length&&!l;x++)for(let v of[1,-1])!e&&(x+(a.length-1)*v<0||x+(a.length-1)*v>=i.length)||a.every((y,w)=>Lc(y,i[(x+w*v+i.length*2)%i.length]))&&(l={i:x,direction:v});if(!l)continue;let{type:c,c:u,radius:h}=o,d=l.direction===1?o.a:o.b,g=l.direction===1?o.b:o.a;r.push({type:c,a:d,b:g,c:u,radius:c==="arc"?Math.hypot(o.a[0]-u[0],o.a[1]-u[1]):h,contourId:o.id,index:l.direction===1?l.i:l.i-a.length+1})}r.sort((o,a)=>(o.index+i.length)%i.length-(a.index+i.length)%i.length),r.forEach(o=>delete o.index);let s;if(e&&r.length&&r.every(o=>o.type==="arc"||o.type==="circle")){let o=r[0];r.every(a=>Lc(a.c,o.c)&&Math.abs(a.radius-o.radius)<.025)&&i.every(a=>Math.abs(Math.hypot(a[0]-o.c[0],a[1]-o.c[1])-o.radius)<.025)&&(s={center:o.c,radius:o.radius})}return{segments:r,...s?{circle:s}:{}}}var In=(n,t)=>Array.isArray(n)&&n.length===t&&n.every(Number.isFinite),EE=(n,t)=>Math.hypot(n[0]-t[0],n[1]-t[1])<=1e-4,ee=()=>{throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0444\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u0444\u0443\u0440\u043D\u0438\u0442\u0443\u0440\u044B.")};function I0(n){In(n,3)||ee();let t=Math.hypot(...n);return(!Number.isFinite(t)||t<1e-8)&&ee(),new I(...n).divideScalar(t)}function P0(n){let t=I0(n),e=new Jt().setFromUnitVectors(new I(0,0,1),t);return{x:new I(1,0,0).applyQuaternion(e).toArray(),y:new I(0,1,0).applyQuaternion(e).toArray()}}function Uc(n){(!n||!In(n.position,3)||!Number.isFinite(n.depth)||n.depth<=0||n.depth>=1e5||!Array.isArray(n.contour)||!n.contour.length||n.contour.length>4096)&&ee();let t=I0(n.direction);(!In(n.profileX,3)||!In(n.profileY,3))&&ee();let e=new I(...n.profileX),i=new I(...n.profileY);(Math.abs(e.length()-1)>1e-6||Math.abs(i.length()-1)>1e-6||Math.abs(e.dot(i))>1e-6||Math.abs(e.dot(t))>1e-6||Math.abs(i.dot(t))>1e-6||e.clone().cross(i).dot(t)<1-1e-6)&&ee(),e.normalize(),i.normalize();let r=[],s=[],o=[],a=c=>{let u=r.flatMap((h,d)=>EE(c,h)?[d]:[]);return u.length>1&&ee(),u.length?u[0]:(r.push(c),s.push(0),r.length-1)};for(let c of n.contour)(!c||!["line","arc","circle"].includes(c.type))&&ee(),c.type==="circle"?(!In(c.c,2)||!Number.isFinite(c.radius)||c.radius<=0)&&ee():((!In(c.a,2)||!In(c.b,2))&&ee(),c.type==="line"&&Math.hypot(c.a[0]-c.b[0],c.a[1]-c.b[1])<1e-9&&ee(),c.type==="arc"&&(!In(c.c,2)||![0,1].includes(c.direction)||Math.abs(Math.hypot(c.a[0]-c.c[0],c.a[1]-c.c[1])-Math.hypot(c.b[0]-c.c[0],c.b[1]-c.c[1]))>1e-4)&&ee(),s[a(c.a)]++,s[a(c.b)]++),o.push(...Ne(c).map(u=>u.slice())),o.length>Hr.contourPoints&&ee();(s.some(c=>c!==2)||o.some(c=>!In(c,2)))&&ee();let l=ye(n.contour);return l.length||ee(),{normal:t,x:e,y:i,samples:o,shapes:l,position:new I(...n.position)}}function N0(n,t=0){(!Number.isFinite(t)||t<0||t>1)&&ee();let{normal:e,x:i,y:r,shapes:s,position:o}=Uc(n),a=new ft().makeBasis(i,r,e);a.setPosition(o.addScaledVector(e,-t));let l=new Ae(s,{depth:n.depth+t*2,steps:1,bevelEnabled:!1});return l.applyMatrix4(a),l.computeBoundingBox(),(!l.attributes.position.count||![...l.boundingBox.min.toArray(),...l.boundingBox.max.toArray()].every(Number.isFinite))&&(l.dispose(),ee()),l}function tf(n){let{normal:t,x:e,y:i,samples:r,position:s}=Uc(n),o=new At;for(let a of r)for(let l of[0,n.depth])o.expandByPoint(s.clone().addScaledVector(e,a[0]).addScaledVector(i,a[1]).addScaledVector(t,l));return(o.isEmpty()||![...o.min.toArray(),...o.max.toArray()].every(Number.isFinite))&&ee(),o}function L0(n,t){let e=[];for(let i=0;i<n.length;i++){let r=n[i],s=n[(i+1)%n.length],o=t(r),a=t(s);if(o>=-1e-6&&e.push(r),o>=0!=a>=0){let l=o/(o-a);e.push([r[0]+l*(s[0]-r[0]),r[1]+l*(s[1]-r[1])])}}return e}var Ci=.025,D0=n=>Math.abs(n)<1e-5?0:n,U0=n=>new I(...n),B0=(n,t)=>[["left","right"],["bottom","top"],["B","A"]][n][t>0?1:0],F0=new WeakMap;function nf(n){let t=n.getPoints().map(e=>[e.x,e.y]);return t.length&&Math.hypot(...t[0].map((e,i)=>e-t.at(-1)[i]))<1e-7&&t.pop(),t}function k0(n,t=!1){let e=Uc(n);if(t&&(e.shapes.length!==1||e.shapes[0].holes.length))throw Error("\u041D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043A\u043E\u043D\u0442\u0443\u0440\u043E\u0432 \u0444\u0438\u0433\u0443\u0440\u043D\u043E\u0439 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \u0442\u0440\u0435\u0431\u0443\u044E\u0442 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E\u0439 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0447\u0435\u0440\u0442\u0435\u0436\u0430.");let i=nf(e.shapes[0]);if(i.length>4096)throw Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0444\u0438\u0433\u0443\u0440\u043D\u043E\u0439 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438.");return{...e,points:i,direction:e.normal,world:([r,s],o=0)=>e.position.clone().addScaledVector(e.x,r).addScaledVector(e.y,s).addScaledVector(e.normal,o)}}function O0(n,t,e,i){let r=[];for(let s=0;s<n.length;s++){let o=n[s],a=n[(s+1)%n.length],l=(o[t]-e)*(i?-1:1),c=(a[t]-e)*(i?-1:1);if(l>=-1e-8&&r.push(o),l>=0!=c>=0){let u=l/(l-c);r.push(o.map((h,d)=>h+u*(a[d]-h)))}}return r}function rf(n,t,e,i){for(let r of i)if(n=O0(n,r,t[r],!1),n=O0(n,r,e[r],!0),!n.length)break;return n}var ef=(n,t,e)=>(t[0]-n[0])*(e[1]-n[1])-(t[1]-n[1])*(e[0]-n[0]),z0=n=>n.reduce((t,e)=>[t[0]+e[0]/n.length,t[1]+e[1]/n.length],[0,0]);function*AE(n,t,e,i){let r=n.getAttribute("position"),s=n.index,o=(u,h)=>[Math.min(...u.map(d=>d[h])),Math.max(...u.map(d=>d[h]))],a=e.map(u=>({points:u,u:o(u,0),v:o(u,1)})),l=new I,c=Array.from({length:r.count},(u,h)=>(l.fromBufferAttribute(r,h).sub(t.position),[l.dot(t.x),l.dot(t.y),l.dot(t.normal)]));for(let u=0;u<(s?.count??r.count);u+=3){let h=[0,1,2].map(w=>c[s?s.getX(u+w):u+w]),d=ef(...h);if(Math.abs(d)<1e-8||(d<0?h.every(w=>w[2]>=i-Ci):h.every(w=>w[2]<=Ci)))continue;let[g,x]=o(h,0),[v,y]=o(h,1);for(let w of a){if(x<=w.u[0]||g>=w.u[1]||y<=w.v[0]||v>=w.v[1])continue;let M=w.points;for(let f=0;f<3&&M.length>=3;f++){let _=h[f],p=h[(f+1)%3];M=L0(M,R=>Math.sign(d)*ef(_,p,R))}if(M.length<3)continue;let m=M.slice(2).reduce((f,_,p)=>f+ef(M[0],M[p+1],_),0);Math.abs(m)>1e-7&&(yield z0(M))}}}function sf(n,t,e,i){let r=F0.get(n);if(r||F0.set(n,r=new WeakMap),!i&&r.has(t))return r.get(t);let s=k0(t);n.computeBoundingBox();let o=n.boundingBox,a=[];for(let x of[o.min.x,o.max.x])for(let v of[o.min.y,o.max.y])for(let y of[o.min.z,o.max.z]){let w=new I(x,v,y).sub(s.position);a.push([w.dot(s.x),w.dot(s.y)])}let l=[0,1].map(x=>Math.min(...a.map(v=>v[x]))),c=[0,1].map(x=>Math.max(...a.map(v=>v[x]))),u=[],h=[];for(let x of s.shapes){let v=nf(x),y=x.holes.map(nf),w=[...v,...y.flat()];for(let M of se.triangulateShape(v.map(m=>new et(...m)),y.map(m=>m.map(f=>new et(...f)))))u.push(M.map(m=>w[m]))}if(u.length>4096)throw Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u0430\u044F \u0444\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430.");function d(x){for(let v of e(n,s.world(x).toArray(),t.direction))Math.min(t.depth,v.end)-Math.max(0,v.start)>Ci&&h.push(v)}for(let x of u){let v=rf(x,l,c,[0,1]);if(v.length<3)continue;let y=z0(v),w=[y,...v.map(M=>M.map((m,f)=>m*.8+y[f]*.2))];for(let M of w)d(M)}if(i){let x=y=>h.some(w=>Math.min(y.end,w.end,t.depth)-Math.max(y.start,w.start,0)>Ci),v=i.filter(y=>!x(y));if(v.length){for(let y of AE(n,s,u,t.depth))if(d(y),v.every(x))break}}h.sort((x,v)=>x.start-v.start||x.end-v.end);let g=[];for(let x of h){let v=g.at(-1);v&&x.start<=v.end+1e-7?(x.end>v.end&&(v.end=x.end,v.exitNormal=x.exitNormal),U0(v.normal).dot(U0(x.normal))<1-1e-5&&(v.shapedUncertain=!0)):g.push({...x})}return i||r.set(t,g),g}function V0(n,t,e,{relative:i,zOffset:r=0,index:s=1}){let o=k0(n,!0),a=n.direction.findIndex(A=>Math.abs(A)>1-1e-5);if(a<0)throw Error("\u041D\u0430\u043A\u043B\u043E\u043D\u043D\u0430\u044F \u0444\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430: \u0444\u043E\u0440\u043C\u0430 \u0432 \u0447\u0435\u0440\u0442\u0435\u0436\u0435 \u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E\u0439 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438.");let l=Math.max(0,t.start),c=Math.min(n.depth,t.end),u=B0(a,-Math.sign(n.direction[a])),h=B0(a,Math.sign(n.direction[a]));e.computeBoundingBox();let d=e.boundingBox,g=d.min.toArray(),x=d.max.toArray(),v=[0,1,2].filter(A=>A!==a),y=o.points.map(A=>o.world(A,l).toArray()),w=o.points.map(A=>o.world(A,c).toArray()),M=rf(y,g,x,v),m=n.depth>=t.end-Ci;if(M.length<3)throw Error("\u0424\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u043D\u0435 \u0438\u043C\u0435\u0435\u0442 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u043E\u0433\u043E \u0432\u0445\u043E\u0434\u043D\u043E\u0433\u043E \u043A\u043E\u043D\u0442\u0443\u0440\u0430.");let f=[...y,...w],_=Math.max(g[2],Math.min(...f.map(A=>A[2]))),p=Math.min(x[2],Math.max(...f.map(A=>A[2])));if(p-_<Ci)throw Error("\u0424\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u043A\u0430\u0441\u0430\u0435\u0442\u0441\u044F \u0434\u0435\u0442\u0430\u043B\u0438 \u0431\u0435\u0437 \u0433\u043B\u0443\u0431\u0438\u043D\u044B.");let R;if(a===2)R=M;else{let A=[0,1].map(C=>Math.max(g[C],Math.min(...f.map(P=>P[C])))),T=[0,1].map(C=>Math.min(x[C],Math.max(...f.map(P=>P[C]))));R=[[A[0],A[1],_],[T[0],A[1],_],[T[0],T[1],_],[A[0],T[1],_]]}let E=[0,1].map(A=>Math.max(...o.points.map(T=>T[A]))-Math.min(...o.points.map(T=>T[A]))),b=[];t.start<-Ci&&b.push("\u041D\u0430\u0447\u0430\u043B\u043E \u0444\u0438\u0433\u0443\u0440\u043D\u043E\u0439 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \u043D\u0430\u0445\u043E\u0434\u0438\u0442\u0441\u044F \u0432\u043D\u0443\u0442\u0440\u0438 \u0434\u0435\u0442\u0430\u043B\u0438; \u0441\u0442\u043E\u0440\u043E\u043D\u0443 \u0432\u0445\u043E\u0434\u0430 \u043D\u0443\u0436\u043D\u043E \u0441\u0432\u0435\u0440\u0438\u0442\u044C."),t.shapedUncertain&&b.push("\u0412\u0445\u043E\u0434 \u0444\u0438\u0433\u0443\u0440\u043D\u043E\u0439 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \u043F\u0435\u0440\u0435\u0441\u0435\u043A\u0430\u0435\u0442 \u0440\u0430\u0437\u043D\u044B\u0435 \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u0438; \u0444\u043E\u0440\u043C\u0443 \u043D\u0443\u0436\u043D\u043E \u0441\u0432\u0435\u0440\u0438\u0442\u044C.");let S={[u]:M.map(i)};return m&&(S[h]=rf(o.points.map(A=>o.world(A,t.end).toArray()),g,x,v).map(i)),{id:`G${s}`,label:`\u041F${s}`,kind:"groove",sourceKind:"profile-hole",name:n.source||"\u0424\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430",side:u,sides:m?[u,h]:[u],points:R.map(i),width:Math.min(...E),length:Math.max(...E),depth:c-l,sourceDepth:n.depth,z:[D0(_-r),D0(p-r)],section:n.contour,sectionOffset:0,openings:S,uncertain:b,...n.fastenerKey?{fastenerKey:n.fastenerKey,fastenerName:n.fastenerName,fastenerSourceId:n.fastenerSourceId}:{}}}var Pn=.025,TE="\u0426\u0435\u043D\u0442\u0440 \u043E\u0442\u0432\u0435\u0440\u0441\u0442\u0438\u044F \u043F\u043E\u043F\u0430\u0434\u0430\u0435\u0442 \u0432 \u043F\u0430\u0437. \u0413\u043B\u0443\u0431\u0438\u043D\u0430 \u0443\u043A\u0430\u0437\u0430\u043D\u0430 \u043E\u0442 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0439 \u043F\u043B\u0430\u0441\u0442\u0438; \u043F\u043E\u0440\u044F\u0434\u043E\u043A \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \u043D\u0443\u0436\u043D\u043E \u0441\u0432\u0435\u0440\u0438\u0442\u044C.",Bc=n=>Math.abs(n)<1e-5?0:n,fo=n=>new I(...n),RE=(n,t)=>[["left","right"],["bottom","top"],["B","A"]][n][t>0?1:0];function of(n,t,e,i){let r=new Gs(t.clone().addScaledVector(e,-i),e).intersectObject(n,!1),s=[];for(let c of r){let u=c.face.normal.dot(e);if(Math.abs(u)<1e-6)continue;let h=c.distance-i;s.length&&Math.abs(s.at(-1).t-h)<.002||s.push({t:h,normal:c.face.normal.toArray(),enter:u<0})}let o=[],a=null;for(let c of s)c.enter?a=c:a&&(o.push({start:a.t,end:c.t,normal:a.normal,exitNormal:c.normal}),a=null);let l=s.length===o.length*2;return{result:o,closed:l}}function af(n,t,e,i=!1){n.computeBoundingBox();let r=n.boundingBox,s=fo(e).normalize(),o=fo(t),a=r.getSize(new I).length()+o.distanceTo(r.getCenter(new I))+1,l=new cn({side:Ve}),c=new wn(n,l);c.updateMatrixWorld(!0);try{let u=of(c,o,s,a);if(!i||u.closed)return u.result;let h=Math.abs(s.z)<.9?new I(0,0,1):new I(0,1,0);h.addScaledVector(s,-h.dot(s)).normalize().multiplyScalar(1e-6);let d=of(c,o.clone().add(h),s,a),g=of(c,o.clone().sub(h),s,a);return!d.closed||!g.closed||d.result.length!==g.result.length||d.result.some((x,v)=>Math.abs(x.start-g.result[v].start)>1e-5||Math.abs(x.end-g.result[v].end)>1e-5)?u.result:d.result.map((x,v)=>({...x,start:(x.start+g.result[v].start)/2,end:(x.end+g.result[v].end)/2}))}finally{l.dispose()}}var H0=(n,t,e)=>af(n,t,e,!0);function Oc(n,t,e=n){let i=t.contour?sf(n,t,af):af(n,t.position,t.direction).filter(s=>Math.min(t.depth,s.end)-Math.max(0,s.start)>Pn);if(n===e||!i.length)return i;let r=t.contour?sf(e,t,H0,i):H0(e,t.position,t.direction);return i.filter(s=>r.some(o=>Math.min(s.end,o.end,t.depth)-Math.max(s.start,o.start,0)>Pn))}function G0(n){let t=n.findIndex(e=>Math.abs(e)>.99999);return t<0?"angled":RE(t,n[t])}function CE(n){let t=n.flatMap(e=>{if(e.type==="line")return[e.a,e.b];let i=e.type==="circle"?e.radius:Math.hypot(e.a[0]-e.c[0],e.a[1]-e.c[1]),r=e.type==="circle"?[]:[e.a,e.b],s=0,o=Math.PI*2;e.type==="arc"&&(s=Math.atan2(e.a[1]-e.c[1],e.a[0]-e.c[0]),o=Math.atan2(e.b[1]-e.c[1],e.b[0]-e.c[0])-s,e.direction&&o<=0&&(o+=Math.PI*2),!e.direction&&o>=0&&(o-=Math.PI*2));for(let a=0;a<4;a++){let l=a*Math.PI/2,c=e.type==="circle"?0:((e.direction?l-s:s-l)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);(e.type==="circle"||c<=Math.abs(o)+1e-9)&&r.push([e.c[0]+Math.cos(l)*i,e.c[1]+Math.sin(l)*i])}return r});return{min:[Math.min(...t.map(e=>e[0])),Math.min(...t.map(e=>e[1]))],max:[Math.max(...t.map(e=>e[0])),Math.max(...t.map(e=>e[1]))]}}function W0(n,t,e,i){let r=CE(n.contour),s=[],o=[],a=[],l=n.extrusionOffset||0;n.readIssue&&s.push(`\u041D\u0435 \u0432\u0441\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u0434\u0435\u0442\u0430\u043B\u0438 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u044B: ${n.readIssue}`);let c=p=>{let R=p.isVector3?p.toArray():p;return[Bc(R[0]-r.min[0]),Bc(R[1]-r.min[1]),Bc(R[2]-l)]},u=[r.max[0]-r.min[0],r.max[1]-r.min[1],n.thickness],h=new Map;for(let p of e){if(p.contour){try{for(let b of i?.get(p)??Oc(t,p)){let S=V0(p,b,t,{relative:c,zOffset:l,index:a.length+1}),A=JSON.stringify([S.points,S.z,S.side,S.section]);h.has(A)||(h.set(A,S),a.push(S))}}catch(b){s.push(`${p.source||"\u0424\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430"}: ${b.message}`)}continue}let R=fo(p.direction).normalize(),E=i?.get(p)??Oc(t,p);if(E.length)for(let b of E){let S=Math.max(0,b.start),A=Math.min(p.depth,b.end),T=fo(p.position).addScaledVector(R,S),C=fo(p.position).addScaledVector(R,b.end),P=G0(b.normal),N=G0(b.exitNormal),D=[...c(T),...R.toArray(),p.radius].map($=>Math.round($*100)).join(":"),U=[];b.start<-Pn&&U.push("\u041D\u0430\u0447\u0430\u043B\u043E \u0441\u0432\u0435\u0440\u043B\u0435\u043D\u0438\u044F \u043D\u0430\u0445\u043E\u0434\u0438\u0442\u0441\u044F \u0432\u043D\u0443\u0442\u0440\u0438 \u0434\u0435\u0442\u0430\u043B\u0438; \u0432\u0445\u043E\u0434 \u0441 \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u0438 \u043D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0451\u043D."),(P==="angled"||!R.toArray().some($=>Math.abs($)>1-1e-5))&&U.push("\u041D\u0430\u043A\u043B\u043E\u043D\u043D\u043E\u0435 \u0441\u0432\u0435\u0440\u043B\u0435\u043D\u0438\u0435: \u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0438 \u043D\u0443\u0436\u043D\u043E \u0441\u0432\u0435\u0440\u0438\u0442\u044C \u0441 \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u043C \u0447\u0435\u0440\u0442\u0435\u0436\u043E\u043C.");let B={kind:"hole",name:p.source||"\u041E\u0442\u0432\u0435\u0440\u0441\u0442\u0438\u0435",side:P,exitSide:N,entry:c(T),exit:c(C),direction:R.toArray().map(Bc),diameter:p.radius*2,depth:A-S,sourceDepth:p.depth,mode:p.mode,through:p.depth>=b.end-Pn,uncertain:U,...p.fastenerKey?{fastenerKey:p.fastenerKey,fastenerName:p.fastenerName,fastenerSourceId:p.fastenerSourceId}:{}},F=h.get(D);if(F){B.depth>F.depth&&Object.assign(F,B);continue}h.set(D,B),o.push(B)}}o.sort((p,R)=>p.side.localeCompare(R.side)||p.entry[1]-R.entry[1]||p.entry[0]-R.entry[0]||p.diameter-R.diameter),o.forEach((p,R)=>{p.id=`H${R+1}`,p.label=`\u041E${R+1}`});for(let p of n.cuts||[])for(let R of T0(p,n)){let{low:E,high:b,width:S,length:A,points:T}=R;if(b-E<Pn)continue;let C=[];E<l+Pn&&C.push("B"),b>l+n.thickness-Pn&&C.push("A");let P=[];C.length||P.push("\u041F\u0430\u0437 \u0432\u043D\u0443\u0442\u0440\u0438 \u0442\u043E\u043B\u0449\u0438\u043D\u044B: \u0441\u0442\u043E\u0440\u043E\u043D\u0430 \u0432\u0445\u043E\u0434\u0430 \u043D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u0430."),p.kind!=="pocket"&&!(p.contour.length===4&&p.contour.every(D=>D.type==="line"&&(Math.abs(D.a[0]-D.b[0])<Pn||Math.abs(D.a[1]-D.b[1])<Pn)))&&P.push("\u041F\u0440\u043E\u0444\u0438\u043B\u044C \u043F\u0430\u0437\u0430 \u0444\u0438\u0433\u0443\u0440\u043D\u044B\u0439; \u0448\u0438\u0440\u0438\u043D\u0430 \u0438 \u0433\u043B\u0443\u0431\u0438\u043D\u0430 \u043E\u0431\u043E\u0437\u043D\u0430\u0447\u0430\u044E\u0442 \u0435\u0433\u043E \u0433\u0430\u0431\u0430\u0440\u0438\u0442\u044B.");let N=a.length+1;a.push({id:`G${N}`,label:`${p.kind==="pocket"?"\u0423":"\u041F"}${N}`,kind:"groove",sourceKind:p.kind==="pocket"?"pocket":"path",name:p.name,side:C[0]||"internal",sides:C,points:T.map(D=>c([...D,E])),width:S,depth:b-E,length:A,z:[E-l,b-l],section:p.contour,sectionOffset:l,uncertain:P}),p.kind==="pocket"&&Object.assign(a.at(-1),Dc(a.at(-1).points,p.contour.map(D=>({...D,a:D.a?c([...D.a,0]).slice(0,2):void 0,b:D.b?c([...D.b,0]).slice(0,2):void 0,c:D.c?c([...D.c,0]).slice(0,2):void 0,points:Ne(D).map(U=>c([...U,0]).slice(0,2))}))))}n.clipPlanes?.length&&s.push("\u0415\u0441\u0442\u044C \u043F\u043E\u0434\u0440\u0435\u0437\u043A\u0438 \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u044F\u043C\u0438. \u041A\u043E\u043D\u0442\u0443\u0440 \u0441\u0442\u043E\u0440\u043E\u043D \u043F\u043E\u043A\u0430\u0437\u0430\u043D \u0441 \u043F\u043E\u0434\u0440\u0435\u0437\u043A\u0430\u043C\u0438; \u0433\u0430\u0431\u0430\u0440\u0438\u0442\u044B \u0438 \u043D\u043E\u043B\u044C \u043F\u0440\u0438\u0432\u044F\u0437\u043E\u043A \u043E\u0442\u043D\u043E\u0441\u044F\u0442\u0441\u044F \u043A \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u043C\u0443 \u043A\u043E\u043D\u0442\u0443\u0440\u0443.");let d=n.contour.map((p,R)=>({...p,id:`C${R+1}`,label:`\u041A${R+1}`,kind:"contour",name:p.type==="circle"?"\u041A\u0440\u0443\u0433\u043B\u044B\u0439 \u0432\u044B\u0440\u0435\u0437 / \u043A\u043E\u043D\u0442\u0443\u0440":p.type==="arc"?"\u0414\u0443\u0433\u0430 \u043A\u043E\u043D\u0442\u0443\u0440\u0430":"\u041E\u0442\u0440\u0435\u0437\u043E\u043A \u043A\u043E\u043D\u0442\u0443\u0440\u0430",a:p.a?c([...p.a,0]).slice(0,2):void 0,b:p.b?c([...p.b,0]).slice(0,2):void 0,c:p.c?c([...p.c,0]).slice(0,2):void 0,points:Ne(p).map(E=>c([...E,0]).slice(0,2))})),g=ye(n.contour),x=p=>p.getPoints().map(R=>c([R.x,R.y,0]).slice(0,2)),v=g.flatMap(p=>[x(p),...p.holes.map(x)]),y=g.flatMap(p=>p.holes).map((p,R)=>({id:`V${R+1}`,label:`\u0412${R+1}`,kind:"cutout",name:"\u0421\u043A\u0432\u043E\u0437\u043D\u043E\u0439 \u0432\u044B\u0440\u0435\u0437 \u043A\u043E\u043D\u0442\u0443\u0440\u0430",points:x(p),...Dc(x(p),d),depth:n.thickness,through:!0,uncertain:[]}));for(let p of g)for(let R of C0(x(p),u)){let E=y.length+1;y.push({id:`V${E}`,label:`\u0412${E}`,kind:"cutout",sourceKind:"edge-contour",name:R.corner?"\u0423\u0433\u043B\u043E\u0432\u043E\u0439 \u0432\u044B\u0440\u0435\u0437 \u043A\u043E\u043D\u0442\u0443\u0440\u0430":"\u0412\u044B\u0440\u0435\u0437 \u0441 \u043A\u0440\u0430\u044F \u043A\u043E\u043D\u0442\u0443\u0440\u0430",...R,...Dc(R.boundaryPoints,d,{closed:!1}),depth:n.thickness,through:!0,uncertain:[]})}let w=(n.clipPlanes||[]).map(p=>({...p,d:p.d+p.x*r.min[0]+p.y*r.min[1]+p.z*l})),M=new Sn(t,25),m=M.attributes.position,f=[];for(let p=0;p<m.count;p++)f.push(c([m.getX(p),m.getY(p),m.getZ(p)]));M.dispose();let _=new Map;for(let p of o){if(!a.length)break;if(!_.has(p.side)){let E=a.filter(b=>b.sides.includes(p.side)).map(b=>PE(b,p.side,u));_.set(p.side,E)}let R=Fc(p.entry,p.side,u);_.get(p.side).some(E=>IE(R,E))&&p.uncertain.push(TE)}return{id:n.id,name:n.name,material:n.material,dimensions:u,textureDirection:n.textureDirection,textureAngle:n.textureAngle,origin:r.min,holes:o,grooves:a,cutouts:y,contour:d,loops:v,clipPlanes:w,sideOutline:f,butts:n.butts||[],warnings:s}}function IE(n,t){let e=!1;for(let i=0,r=t.length-1;i<t.length;r=i++){let s=t[i],o=t[r];s[1]>n[1]!=o[1]>n[1]&&n[0]<(o[0]-s[0])*(n[1]-s[1])/(o[1]-s[1])+s[0]&&(e=!e)}return e}function Fc(n,t,e){let[i,r,s]=n,[o,a,l]=e;return{A:[i,r],B:[o-i,r],left:[a-r,s],right:[r,s],bottom:[o-i,l-s],top:[i,l-s]}[t]||[i,r]}function PE(n,t,e){if(n.sourceKind==="profile-hole"&&n.openings?.[t])return n.openings[t].map(c=>Fc(c,t,e));if(t==="A"||t==="B")return n.sides.includes(t)?n.points.map(c=>Fc(c,t,e)):[];let i=t==="left"||t==="right"?0:1,r=1-i,s=t==="right"?e[0]:t==="top"?e[1]:0,o=[];for(let c=0;c<n.points.length;c++){let u=n.points[c],h=n.points[(c+1)%n.points.length];if(Math.abs(u[i]-s)<1e-5&&o.push(u[r]),u[i]<s!=h[i]<s){let d=(s-u[i])/(h[i]-u[i]);o.push(u[r]+d*(h[r]-u[r]))}}if(o.length<2)return[];let a=Math.max(0,Math.min(...o)),l=Math.min(e[r],Math.max(...o));return l-a<1e-5?[]:[[a,n.z[0]],[l,n.z[0]],[l,n.z[1]],[a,n.z[1]]].map(([c,u])=>{let h=[0,0,u];return h[i]=s,h[r]=c,Fc(h,t,e)})}Nn();function $0(n,t=!1){let e=n[0].index!==null,i=new Set(Object.keys(n[0].attributes)),r=new Set(Object.keys(n[0].morphAttributes)),s={},o={},a=n[0].morphTargetsRelative,l=new gt,c=0;for(let u=0;u<n.length;++u){let h=n[u],d=0;if(e!==(h.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let g in h.attributes){if(!i.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+'. All geometries must have compatible attributes; make sure "'+g+'" attribute exists among all geometries, or in none of them.'),null;s[g]===void 0&&(s[g]=[]),s[g].push(h.attributes[g]),d++}if(d!==i.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". Make sure all geometries have the same number of attributes."),null;if(a!==h.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let g in h.morphAttributes){if(!r.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+".  .morphAttributes must be consistent throughout all geometries."),null;o[g]===void 0&&(o[g]=[]),o[g].push(h.morphAttributes[g])}if(t){let g;if(e)g=h.index.count;else if(h.attributes.position!==void 0)g=h.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,g,u),c+=g}}if(e){let u=0,h=[];for(let d=0;d<n.length;++d){let g=n[d].index;for(let x=0;x<g.count;++x)h.push(g.getX(x)+u);u+=n[d].attributes.position.count}l.setIndex(h)}for(let u in s){let h=X0(s[u]);if(!h)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+u+" attribute."),null;l.setAttribute(u,h)}for(let u in o){let h=o[u][0].length;if(h!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[u]=[];for(let d=0;d<h;++d){let g=[];for(let v=0;v<o[u].length;++v)g.push(o[u][v][d]);let x=X0(g);if(!x)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+u+" morphAttribute."),null;l.morphAttributes[u].push(x)}}}return l}function X0(n){let t,e,i,r=-1,s=0;for(let c=0;c<n.length;++c){let u=n[c];if(t===void 0&&(t=u.array.constructor),t!==u.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=u.itemSize),e!==u.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(i===void 0&&(i=u.normalized),i!==u.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(r===-1&&(r=u.gpuType),r!==u.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;s+=u.count*e}let o=new t(s),a=new wt(o,e,i),l=0;for(let c=0;c<n.length;++c){let u=n[c];if(u.isInterleavedBufferAttribute){let h=l/e;for(let d=0,g=u.count;d<g;d++)for(let x=0;x<e;x++){let v=u.getComponent(d,x);a.setComponent(d+h,x,v)}}else o.set(u.array,l);l+=u.count*e}return r!==void 0&&(a.gpuType=r),a}function cf(n){let t=ye(n),e=[],i=0;try{for(let r of t)for(let[s,o]of[r,...r.holes].entries()){let a=o.getPoints().map(c=>c.clone());if(a.at(-1).distanceTo(a[0])<.001&&a.pop(),i+=a.length,i>1e4)throw new Error("\u041A\u043E\u043D\u0442\u0443\u0440 \u0442\u0435\u043B\u0430 \u0432\u0440\u0430\u0449\u0435\u043D\u0438\u044F \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u044B\u0439.");if(a.some(c=>c.x<-.001)&&a.some(c=>c.x>.001))throw new Error("\u041A\u043E\u043D\u0442\u0443\u0440 \u0442\u0435\u043B\u0430 \u0432\u0440\u0430\u0449\u0435\u043D\u0438\u044F \u043F\u0435\u0440\u0435\u0441\u0435\u043A\u0430\u0435\u0442 \u043E\u0441\u044C.");a.forEach(c=>{c.x=Math.abs(c.x)<.001?0:Math.abs(c.x)}),se.isClockWise(a)!==s>0&&a.reverse(),a.push(a[0].clone());let l=new zs(a,64);l.rotateX(Math.PI/2),l.normalizeNormals(),e.push(l)}if(!e.length)throw new Error("\u041F\u0443\u0441\u0442\u043E\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0442\u0435\u043B\u0430 \u0432\u0440\u0430\u0449\u0435\u043D\u0438\u044F.");return $0(e)}finally{e.forEach(r=>r.dispose())}}var q0=n=>/(?:^|[^a-zа-яё])(?:зеркал[а-яё]*|mirror(?:ed)?)(?=$|[^a-zа-яё])/iu.test(n||"");function Y0(n=""){return{color:/бронз|bronze/i.test(n)?"#c7b39c":/графит|сер[ыо]|grey|gray|ч[её]рн/i.test(n)?"#919ba2":"#edf2f3",metalness:1,roughness:.025,transparent:!1,opacity:1,depthWrite:!0}}function Z0(n,t){let e=n;try{for(let s of t){let o=new me(new I(s.x,s.y,s.z),s.d).normalize(),a=NE(e,o);e!==n&&e.dispose(),e=a}if(e===n)return n.clone();let i=e.attributes.position,r=n.attributes.position.array.constructor;return i.array.constructor!==r&&e.setAttribute("position",new wt(new r(i.array),i.itemSize,i.normalized)),e.computeBoundingBox(),e}catch(i){throw e!==n&&e.dispose(),i}}function NE(n,t){let i=n.attributes.position,r=n.index,s=Object.entries(n.attributes),o=Object.fromEntries(s.map(([b])=>[b,[]])),a=[],l=b=>Object.fromEntries(s.map(([S,A])=>[S,Array.from({length:A.itemSize},(T,C)=>A.array[b*A.itemSize+C])])),c=b=>t.normal.dot(new I(...b.position))+t.constant,u=(b,S,A)=>Object.fromEntries(s.map(([T])=>[T,b[T].map((C,P)=>C+(S[T][P]-C)*A)])),h=(b,S,A)=>{let T=new I(...S.position).sub(new I(...b.position)),C=new I(...A.position).sub(new I(...b.position));if(!(T.cross(C).lengthSq()<1e-20))for(let P of[b,S,A])for(let[N]of s)o[N].push(...P[N])},d=Math.min(r?.count??i.count,n.drawRange.start+n.drawRange.count);for(let b=n.drawRange.start;b+2<d;b+=3){let S=[0,1,2].map(P=>l(r?r.getX(b+P):b+P)),A=S.map(c);if(A.every(P=>P>=-2e-5)){h(...S);continue}if(A.every(P=>P<-2e-5))continue;let T=[];for(let P=0;P<3;P++){let N=S[P],D=S[(P+1)%3],U=A[P],B=A[(P+1)%3];U>=-2e-5&&T.push(N),(U>2e-5&&B<-2e-5||U<-2e-5&&B>2e-5)&&T.push(u(N,D,U/(U-B)))}for(let P=1;P+1<T.length;P++)h(T[0],T[P],T[P+1]);let C=T.filter(P=>Math.abs(c(P))<=2e-5).map(P=>new I(...P.position));if(C.length>=2){let P=[C[0],C[1]];for(let N of C)for(let D of C)N.distanceToSquared(D)>P[0].distanceToSquared(P[1])&&(P=[N,D]);P[0].distanceToSquared(P[1])>2e-5*2e-5&&a.push(P)}}if(!o.position.length)throw Error("\u041F\u043E\u0434\u0440\u0435\u0437\u043A\u0430 \u0443\u0434\u0430\u043B\u0438\u043B\u0430 \u0432\u0441\u044E \u0434\u0435\u0442\u0430\u043B\u044C.");let g=t.normal.clone().negate(),x=new Jt().setFromUnitVectors(new I(0,0,1),g),v=x.clone().invert(),y=new Map,w=new Map,M=1e-4,m=b=>{let S=b.toArray().map(C=>Math.floor(C/M));for(let C=-1;C<=1;C++)for(let P=-1;P<=1;P++)for(let N=-1;N<=1;N++)for(let D of w.get([S[0]+C,S[1]+P,S[2]+N].join(","))||[])if(y.get(D).v.distanceToSquared(b)<M*M)return D;let A=String(y.size),T=S.join(",");return y.set(A,{v:b,links:new Set}),w.has(T)||w.set(T,[]),w.get(T).push(A),A};for(let[b,S]of a){let A=m(b),T=m(S);if(A!==T){for(let[C,P]of[[A,b],[T,S]])y.has(C)||y.set(C,{v:P,links:new Set});y.get(A).links.add(T),y.get(T).links.add(A)}}let f=[],_=new Set;for(let[b,S]of y)for(let A of S.links){if(_.has([b,A].sort().join("|")))continue;let T=[S.v],C=b,P=A,N=!1;for(let D=0;D<=y.size;D++){if(_.add([C,P].sort().join("|")),P===b){N=!0;break}T.push(y.get(P).v);let U=[...y.get(P).links].find(B=>B!==C&&!_.has([P,B].sort().join("|")));if(U===void 0)break;C=P,P=U}if(N&&T.length>=3){let D=T.map(U=>{let B=U.clone().applyQuaternion(v);return new et(B.x,B.y)});f.push({loop:T,flat:D,area:Math.abs(se.area(D))})}else throw Error("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u043C\u043A\u043D\u0443\u0442\u044C \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u044C \u043F\u043E\u0434\u0440\u0435\u0437\u043A\u0438.")}let p=(b,S)=>{let A=!1;for(let T=0,C=S.length-1;T<S.length;C=T++){let P=S[T],N=S[C];P.y>b.y!=N.y>b.y&&b.x<(N.x-P.x)*(b.y-P.y)/(N.y-P.y)+P.x&&(A=!A)}return A};f.sort((b,S)=>S.area-b.area);for(let b=0;b<f.length;b++){let S=f[b],A=f.slice(0,b).filter(T=>p(S.flat[0],T.flat));S.depth=A.length,S.parent=A.at(-1)}let R=b=>Object.fromEntries(s.map(([S,A])=>[S,S==="position"?b.toArray():S==="normal"?g.toArray():S==="uv"?b.clone().applyQuaternion(v).toArray().slice(0,2):Array(A.itemSize).fill(0)]));for(let b of f.filter(S=>S.depth%2===0)){let S=f.filter(T=>T.parent===b&&T.depth%2===1),A=[b,...S].flatMap(T=>T.loop);for(let T of se.triangulateShape(b.flat,S.map(C=>C.flat))){let[C,P,N]=T.map(U=>A[U]),D=P.clone().sub(C).cross(N.clone().sub(C)).dot(g);h(...(D>=0?[C,P,N]:[C,N,P]).map(R))}}let E=new gt;for(let[b,S]of s)E.setAttribute(b,new wt(new(b==="position"?Float64Array:S.array.constructor)(o[b]),S.itemSize,S.normalized));return E.normalizeNormals(),E.computeBoundingBox(),E}function J0(n,t,e,i,r=!0){let s=n.attributes.position,o=n.index,a=[...t.origin,t.zOffset||0],l=1-e,c=a[e]+i,u=r?1:-1,h=Math.max(1e-4,Math.abs(c)*13e-8),d=[],g=new Set,x=v=>{let y=o?o.getX(v):v;return[s.getX(y),s.getY(y),s.getZ(y)]};for(let v=0;v+2<(o?.count??s.count);v+=3){let y=[x(v),x(v+1),x(v+2)],w=y.map(f=>Math.abs(f[e]-c)<h?0:u*(f[e]-c)),M=[];for(let f=0;f<3;f++){let _=(f+1)%3,p=y[f],R=y[_];if(w[f]>0==w[_]>0)continue;let E=w[f]/(w[f]-w[_]);M.push([l,2].map(b=>p[b]+E*(R[b]-p[b])-a[b]))}if(M.length!==2||Math.hypot(M[1][0]-M[0][0],M[1][1]-M[0][1])<h)continue;let m=M.map(f=>f.map(_=>Math.round(_/h)).join(",")).sort().join("/");g.has(m)||(g.add(m),d.push(M))}return d}function LE(n,t,e,i){let r=1-t,s=[];for(let a=0;a<n.length;a++){let l=n[a],c=n[(a+1)%n.length];l[t]>e!=c[t]>e&&s.push(l[r]+(e-l[t])/(c[t]-l[t])*(c[r]-l[r]))}s.sort((a,l)=>a-l);let o=[];for(let a=1;a<s.length;a+=2){let l=Math.max(0,s[a-1]),c=Math.min(i,s[a]);c-l>.025&&o.push([l,c])}return o}function j0(n,t){let e=n?.grooves?.filter(h=>h.sourceKind==="pocket"&&h.depth>.025&&h.depth<n.dimensions[2]-.025&&h.points.length>=3);if(!e?.length)return null;let[i,r,s]=n.dimensions,o=i>=r?0:1,a=n.dimensions[o],l=n.dimensions[1-o],c;for(let h of e){let d=h.points.map(M=>M[o]),g=Math.max(0,Math.min(...d)),x=Math.min(a,Math.max(...d));if(x-g<.025)continue;let v=(g+x)/2,y=LE(h.points,o,v,l),w=(x-g)*y.reduce((M,[m,f])=>M+f-m,0);!y.length||c&&c.score>=w||(c={axis:o,position:v,breadth:l,thickness:s,openings:y,z:h.z,label:h.label,score:w})}if(!c||(delete c.score,c.segments=J0(t,n,o,c.position),!c.segments.length))return null;let u=o===0?["left","right"]:["bottom","top"];return c.ends=Object.fromEntries(u.map((h,d)=>[h,J0(t,n,o,d?a:0,!d)])),c}function K0(n){if(n.booleanOperation!=="subtract"||n.readIssue)return null;let t=!0,e=JSON.stringify(n.children,function(i,r){if(!(i==="id"&&Array.isArray(this.children)))return(i==="cuts"||i==="clipPlanes")&&r?.length&&(t=!1),typeof r=="number"&&Object.is(r,-0)?"-0":r});return t?e:null}function Q0(n,t){function e(i,r=!0){let s=[];try{if(i.booleanOperation){if(i.readIssue)throw new Error(i.readIssue);if(i.booleanOperation!=="subtract"||!i.children.length)throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0432\u044B\u0447\u0438\u0442\u0430\u043D\u0438\u0435 \u0442\u0435\u043B.");s=e(i.children[0]);for(let o of i.children.slice(1)){let a=e(o);try{for(let l of s)l.geometry=lo(l.geometry,a.map(c=>c.geometry))}finally{a.forEach(l=>l.geometry.dispose())}}}else if([1002,1005,4001,4004,7004].includes(i.type))for(let o of i.children)s.push(...e(o));else s=t(i);if(!s.length)throw new Error("\u041F\u0443\u0441\u0442\u043E\u0439 \u043E\u043F\u0435\u0440\u0430\u043D\u0434 \xAB"+i.name+"\xBB.");if(r){let o=new ft().compose(new I(...i.position),new Jt(...i.rotation).normalize(),new I(1,1,1));s.forEach(a=>a.geometry.applyMatrix4(o))}return s}catch(o){throw s.forEach(a=>a.geometry.dispose()),o}}return e(n,!1)}function Gr(n){let t=n.extrusionOffset||0,e=t+n.thickness,i=[];for(let r of n.plastics||[]){if(![0,1].includes(r.side)||!Number.isFinite(r.thickness)||r.thickness<0||r.thickness>=1e5)throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u043E\u0431\u043B\u0438\u0446\u043E\u0432\u043A\u0430 \u043F\u043B\u0430\u0441\u0442\u0438.");let s=r.side===1,o=s?t:e;s?t-=r.thickness:e+=r.thickness,i.push({...r,low:s?t:o,high:s?o:e})}if(e-t>=1e5)throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u043E\u0431\u0449\u0430\u044F \u0442\u043E\u043B\u0449\u0438\u043D\u0430 \u043F\u0430\u043D\u0435\u043B\u0438.");return{low:t,high:e,thickness:e-t,coatings:i}}function tx(n,t,e=new Set){let i=t.extrusionOffset||0,r=[{source:t,low:i,high:i+t.thickness,coating:!1},...Gr(t).coatings.map(d=>({source:d,low:d.low,high:d.high,coating:!0}))],s=["position","normal","uv"],o=r.map(()=>Object.fromEntries(s.map(d=>[d,[]]))),a=s.map(d=>n.attributes[d].itemSize),l=n.index,c=n.attributes.position;function u(d,g,x){let v=[];for(let y=0;y<d.length;y++){let w=d[y],M=d[(y+1)%d.length],m=(w[2]-g)*x,f=(M[2]-g)*x,_=m>=0,p=f>=0;if(_&&v.push(w),_!==p){let R=m/(m-f);v.push(w.map((E,b)=>E+(M[b]-E)*R))}}return v}function h(d,g){for(let x=1;x<d.length-1;x++){let v=[d[0],d[x],d[x+1]],y=new I(...v[0]),w=new I(...v[1]),M=new I(...v[2]);if(!(w.sub(y).cross(M.sub(y)).lengthSq()<1e-16))for(let m of v){let f=0;s.forEach((_,p)=>{g[_].push(...m.slice(f,f+a[p])),f+=a[p]})}}}for(let d=0;d<(l?.count??c.count);d+=3){if(e.has(d/3))continue;let g=[0,1,2].map(y=>{let w=l?l.getX(d+y):d+y;return s.flatMap(M=>{let m=n.attributes[M];return Array.from({length:m.itemSize},(f,_)=>m.array[w*m.itemSize+_])})}),x=Math.min(...g.map(y=>y[2])),v=Math.max(...g.map(y=>y[2]));if(x===v){let y=x,w=Math.max(1e-6,Math.abs(y)*1e-7),M=g.every(f=>f[5]>.999)?1:g.every(f=>f[5]<-.999)?-1:(g[1][0]-g[0][0])*(g[2][1]-g[0][1])-(g[1][1]-g[0][1])*(g[2][0]-g[0][0]);if(Math.abs(M)<1e-8)continue;let m=r.findLastIndex(f=>f.coating&&f.low===f.high&&Math.abs(y-f.low)<=w&&(f.source.side===0?M>0:M<0));if(m<0&&(m=r.findIndex(f=>f.high>f.low&&(M>0?y>f.low+w&&y<=f.high+w:y>=f.low-w&&y<f.high-w))),m<0)throw new Error("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438\u0442\u044C \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u0438 \u043E\u0431\u043B\u0438\u0446\u043E\u0432\u0430\u043D\u043D\u043E\u0439 \u043F\u0430\u043D\u0435\u043B\u0438.");h(g,o[m])}else r.forEach((y,w)=>{y.high<=y.low||v<=y.low||x>=y.high||h(u(u(g,y.low,1),y.high,-1),o[w])})}return r.map((d,g)=>{let x=new gt;return s.forEach((v,y)=>x.setAttribute(v,new pt(o[g][v],a[y]))),{...d,geometry:x}})}Nn();function DE(n){return Number.isFinite(n.textureAngle)?n.textureAngle:n.textureDirection===1?Math.PI/2:0}function po(n,t){let e=n.attributes.position,i=n.attributes.normal,r=n.attributes.uv,s=DE(t),o=Math.cos(s),a=Math.sin(s);if(t.contour?.length){let{min:l,max:c}=de(t.contour),u=[[l[0],l[1]],[c[0],l[1]],[l[0],c[1]],[c[0],c[1]]].map(([h,d])=>[h*o-d*a,h*a+d*o]);n.userData.textureBounds=[Math.min(...u.map(h=>h[0])),Math.min(...u.map(h=>h[1])),Math.max(...u.map(h=>h[0])),Math.max(...u.map(h=>h[1]))]}for(let l=0;l<e.count;l++){let c=e.getX(l),u=e.getY(l),h=e.getZ(l),d=Math.abs(i.getZ(l))>.5,g=d?c:Math.abs(i.getX(l))>.5?u:c,x=d?u:h;r.setXY(l,g*o-x*a,g*a+x*o)}}Nn();var ex=2*Math.PI,mo=.04,UE=4096,nx=15e5,go=(n,t)=>Math.hypot(n[0]-t[0],n[1]-t[1]),lf=n=>Array.isArray(n)&&n.length===2&&n.every(t=>Number.isFinite(t)&&Math.abs(t)<1e5);function ix(n,t){let e=0,i=n.length;for(;e<i;){let r=e+i>>>1;n[r]<=t?e=r+1:i=r}return e}function uf(n){if(!n.bent)return null;let{contour:t,direction:e=0,interlayerThickness:i=0}=n.bent;if(!Array.isArray(t)||!t.length||![0,1].includes(e)||!Number.isFinite(i)||i!==0)throw Error("\u041D\u0435\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043C\u044B\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u0433\u043D\u0443\u0442\u043E\u0439 \u043F\u0430\u043D\u0435\u043B\u0438.");let{min:r,max:s}=de(n.contour),o=s[0]-r[0],a=Gr(n),l=Math.max(Math.abs(a.low),Math.abs(a.high)),c=[],u=[r[0]],h=0,d;for(let y of t){if(!["line","arc"].includes(y.type)||!lf(y.a)||!lf(y.b)||d&&go(d,y.a)>mo)throw Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0443\u0440 \u0438\u0437\u0433\u0438\u0431\u0430 \u043F\u0430\u043D\u0435\u043B\u0438.");let w;if(y.type==="line"){let f=go(y.a,y.b);if(f<1e-7)continue;let _=y.b.map((p,R)=>(p-y.a[R])/f);w={length:f,at:p=>({p:y.a.map((R,E)=>R+_[E]*p),t:_,k:0})}}else{if(!lf(y.c)||![0,1].includes(y.direction))throw Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0434\u0443\u0433\u0430 \u0438\u0437\u0433\u0438\u0431\u0430 \u043F\u0430\u043D\u0435\u043B\u0438.");let f=go(y.a,y.c);if(f<mo||Math.abs(f-go(y.b,y.c))>mo)throw Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0440\u0430\u0434\u0438\u0443\u0441 \u0438\u0437\u0433\u0438\u0431\u0430 \u043F\u0430\u043D\u0435\u043B\u0438.");let _=Math.atan2(y.a[1]-y.c[1],y.a[0]-y.c[0]),R=Math.atan2(y.b[1]-y.c[1],y.b[0]-y.c[0])-_;y.direction&&R<=0&&(R+=ex),!y.direction&&R>=0&&(R-=ex);let E=Math.sign(R);w={length:Math.abs(R)*f,radius:f,angle:R,at:S=>{let A=_+E*S/f;return{p:[y.c[0]+f*Math.cos(A),y.c[1]+f*Math.sin(A)],t:[-E*Math.sin(A),E*Math.cos(A)],k:E/f}}}}if(c.length){let f=c.at(-1),_=f.at(f.length).t,p=w.at(0).t;if(_[0]*p[0]+_[1]*p[1]<.99999)throw Error("\u0423\u0447\u0430\u0441\u0442\u043A\u0438 \u043A\u043E\u043D\u0442\u0443\u0440\u0430 \u0438\u0437\u0433\u0438\u0431\u0430 \u043D\u0435 \u0441\u043E\u043F\u0440\u044F\u0436\u0435\u043D\u044B \u043F\u043B\u0430\u0432\u043D\u043E.")}w.start=h,c.push(w);let M=w.radius?Math.min(Math.PI/60,2*Math.acos(Math.max(-1,1-.025/(w.radius+l)))):1/0,m=w.radius?Math.ceil(Math.abs(w.angle)/M):1;if(u.length+m>UE)throw Error("\u041A\u043E\u043D\u0442\u0443\u0440 \u0438\u0437\u0433\u0438\u0431\u0430 \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0441\u043B\u043E\u0436\u043D\u044B\u0439.");for(let f=1;f<=m;f++)u.push(r[0]+h+w.length*f/m);h+=w.length,d=y.b}if(!c.length||Math.abs(h-o)>Math.max(mo,o*1e-5))throw Error("\u0414\u043B\u0438\u043D\u0430 \u043A\u043E\u043D\u0442\u0443\u0440\u0430 \u0438\u0437\u0433\u0438\u0431\u0430 \u043D\u0435 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u0435\u0442 \u0441 \u0440\u0430\u0437\u0432\u0451\u0440\u0442\u043A\u043E\u0439 \u043F\u0430\u043D\u0435\u043B\u0438.");if(u[u.length-1]=s[0],go(t[0].a,d)<mo)throw Error("\u041A\u043E\u043D\u0442\u0443\u0440 \u0438\u0437\u0433\u0438\u0431\u0430 \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u043D\u0435\u0437\u0430\u043C\u043A\u043D\u0443\u0442\u044B\u043C.");let g=e===1?-1:1,x=c.map(y=>y.start),v=y=>{let w=Math.min(h,Math.max(0,y-r[0])),M=c[Math.max(0,ix(x,w)-1)];return M.at(w-M.start)};return{stops:u,sign:g,point:([y,w,M])=>{let{p:m,t:f}=v(y);return[m[0]-g*f[1]*M,w,m[1]+g*f[0]*M]},normal:([y,w,M],[m,f,_])=>{let{t:p,k:R}=v(y),E=1-g*R*M;if(E<=1e-6)throw Error("\u0422\u043E\u043B\u0449\u0438\u043D\u0430 \u043F\u0430\u043D\u0435\u043B\u0438 \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0435\u0442 \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0439 \u0440\u0430\u0434\u0438\u0443\u0441 \u0438\u0437\u0433\u0438\u0431\u0430.");return new I(p[0]*m/E-g*p[1]*_,f,p[1]*m/E+g*p[0]*_).normalize().toArray()}}}function xo(n,t,e=uf(t)){if(!e)return n;let i=Object.entries(n.attributes),r=[],s=0;for(let[,m]of i)r.push(s),s+=m.itemSize;let o=r[i.findIndex(([m])=>m==="position")],a=r[i.findIndex(([m])=>m==="normal")],l=i.map(()=>[]),c=n.index,u=n.attributes.position;if((c?.count??u.count)>nx)throw Error("\u041F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u043F\u0440\u0435\u0434\u0435\u043B \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438 \u0433\u043D\u0443\u0442\u043E\u0439 \u043F\u0430\u043D\u0435\u043B\u0438.");let h=e.stops,d=0;function g(m,f,_){let p=[];for(let R=0;R<m.length;R++){let E=m[R],b=m[(R+1)%m.length],S=(E[o]-f)*_,A=(b[o]-f)*_,T=S>=0;if(T&&p.push(E),T!==A>=0){let C=S/(S-A),P=E.map((N,D)=>N+(b[D]-N)*C);P[o]=f,p.push(P)}}return p}let x=new I,v=new I,y=new I;function w(m){for(let f=1;f<m.length-1;f++){let _=e.sign<0?[m[0],m[f+1],m[f]]:[m[0],m[f],m[f+1]];if(x.fromArray(_[0],o),v.fromArray(_[1],o),y.fromArray(_[2],o),v.sub(x).cross(y.sub(x)).lengthSq()<1e-18)continue;let p=_.map(R=>{let E=R.slice(),b=E.slice(o,o+3),S=e.point(b);if(a!==void 0){let A=e.normal(b,E.slice(a,a+3));E.splice(a,3,...A)}return E.splice(o,3,...S),E.map(Math.fround)});if(x.fromArray(p[0],o),v.fromArray(p[1],o),y.fromArray(p[2],o),!(v.sub(x).cross(y.sub(x)).lengthSq()<1e-18)){for(let R of p)i.forEach(([,E],b)=>l[b].push(...R.slice(r[b],r[b]+E.itemSize)));if(l[0].length/i[0][1].itemSize>nx)throw Error("\u041F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u043F\u0440\u0435\u0434\u0435\u043B \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438 \u0433\u043D\u0443\u0442\u043E\u0439 \u043F\u0430\u043D\u0435\u043B\u0438.")}}}for(let m=0;m<(c?.count??u.count);m+=3){let f=[0,1,2].map(R=>{let E=c?c.getX(m+R):m+R;return i.flatMap(([,b])=>Array.from({length:b.itemSize},(S,A)=>b.array[E*b.itemSize+A]))});if(x.fromArray(f[0],o),v.fromArray(f[1],o),y.fromArray(f[2],o),v.sub(x).cross(y.sub(x)).lengthSq()<1e-18)continue;let _=Math.min(...f.map(R=>R[o])),p=Math.max(...f.map(R=>R[o]));if(p-_<1e-7){w(f);continue}for(let R=Math.max(1,ix(h,_));R<h.length&&h[R-1]<p;R++){if(++d>15e5)throw Error("\u041F\u0440\u0435\u0432\u044B\u0448\u0435\u043D \u043F\u0440\u0435\u0434\u0435\u043B \u0440\u0430\u0441\u0447\u0451\u0442\u0430 \u0433\u043D\u0443\u0442\u043E\u0439 \u043F\u0430\u043D\u0435\u043B\u0438.");if(h[R]<=_||h[R-1]>=p)continue;let E=f;h[R-1]>_&&(E=g(E,h[R-1],1)),h[R]<p&&(E=g(E,h[R],-1)),w(E)}}let M=new gt;return i.forEach(([m,f],_)=>M.setAttribute(m,new pt(l[_],f.itemSize))),M.userData=structuredClone(n.userData),M.computeBoundingBox(),M.computeBoundingSphere(),M}var _o=()=>({positions:[],count:0,skipped:!0});function hf(n){let t={left:1/0,right:-1/0,bottom:1/0,top:-1/0};for(let r of n)t.left=Math.min(t.left,r.left),t.right=Math.max(t.right,r.right),t.bottom=Math.min(t.bottom,r.bottom),t.top=Math.max(t.top,r.top);if(n.length<=8)return{...t,segments:n};let e=t.right-t.left>=t.top-t.bottom;n.sort(e?(r,s)=>r.left+r.right-(s.left+s.right):(r,s)=>r.bottom+r.top-(s.bottom+s.top));let i=Math.floor(n.length/2);return{...t,first:hf(n.slice(0,i)),second:hf(n.slice(i))}}function rx(n,t){return n.right>=t.left&&t.right>=n.left&&n.top>=t.bottom&&t.top>=n.bottom}function ff(n,t,e){if(rx(n,t))if(n.segments)for(let i of n.segments)rx(i,t)&&e(i);else ff(n.first,t,e),ff(n.second,t,e)}function sx(n,t,e){let i=[],r=n[n.length-1];for(let s of n){let o=(r[3]-t)*e,a=(s[3]-t)*e;if(o>=0!=a>=0){let l=o/(o-a);i.push([r[0]+l*(s[0]-r[0]),r[1]+l*(s[1]-r[1]),r[2]+l*(s[2]-r[2]),t])}a>=0&&i.push(s),r=s}return i}function BE(n,t,e,i,r){if(Math.abs(e.x*n.ux+e.y*n.uy)>.002)return!1;let s=[];for(let l of t){let c=l.x-n.x,u=l.y-n.y;if(Math.abs(c*n.uy-u*n.ux)>i)return!1;s.push([l.x,l.y,l.z,c*n.ux+u*n.uy])}let o=s;if(o.some(l=>l[3]<-i)&&(o=sx(o,0,1)),o.length<3)return!1;o.some(l=>l[3]>n.length+i)&&(o=sx(o,n.length,-1));let a=!1;for(let l=1;l+1<o.length;l++){let c=o[0],u=o[l],h=o[l+1];Math.abs((u[3]-c[3])*(h[2]-c[2])-(u[2]-c[2])*(h[3]-c[3]))<1e-9||(r.push(c[0],c[1],c[2],u[0],u[1],u[2],h[0],h[1],h[2]),a=!0)}return a}function FE(n,t,e){if(!n.contour?.length||!Array.isArray(n.butts)||!Array.isArray(n.origin)||!Number.isFinite(n.origin[0])||!Number.isFinite(n.origin[1]))return _o();let i=n.zOffset??0,r=n.dimensions?.[2];if(!Number.isFinite(i)||!Number.isFinite(r)||r<=0)return _o();let s=new Set;for(let y of n.butts)if(String(y?.material||"").trim()){if(!Number.isInteger(y?.element)||y.element<0||y.element>=n.contour.length)return _o();s.add(y.element)}let o=[],a=[],l=new Set;for(let y=0;y<n.contour.length;y++){if(s.has(y))continue;let w=n.contour[y]?.points;if(!Array.isArray(w)||w.length<2||w.some(M=>!Array.isArray(M)||!Number.isFinite(M[0])||!Number.isFinite(M[1])))return _o();for(let M=1;M<w.length;M++){let m=w[M-1],f=w[M],_=f[0]-m[0],p=f[1]-m[1],R=Math.hypot(_,p);if(R<1e-8)continue;let E=m[0]+n.origin[0],b=m[1]+n.origin[1];a.push({element:y,x:E,y:b,ux:_/R,uy:p/R,length:R,left:Math.min(E,E+_),right:Math.max(E,E+_),bottom:Math.min(b,b+p),top:Math.max(b,b+p)})}}if(!a.length)return{positions:o,count:0,skipped:!1};let c=t?.attributes.position;if(!c?.count)return _o();let u=hf(a),h=Math.max(15e-5,2e-7*Math.max(Math.abs(u.left),Math.abs(u.right),Math.abs(u.top),Math.abs(u.bottom),Math.abs(i),Math.abs(i+r))),d=[new I,new I,new I],g=new I,x=new I,v=t.index?.count??c.count;for(let y=0;y+2<v;y+=3){for(let R=0;R<3;R++)d[R].fromBufferAttribute(c,t.index?t.index.getX(y+R):y+R),e&&d[R].applyMatrix4(e);let[w,M,m]=d,f=Math.min(w.z,M.z,m.z),_=Math.max(w.z,M.z,m.z);if(_-f<1e-7||f<i-h||_>i+r+h||(g.subVectors(M,w).cross(x.subVectors(m,w)).normalize(),Math.abs(g.z)>.002||g.lengthSq()===0))continue;let p={left:Math.min(w.x,M.x,m.x)-h,right:Math.max(w.x,M.x,m.x)+h,bottom:Math.min(w.y,M.y,m.y)-h,top:Math.max(w.y,M.y,m.y)+h};ff(u,p,R=>{BE(R,d,g,h,o)&&l.add(R.element)})}return{positions:o,count:l.size,skipped:!1}}function ox(n,t,e,i,r){let s=FE(n,t);if(s.skipped)return;let o={count:s.count,runs:[],fragments:[]};if(!s.positions.length)return o;let a=new gt;a.setAttribute("position",new pt(s.positions,3));let l=xo(a,i,r);a.dispose();let c=l.attributes.position.array,u=e.attributes.position.array,h=new Map;for(let g=0;g<c.length;g+=9){let x=c.subarray(g,g+9).join(",");h.set(x,g)}let d=-1;for(let g=0;g<u.length&&h.size;g+=9){if(!h.delete(u.subarray(g,g+9).join(",")))continue;let x=g/9,v=o.runs;x===d?v[v.length-1]++:v.push(x,1),d=x+1}for(let g of h.values())o.fragments.push(...c.subarray(g,g+9));return l.dispose(),o}function OE(n,t,e,i=0,r){let s=n.attributes.position,o=n.index,a=[],l=[],c=o?o.count:s.count,u=0;for(let d=0;d<t.length-1;d++){let[g,x]=[t[d],t[d+1]],v=x[0]-g[0],y=x[1]-g[1],w=Math.hypot(v,y);if(!(w<.001)){for(let M=0;M<c;M+=3){if(r?.has(M/3))continue;let m=[0,1,2].map(_=>{let p=o?o.getX(M+_):M+_;return[s.getX(p),s.getY(p),s.getZ(p)]}),f=m.map(_=>((_[0]-g[0])*v+(_[1]-g[1])*y)/w);m.every((_,p)=>Math.abs((_[0]-g[0])*y-(_[1]-g[1])*v)/w<.025&&f[p]>=-.025&&f[p]<=w+.025&&_[2]>=i-.025&&_[2]<=i+e+.025)&&(m.forEach((_,p)=>{a.push(..._),l.push(u+f[p],_[2])}),r?.add(M/3))}u+=w}}let h=new gt;return h.setAttribute("position",new pt(a,3)),h.setAttribute("uv",new pt(l,2)),h.computeVertexNormals(),h}function ax(n,{machining:t=!0,onProgress:e,analysisOnly:i=!1,reuseBooleanSolids:r=!1,viewerDetails:s=!i,rootRange:o}={}){let a=new lr,l=[],c=[],u=[],h=[],d=[];for(let L of["hasNotes","notes","notesIssue"])Object.hasOwn(n,L)&&(a.userData[L]=n[L]);(n.sourceFormat==="pro100"||n.sourceFormat==="b3d")&&(a.userData.sourceFormat=n.sourceFormat);let g=new Map,x=new Map,v=new Map,y=new WeakMap,w=0,M=new Map,m=new Map,f=0,_=0,p=0,R=0,E=0,b=0,S=0,A=0,T=0,C=new Set;function P(L,it=new ft,G=!1,X=null){let J=new ft().compose(new I(...L.position),new Jt(...L.rotation).normalize(),new I(1,1,1)).premultiply(it),tt=L.type===4001&&/(?:петл|hinge)/i.test(L.name||"")?{key:`hinge:${h.length}`,name:L.name,sourceId:L.id}:X;h.push({n:L,world:J}),L.children.forEach(k=>P(k,J,G||!!L.booleanOperation,tt));let at=n.hardwareLibrary?.[L.hardwareRef];for(let k of G?[]:at?.holes||[]){if(k.contourError){u.push(`${L.name}: \u043D\u0435 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D \u043A\u043E\u043D\u0442\u0443\u0440 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438: ${k.contourError}`);continue}let z=new I(...k.position).applyMatrix4(J),O=new I(...k.direction).transformDirection(J);if(!(k.depth>0&&(k.contour||k.radius>0)))continue;let V=z.clone().addScaledVector(O,k.depth),Z={...k,position:z.toArray(),direction:O.toArray(),key:d.length,source:L.name,...tt?{fastenerKey:tt.key,fastenerName:tt.name,fastenerSourceId:tt.sourceId}:{}};if(k.contour)try{let Y=P0(k.direction);Z.profileX=new I(...Y.x).transformDirection(J).toArray(),Z.profileY=new I(...Y.y).transformDirection(J).toArray(),Z.bounds=tf(Z)}catch(Y){u.push(`${L.name}: \u043A\u043E\u043D\u0442\u0443\u0440 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438: ${Y.message}`);continue}else Z.bounds=new At().setFromPoints([z,V]).expandByScalar(k.radius);d.push(Z)}}let N=0;n.objects.forEach((L,it)=>{let G=h.length;P(L),(!o||it>=o[0]&&it<o[1])&&(N+=h.length-G)});let D=0,U=-1,B=()=>{let L=Math.floor(D/Math.max(1,N)*100);e&&L!==U&&(U=L,e(D,N))};B();let F=new Map(h.map(L=>[L.n,L.world]));function $(L="",it=!1,G=!1,X=!1){let J=(it?"hardware:":G?"edge:":X?"imported:":"material:")+L;if(!g.has(J)){let tt=!it&&q0(L),at=!tt&&/стекло/i.test(L),k=/черн|чёрн/i.test(L),z=!/пластмасс|пластик/i.test(L)&&(it||/хром|профиль|навес|сталь|креп[её]ж/i.test(L));g.set(J,new Vs({name:`BazisMaterial_${g.size}`,color:at?"#b4c9c9":k?"#242728":/шкант/i.test(L)?"#bc9566":z?"#a9adb0":/бел|white/i.test(L)?"#eeeae4":"#e2dfd7",metalness:z?.65:.02,roughness:z?.34:.72,transparent:at,opacity:at?.3:1,depthWrite:!at,side:Ve,polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:G||it?1:2,...tt?Y0(L):{}})),g.get(J).userData={bazisMaterial:L,hardware:it,normalizedUV:X,...tt?{mirror:!0}:{}}}return g.get(J)}let W=s?v0({color:"#404840",transparent:!0,opacity:.8,depthWrite:!1,toneMapped:!1}):null;function H(L,it,G,X=!0,J="panel"){let tt=new wn(it,G);if(tt.userData.category=J,tt.castShadow=!0,tt.receiveShadow=!0,L.add(tt),c.push(tt),X&&s){let at=y.get(it);at||(at=b0(it,{silhouettes:!0}),y.set(it,at));let k=new xi(at,W);k.userData.category="outline",k.renderOrder=1,tt.add(k),l.push(k)}}function j(L,it=!1){let G=Gr(L),X=new Ae(ye(L.contour),{depth:G.thickness,steps:1,bevelEnabled:!1,curveSegments:24});if(G.low&&X.translate(0,0,G.low),!t)return X;let J=F.get(L),tt=J.clone().invert();X.computeBoundingBox();let at=X.boundingBox.clone().applyMatrix4(J),k=[],z=[],O=[],V=[],Z=X.boundingBox.clone();for(let Y of it||L.bent?[]:d){if(!at.intersectsBox(Y.bounds))continue;let K=new I(...Y.position).applyMatrix4(tt),ot=new I(...Y.direction).transformDirection(tt),lt=K.clone().addScaledVector(ot,Y.depth),ut={...Y,position:K.toArray(),direction:ot.toArray()};Y.contour&&(ut.profileX=new I(...Y.profileX).transformDirection(tt).toArray(),ut.profileY=new I(...Y.profileY).transformDirection(tt).toArray());let qt=Y.contour?tf(ut):new At().setFromPoints([K,lt]).expandByScalar(Y.radius);Z.intersectsBox(qt)&&z.push(ut)}for(let Y of L.cuts||[]){let K=A0(Y,L,{csgBounds:Z});k.push(...K),A+=K.length}for(let Y of L.clipPlanes||[]){if(![Y.x,Y.y,Y.z,Y.d].every(Number.isFinite)){u.push(`${L.name}: \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u044C \u043F\u043E\u0434\u0440\u0435\u0437\u043A\u0438.`);continue}if(Math.hypot(Y.x,Y.y,Y.z)<1e-10){u.push(`${L.name}: \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u044C \u043F\u043E\u0434\u0440\u0435\u0437\u043A\u0438.`);continue}O.push(Y),T++}try{if(O.length){let K=Z0(X,O);X.dispose(),X=K}let Y=X;k.length&&(X=lo(X,k,{retainSource:!0}));try{let K=new Map;for(let ot of z)try{let lt=Oc(Y,ot,X);if(K.set(ot,lt),!lt.length)continue;V.push(ot.contour?N0(ot,.015):zr(ot.position,ot.direction,ot.radius,ot.depth,.015)),S++,C.add(ot.key)}catch(lt){if(!ot.contour)throw lt;K.set(ot,[]),u.push(`${L.name} \u2014 ${ot.source}: \u0444\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u043D\u0435 \u043F\u043E\u0441\u0442\u0440\u043E\u0435\u043D\u0430: ${lt.message}`)}if(s){let ot=L.plastics?.length?{...L,thickness:G.thickness,extrusionOffset:G.low}:L,lt=W0(ot,Y,z,K);lt.zOffset=G.low,m.set(L,lt)}}catch(K){m.set(L,{id:L.id,name:L.name,error:`\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0447\u0435\u0440\u0442\u0451\u0436: ${K.message}`})}finally{Y!==X&&Y.dispose()}return V.length?lo(X,V):X}finally{[...V,...k].forEach(Y=>Y.dispose())}}function st(L,it){let G=new lr;G.name=L.name,G.userData={objectId:L.id,type:L.type,category:L.helper?"helper":L.imported||L.type===10001?"object":L.hardwareRef!==void 0||L.meshRef!==void 0?"hardware":L.contour||L.revolution||L.sweep||L.booleanOperation?"part":"group",originalPosition:L.position},L.jointScheme&&(G.userData.jointScheme=!0);for(let X of["hasNotes","notes","notesIssue"])Object.hasOwn(L,X)&&(G.userData[X]=L[X]);if(L.bazisPosition&&(G.userData.bazisPosition=L.bazisPosition),L.bazisDesignation&&(G.userData.bazisDesignation=L.bazisDesignation),L.additionalMaterials?.length&&(G.userData.additionalMaterials=L.additionalMaterials.map(X=>({...X}))),G.userData.analysisKey=it,L.type===4002)try{let{width:X,height:J}=de(L.contour);G.userData.panelAreaSize={width:X,height:J}}catch{G.userData.panelAreaSize=null}if(L.bent&&(G.userData.bentPanel=!0),G.position.fromArray(L.position),G.quaternion.fromArray(L.rotation).normalize(),G.userData.originalQuaternion=G.quaternion.toArray(),L.animation&&(G.userData.animation=L.animation),L.modelDimension&&(G.userData.modelDimension=L.modelDimension,G.userData.category="dimension"),L.helper&&!i){if(L.dimensions?.every(X=>X>0)){let X=new _i(...L.dimensions);X.translate(...L.dimensions.map(J=>J/2)),G.add(new xi(new Sn(X),new ln({color:5868429,transparent:!0,opacity:.3}))),X.dispose()}else if(L.segment)G.add(new fr(new gt().setFromPoints(L.segment.map(X=>new I(...X))),new ln({color:5868429})));else{let X=new Ws(60);G.add(X)}G.visible=!1}if(L.booleanOperation){try{let J=r?K0(L):null,tt=J===null?void 0:v.get(J),at=u.length,k=tt??Q0(L,z=>{let O;if(z.contour)O=j(z,!0);else if(z.sweep)O=ho(z.sweep.section,z.sweep.trajectory);else if(z.revolution)O=cf(z.revolution);else throw new Error("\u041D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0430\u043D \u043E\u043F\u0435\u0440\u0430\u043D\u0434 \xAB"+z.name+"\xBB (\u0442\u0438\u043F "+z.type+").");if(i||po(O,z),z.bent){let V=O;O=xo(V,z),V.dispose()}return[{geometry:O,material:$(z.material)}]});!tt&&J!==null&&u.length===at&&w+J.length<=2*1024*1024&&(v.set(J,k),w+=J.length);for(let z of k)H(G,z.geometry,z.material);_++}catch(J){u.push(L.name+": "+J.message)}let X=J=>1+J.children.reduce((tt,at)=>tt+X(at),0);return D+=X(L),B(),G}if(L.contour)try{let X=uf(L),J=j(L);if(i||po(J,L),G.userData.drawing=m.get(L),G.userData.drawing&&!L.bent){let V=j0(G.userData.drawing,J);V&&(G.userData.drawing.pocketSection=V)}L.bent&&G.userData.drawing&&(G.userData.drawing.bent=!0);let tt=V=>{if(!X)return V;let Z=xo(V,L,X);if(V===J&&L.type===4002&&G.userData.drawing&&!G.userData.drawing.error)try{G.userData.drawing.bentUnbanded=ox(G.userData.drawing,V,Z,L,X)}catch{}return V.dispose(),Z},at=Gr(L),k=!i&&at.coatings.length>0,z=k?new Set:void 0,O=[];for(let V of i?[]:L.butts||[]){let Z=L.contour[V.element];Z&&O.push({geometry:OE(J,Ne(Z),at.thickness,at.low,z),name:V.material})}if(k){let V=tx(J,L,z);if(!M.has(L.material)){let Y=new cn({visible:!1,side:Ve});Y.userData.bazisMaterial=L.material,M.set(L.material,Y)}H(G,tt(J),M.get(L.material));let Z=c.at(-1);Z.userData.closedPanelReference=!0,Z.castShadow=Z.receiveShadow=!1;for(let{geometry:Y,source:K,coating:ot}of V){if(!Y.attributes.position.count){Y.dispose();continue}po(Y,{...K,contour:L.contour}),H(G,tt(Y),$(K.material,!1,ot),!1,"edge"),Object.assign(c.at(-1).userData,{panelSurface:!0,coating:ot})}}else H(G,tt(J),$(L.material));for(let V of O){if(!V.geometry.attributes.position.count){V.geometry.dispose();continue}H(G,tt(V.geometry),$(V.name,!1,!0),!1,"edge")}L.type===4002?f++:_++}catch(X){u.push(`${L.name}: ${X.message}`)}if(L.sweep)try{let X=ho(L.sweep.section,L.sweep.trajectory);i||po(X,L),H(G,X,$(L.material)),_++}catch(X){u.push(`${L.name}: ${X.message}`)}if(L.revolution)try{H(G,cf(L.revolution),$(L.material),!1,"hardware"),p++}catch(X){u.push(`${L.name}: ${X.message}`)}if(L.meshRef!==void 0){let X=n.meshLibrary[L.meshRef];x.has(L.meshRef)||x.set(L.meshRef,X.map(J=>{let tt=new gt;tt.setAttribute("position",new wt(J.positions.slice(),3)),i||tt.setAttribute("uv",new wt(J.uv.slice(),2));let at=tt.attributes.uv,k=new ft().fromArray(J.matrix),z=new I;if(at)for(let O=0;O<at.count;O++)z.set(at.getX(O),at.getY(O),0).applyMatrix4(k),at.setXY(O,z.x,z.y);return i||(L.imported||J.flag===1?(tt.setAttribute("normal",new wt(J.normals.slice(),3)),tt.normalizeNormals()):tt.computeVertexNormals()),tt})),x.get(L.meshRef).forEach((J,tt)=>H(G,J,$(X[tt].material,!L.imported,!1,!!L.imported),!1,L.imported?"object":"hardware")),L.imported?E++:R++}else if(L.hardwareRef!==void 0&&n.hardwareLibrary?.[L.hardwareRef]){let X=n.hardwareLibrary[L.hardwareRef],J="param:"+L.hardwareRef;x.has(J)||x.set(J,_0(X));let tt=x.get(J);tt.forEach(at=>H(G,at,$(X.name,!0),!1,"hardware")),tt.length&&b++}if(L.hardwareRef!==void 0){let X=n.hardwareLibrary?.[L.hardwareRef];G.userData.geometryStatus=G.children.some(J=>J.isMesh)?"body":X?.drillingOnly||Ln(X?.paramType)?"drilling":"missing"}return L.children.forEach((X,J)=>G.add(st(X,`${it}.${J}`))),D++,B(),G}n.objects.forEach((L,it)=>{(!o||it>=o[0]&&it<o[1])&&a.add(st(L,String(it)))}),a.updateMatrixWorld(!0);let q=new At;for(let L of c)L.geometry.computeBoundingBox(),q.union(L.geometry.boundingBox.clone().applyMatrix4(L.matrixWorld));if(q.isEmpty()?!o:![...q.min,...q.max].every(Number.isFinite))throw yo(a),new Error("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044E \u043C\u043E\u0434\u0435\u043B\u0438.");let nt=q.getSize(new I);if(!o&&(Math.max(...nt)>1e5||Math.max(...nt)<.01))throw yo(a),new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0435 \u0433\u0430\u0431\u0430\u0440\u0438\u0442\u044B \u043C\u043E\u0434\u0435\u043B\u0438.");return{root:a,outlines:l,meshes:c,bounds:q,size:nt,errors:u,panelCount:f,profileCount:_,revolutionCount:p,hardwareCount:R,importedCount:E,parametricCount:b,holeCount:S,appliedHoles:C.size,totalHoles:d.length,grooveCount:A,clippedCount:T,...o?{appliedHoleKeys:[...C]}:{}}}function yo(n){let t=new Set,e=new Set;n.traverse(r=>{r.geometry&&t.add(r.geometry),r.material&&(Array.isArray(r.material)?r.material:[r.material]).forEach(s=>e.add(s))});let i=new Set;e.forEach(r=>{r.map&&i.add(r.map),r._bazisMap&&i.add(r._bazisMap)}),i.forEach(r=>r.dispose()),t.forEach(r=>r.dispose()),e.forEach(r=>r.dispose())}function cx(n){let t=n.array;if(n.isInterleavedBufferAttribute){let i=n.data.array;t=new i.constructor(n.count*n.itemSize);for(let r=0;r<n.count;r++)for(let s=0;s<n.itemSize;s++)t[r*n.itemSize+s]=i[r*n.data.stride+n.offset+s]}if(!ArrayBuffer.isView(t)||t instanceof DataView)throw Error("Unsupported geometry attribute");let e={itemSize:n.itemSize,type:t.constructor.name,array:t,normalized:n.normalized};return n.isInterleavedBufferAttribute||(e.name=n.name,e.usage=n.usage,e.gpuType=n.gpuType),n.isInstancedBufferAttribute&&(e.meshPerAttribute=n.meshPerAttribute,e.isInstancedBufferAttribute=!0),e}function kE(n){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"},uuid:n.uuid,type:"BufferGeometry",name:n.name};Object.keys(n.userData).length&&(t.userData=n.userData);let e=t.data={attributes:{}};n.index!==null&&(e.index={type:n.index.array.constructor.name,array:n.index.array});for(let r in n.attributes)e.attributes[r]=cx(n.attributes[r]);let i={};for(let r in n.morphAttributes){let s=n.morphAttributes[r];s.length&&(i[r]=s.map(cx))}return Object.keys(i).length&&(e.morphAttributes=i,e.morphTargetsRelative=n.morphTargetsRelative),n.groups.length&&(e.groups=JSON.parse(JSON.stringify(n.groups))),n.boundingSphere!==null&&(e.boundingSphere=n.boundingSphere.toJSON()),t}function lx(n){let t=new gt;return t.name=n.name,t.index=n.index,t.attributes=n.attributes,t.morphAttributes=n.morphAttributes,t.morphTargetsRelative=n.morphTargetsRelative,t.groups=n.groups,t.boundingBox=n.boundingBox,t.boundingSphere=n.boundingSphere,t.drawRange={...n.drawRange},t.userData=n.userData,t._transformed=n._transformed,t.toJSON=()=>kE(t),t}function zE(n){let t=2166136261;for(let e=0;e<n.length;e++)t=Math.imul(t^n[e],16777619);return n.length+":"+(t>>>0)}function VE(n){return new Uint8Array(n.buffer,n.byteOffset,n.byteLength)}function HE(n,t){return n.length===t.length&&n.every((e,i)=>e===t[i])}function ux(n){let t=new Map,e=new Map,i=new Map,r=new Map,s=0;for(let a of n.geometries||[]){let l=[...Object.values(a.data?.attributes||{}),...a.data?.index?[a.data.index]:[],...Object.values(a.data?.morphAttributes||{}).flat()];for(let h of l){let d=globalThis[h.type],g=h.array instanceof d?h.array:new d(h.array),x=VE(g),v=h.type+":"+zE(x),y=t.get(v)||[],w=y.find(M=>HE(M.raw,x));w||(w={array:g,raw:x,id:s++},y.push(w),t.set(v,y),r.set(g,w.id)),h.array=w.array}let c=JSON.stringify(a,(h,d)=>h==="uuid"?void 0:h==="array"&&ArrayBuffer.isView(d)?r.get(d):d),u=e.get(c);u?i.set(a.uuid,u.uuid):e.set(c,a)}let o=a=>{i.has(a.geometry)&&(a.geometry=i.get(a.geometry));for(let l of a.children||[])o(l)};return o(n.object),n.geometries=(n.geometries||[]).filter(a=>!i.has(a.uuid)),i}function GE(n){let t=n.attributes.position,e=n.attributes.normal,i=n.attributes.uv;if(!t||!e||t.count<180||Object.keys(n.morphAttributes).length)return null;n.computeBoundingBox();let r=n.boundingBox,s=r.getSize(new I).length(),o=s/32;if(!(o>0))return null;let a=new Map,l=new Uint32Array(t.count),c=[];for(let m=0;m<t.count;m++){let f=[Math.round((t.getX(m)-r.min.x)/o),Math.round((t.getY(m)-r.min.y)/o),Math.round((t.getZ(m)-r.min.z)/o),Math.round(e.getX(m)*4),Math.round(e.getY(m)*4),Math.round(e.getZ(m)*4)].join(","),_=a.get(f);_||(_={id:c.length,count:0,p:[0,0,0],n:[0,0,0],uv:[0,0]},a.set(f,_),c.push(_)),l[m]=_.id,_.count++,_.p[0]+=t.getX(m),_.p[1]+=t.getY(m),_.p[2]+=t.getZ(m),_.n[0]+=e.getX(m),_.n[1]+=e.getY(m),_.n[2]+=e.getZ(m),i&&(_.uv[0]+=i.getX(m),_.uv[1]+=i.getY(m))}let u=new Float32Array(c.length*3),h=new Float32Array(u.length),d=new Float32Array(c.length*2);for(let m of c){let f=Math.hypot(...m.n)||1;for(let _=0;_<3;_++)u[m.id*3+_]=m.p[_]/m.count,h[m.id*3+_]=m.n[_]/f;d[m.id*2]=m.uv[0]/m.count,d[m.id*2+1]=m.uv[1]/m.count}let g=n.index,x=g?.count||t.count,v=[],y=new Set;for(let m=0;m<x;m+=3){let f=l[g?g.getX(m):m],_=l[g?g.getX(m+1):m+1],p=l[g?g.getX(m+2):m+2];if(f===_||_===p||f===p)continue;let R=[f,_,p].join(",");y.has(R)||(y.add(R),v.push(f,_,p))}if(!v.length||v.length>x*.8)return null;let w=0;for(let m=0;m<t.count;m++){let f=l[m]*3;w=Math.max(w,Math.hypot(t.getX(m)-u[f],t.getY(m)-u[f+1],t.getZ(m)-u[f+2]))}let M=new gt;return M.setAttribute("position",new wt(u,3)),M.setAttribute("normal",new wt(h,3)),i&&M.setAttribute("uv",new wt(d,2)),M.setIndex(v),M.computeBoundingSphere(),{geometry:M,error:Math.max(w,o*.01)}}function hx(n){let t=new Set,e=new Map(n.materials.map(o=>[o.uuid,o]));function i(o){let a=e.get(o.material);o.type==="Mesh"&&o.userData?.category==="hardware"&&a&&!a.map&&!a.transparent&&t.add(o.geometry);for(let l of o.children||[])i(l)}i(n.object);let r={},s=[];for(let o of n.geometries){if(!t.has(o.uuid)||!o.data?.attributes)continue;let a=new gt;for(let[u,h]of Object.entries(o.data.attributes))a.setAttribute(u,new wt(h.array,h.itemSize,h.normalized));o.data.index&&a.setIndex(new wt(o.data.index.array,1));for(let u of o.data.groups||[])a.addGroup(u.start,u.count,u.materialIndex);let l=GE(a);if(a.dispose(),!l)continue;let c=l.geometry.toJSON();for(let[u,h]of Object.entries(c.data.attributes))h.array=l.geometry.attributes[u].array;c.data.index&&(c.data.index.array=l.geometry.index.array),s.push(c),r[o.uuid]={id:c.uuid,error:l.error},l.geometry.dispose()}return n.geometries.push(...s),r}function fx(n,t){let e=ax(n,{onProgress:t,reuseBooleanSolids:!0});if(n.sourceFormat==="pro100"&&(e.errors.length||Number.isSafeInteger(n.stats?.panels)&&e.panelCount!==n.stats.panels))throw yo(e.root),new Error("PRO100: \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u0432\u0441\u0435 \u043F\u0430\u043D\u0435\u043B\u0438; \u043D\u0435\u043F\u043E\u043B\u043D\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F."+(e.errors.length?" "+e.errors[0]:""));let i={panelCount:e.panelCount,profileCount:e.profileCount,revolutionCount:e.revolutionCount,hardwareCount:e.hardwareCount,importedCount:e.importedCount,parametricCount:e.parametricCount,holeCount:e.holeCount,appliedHoles:e.appliedHoles,totalHoles:e.totalHoles,grooveCount:e.grooveCount,clippedCount:e.clippedCount,errors:e.errors,min:e.bounds.min.toArray(),max:e.bounds.max.toArray(),size:e.size.toArray()},r=new Map;e.root.traverse(h=>{if(h.geometry){let d=h.geometry;r.has(d)||r.set(d,lx(d)),h.geometry=r.get(d)}h.type==="AxesHelper"&&(h.type="LineSegments")});let s=e.root.toJSON();ux(s);let o=hx(s);for(let h of r.keys())h.dispose();yo(e.root);let{objects:a,meshLibrary:l,hardwareLibrary:c,...u}=n;return{...u,components:Bp(n),rendered:i,scene:s,displayLods:o}}self.onmessage=async({data:n})=>{try{let t=await Lp(n?.bytes??n,void 0,{filename:n?.filename,onProgress:r=>self.postMessage({progress:r.message||"\u0427\u0438\u0442\u0430\u0435\u043C PRO100\u2026"})});self.postMessage({progress:t.sourceFormat==="pro100"?"\u0421\u0442\u0440\u043E\u0438\u043C \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u044E PRO100\u2026":"\u0421\u0442\u0440\u043E\u0438\u043C \u043E\u0442\u0432\u0435\u0440\u0441\u0442\u0438\u044F, \u043F\u0430\u0437\u044B \u0438 \u043A\u0440\u0435\u043F\u0451\u0436\u2026"});let e=fx(t,(r,s)=>self.postMessage({progress:"\u0421\u0442\u0440\u043E\u0438\u043C \u0434\u0435\u0442\u0430\u043B\u0438 \u0438 \u043A\u0440\u0435\u043F\u0451\u0436\u2026",loaded:r,total:s})),i=new Set;self.postMessage({progress:"\u041F\u043E\u0434\u0433\u043E\u0442\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u043C \u0441\u0446\u0435\u043D\u0443\u2026"});for(let r of e.scene.geometries||[])for(let s of[...Object.values(r.data?.attributes||{}),...r.data?.index?[r.data.index]:[]])ArrayBuffer.isView(s.array)&&i.add(s.array.buffer);self.postMessage({result:e},[...i])}catch(t){self.postMessage({error:t.message||"\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u043C\u043E\u0434\u0435\u043B\u044C."})}};
/*! Bundled license information:

model-inflate-codec/dist/pako.esm.mjs:
  (*! pako 2.2.0 https://github.com/nodeca/pako @license (MIT AND Zlib) *)
*/
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
