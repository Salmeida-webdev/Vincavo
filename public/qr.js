// QR Code Model 2, version 3, byte mode, error correction L, mask 0.
export function qrMatrix(text){
 const bytes=new TextEncoder().encode(text);if(bytes.length>53)throw Error('Texto muito longo para o QR.');
 let bits=[];const put=(n,len)=>{for(let i=len-1;i>=0;i--)bits.push((n>>>i)&1)};
 put(4,4);put(bytes.length,8);for(let b of bytes)put(b,8);
 for(let i=0;i<4&&bits.length<440;i++)bits.push(0);while(bits.length%8)bits.push(0);
 let data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
 for(let p=0;data.length<55;p++)data.push(p%2?0x11:0xec);
 const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((y>>>i)&1)*x}return z};
 let gen=[1],root=1;
 for(let i=0;i<15;i++){let g=Array(gen.length+1).fill(0);for(let j=0;j<gen.length;j++){g[j]^=gen[j];g[j+1]^=mul(gen[j],root)}gen=g;root=mul(root,2)}
 let rem=Array(15).fill(0);
 for(let b of data){let factor=b^rem.shift();rem.push(0);for(let j=0;j<15;j++)rem[j]^=mul(gen[j+1],factor)}
 let stream=[];for(let b of [...data,...rem])for(let i=7;i>=0;i--)stream.push((b>>>i)&1);
 const n=29,m=Array.from({length:n},()=>Array(n).fill(null)),set=(x,y,v)=>{if(x>=0&&x<n&&y>=0&&y<n)m[y][x]=v?1:0};
 function finder(x,y){for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){let d=Math.max(Math.abs(dx),Math.abs(dy));set(x+dx,y+dy,d!==2&&d!==4)}}
 finder(3,3);finder(n-4,3);finder(3,n-4);
 for(let i=8;i<n-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(22+dx,22+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const format=0x77c4,fb=i=>(format>>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,fb(i));
 set(8,7,fb(6));set(8,8,fb(7));set(7,8,fb(8));
 for(let i=9;i<15;i++)set(14-i,8,fb(i));
 for(let i=0;i<8;i++)set(n-1-i,8,fb(i));
 for(let i=8;i<15;i++)set(8,n-15+i,fb(i));set(8,n-8,1);
 let k=0,up=true;
 for(let right=n-1;right>=1;right-=2){if(right===6)right=5;
  for(let vert=0;vert<n;vert++){let y=up?n-1-vert:vert;
   for(let j=0;j<2;j++){let x=right-j;if(m[y][x]===null){let bit=stream[k++]||0;set(x,y,bit^((x+y)%2===0?1:0))}}
  }up=!up;
 }return m;
}
export function qrSvg(text){let m=qrMatrix(text),p='';for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++)if(m[y][x])p+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 37 37" role="img" aria-label="QR Code do equipamento" shape-rendering="crispEdges" style="width:180px;background:white"><path fill="#28242c" d="'+p+'"/></svg>'}
