'use client';
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,CartesianGrid,Tooltip,LineChart,Line,PieChart,Pie,Cell,Legend} from 'recharts';
const COLORS=['#138A52','#075B39','#E5A000','#2E9E8B','#7BC47F','#DC4242','#718078','#0E6E9E'];
const tip={borderRadius:12,border:'1px solid #E5ECE7',fontSize:13,boxShadow:'0 10px 30px -18px rgba(7,91,57,.35)'};
export function MonthlyChart({data,dataKey='donations',label='Donations'}){
 if(!data?.length)return <p className="py-10 text-center text-sm text-muted">No data yet for this period.</p>;
 return <ResponsiveContainer width="100%" height={280}><BarChart data={data} margin={{top:8,right:8,left:-18,bottom:0}}>
  <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" vertical={false}/>
  <XAxis dataKey="month" tick={{fontSize:12,fill:'#718078'}} axisLine={false} tickLine={false}/>
  <YAxis allowDecimals={false} tick={{fontSize:12,fill:'#718078'}} axisLine={false} tickLine={false}/>
  <Tooltip contentStyle={tip} cursor={{fill:'#EFF8F2'}}/>
  <Bar dataKey={dataKey} name={label} fill="#138A52" radius={[7,7,0,0]} maxBarSize={44}/></BarChart></ResponsiveContainer>;
}
export function TrendLine({data,dataKey='completed',label='Completed'}){
 if(!data?.length)return <p className="py-10 text-center text-sm text-muted">No trend data yet.</p>;
 return <ResponsiveContainer width="100%" height={280}><LineChart data={data} margin={{top:8,right:12,left:-18,bottom:0}}>
  <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" vertical={false}/>
  <XAxis dataKey="month" tick={{fontSize:12,fill:'#718078'}} axisLine={false} tickLine={false}/>
  <YAxis allowDecimals={false} tick={{fontSize:12,fill:'#718078'}} axisLine={false} tickLine={false}/>
  <Tooltip contentStyle={tip}/>
  <Line type="monotone" dataKey={dataKey} name={label} stroke="#075B39" strokeWidth={3} dot={{r:4,fill:'#138A52'}}/></LineChart></ResponsiveContainer>;
}
export function DonutChart({data}){
 const clean=(data||[]).filter(d=>d.value>0);
 if(!clean.length)return <p className="py-10 text-center text-sm text-muted">No data yet.</p>;
 return <ResponsiveContainer width="100%" height={280}><PieChart>
  <Pie data={clean} dataKey="value" nameKey="name" innerRadius={62} outerRadius={95} paddingAngle={2} strokeWidth={0}>
   {clean.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie>
  <Tooltip contentStyle={tip}/><Legend wrapperStyle={{fontSize:12}}/></PieChart></ResponsiveContainer>;
}
export function AreaBars({data}){
 if(!data?.length)return <p className="py-10 text-center text-sm text-muted">No area activity yet.</p>;
 return <ResponsiveContainer width="100%" height={280}><BarChart data={data} layout="vertical" margin={{top:4,right:16,left:8,bottom:0}}>
  <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" horizontal={false}/>
  <XAxis type="number" allowDecimals={false} tick={{fontSize:12,fill:'#718078'}} axisLine={false} tickLine={false}/>
  <YAxis type="category" dataKey="name" width={110} tick={{fontSize:12,fill:'#18251E'}} axisLine={false} tickLine={false}/>
  <Tooltip contentStyle={tip} cursor={{fill:'#EFF8F2'}}/>
  <Bar dataKey="value" name="Donations" fill="#075B39" radius={[0,7,7,0]} maxBarSize={26}/></BarChart></ResponsiveContainer>;
}
