(() => {
  const root = document.getElementById("nvda-monthly-touch");
  const plot = root.querySelector("svg");
  const checkbox = root.querySelector("input");
  const legend = root.querySelector("#nvda-cone-legend");
  const anchor = 121.79;
  const pathA = [anchor,125,132,135,131,126,124,123,125,127,126,129,128];
  const pathB = [anchor,122,124,126,128,130,132,134,132,130,129,127,128];
  const factors = Array.from({length:20}, (_, i) => [1.01,.99,1.02,.985,1.005][i%5]);
  const logs = factors.map(x => Math.log(x));
  const mean = logs.reduce((sum,x) => sum+x,0)/logs.length;
  const vol = Math.sqrt(252*logs.reduce((sum,x) => sum+(x-mean)**2,0)/(logs.length-1));
  const limit = (day,z) => anchor*Math.exp(z*vol*Math.sqrt(day/252));
  function add(tag,attrs,label) {
    const element = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [name,value] of Object.entries(attrs)) element.setAttribute(name,value);
    if (label !== undefined) element.textContent = label;
    plot.appendChild(element);
    return element;
  }
  function render() {
    const width = Math.max(240,Math.round(root.clientWidth));
    const height = width < 420 ? 228 : 252;
    const left=65,right=width-13,top=12,bottom=height-45;
    const on=checkbox.checked;
    const values=[...pathA,...pathB,135];
    if (on) values.push(limit(252,-2),limit(252,2));
    const increment = on ? 20 : 5;
    const min = Math.floor((Math.min(...values)-1)/increment)*increment;
    const max = Math.ceil((Math.max(...values)+1)/increment)*increment;
    const x=day=>left+3+day/252*(right-left-6);
    const y=price=>bottom-3-(price-min)/(max-min)*(bottom-top-6);
    legend.hidden=!on;
    plot.setAttribute("viewBox","0 0 "+width+" "+height);
    plot.replaceChildren();
    add("desc",{},"Synthetic monthly closes in USD. Cone uses a fixed annual volatility computed from 20 synthetic pre-anchor returns.");
    add("rect",{x:left,y:top,width:right-left,height:bottom-top,fill:"none",stroke:"var(--border)","data-chart-frame":""});
    for(let val=min; val<=max; val+=increment) {
      const yy=y(val);
      add("line",{x1:left,x2:right,y1:yy,y2:yy,stroke:"var(--border)"});
      add("text",{x:left-7,y:yy+4,"text-anchor":"end"},String(val));
    }
    if (on) {
      for (const z of [2,1]) {
        const pts=Array.from({length:253},(_,day)=>x(day)+","+y(limit(day,z)));
        for(let day=252;day>=0;day--) pts.push(x(day)+","+y(limit(day,-z)));
        add("polygon",{points:pts.join(" "),fill:"var(--viz-series-3)","fill-opacity":z===2?".11":".22","data-band":String(z)});
      }
    }
    add("line",{x1:x(0),x2:x(252),y1:y(135),y2:y(135),stroke:"var(--foreground)","stroke-dasharray":"2 4"});
    for(const [values,color,pattern] of [[pathA,"var(--viz-series-1)","none"],[pathB,"var(--viz-series-2)","5 3"]]){
      add("polyline",{points:values.map((v,i)=>x(i*21)+","+y(v)).join(" "),stroke:color,fill:"none","stroke-width":2,"stroke-dasharray":pattern});
      values.forEach((v,i)=>add("circle",{cx:x(i*21),cy:y(v),r:2,fill:color}));
    }
    add("circle",{cx:x(63),cy:y(135),r:4,fill:"var(--viz-series-1)"});
    for(const m of (width<450?[0,3,6,12]:[0,3,6,9,12])) add("text",{x:x(21*m),y:bottom+16,"text-anchor":m===12?"end":"middle"},String(m));
    add("text",{x:(left+right)/2,y:height-4,"text-anchor":"middle",class:"axis-title","data-axis":"x"},"Months after anchor");
    add("text",{transform:"translate(17 "+((top+bottom)/2)+") rotate(-90)","text-anchor":"middle",class:"axis-title","data-axis":"y"},"Stock price (USD)");
  }
  checkbox.addEventListener("change",render);
  new ResizeObserver(render).observe(root);
  render();
})();
