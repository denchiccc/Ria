// Iterate the Cartesian product in increasing distance without materializing
// every pair. A row becomes available when the first position of the previous
// row is popped, and the next column becomes available within that same row.
export function* anchorCandidates(xs,ys,x,y){
  const heap=[];
  function push(i,j){
    if(i>=xs.length||j>=ys.length)return;
    const value={i,j,x:xs[i],y:ys[j],distance:(xs[i]-x)**2+(ys[j]-y)**2};
    let index=heap.length;
    heap.push(value);
    while(index){
      const parent=(index-1)>>1;
      if(heap[parent].distance<=value.distance)break;
      heap[index]=heap[parent];index=parent;
    }
    heap[index]=value;
  }
  push(0,0);
  while(heap.length){
    const first=heap[0],last=heap.pop();
    if(heap.length){
      let index=0;
      for(let child=1;child<heap.length;child=index*2+1){
        if(heap[child+1]?.distance<heap[child].distance)child++;
        if(heap[child].distance>=last.distance)break;
        heap[index]=heap[child];index=child;
      }
      heap[index]=last;
    }
    yield first;
    if(first.j===0)push(first.i+1,0);
    push(first.i,first.j+1);
  }
}
