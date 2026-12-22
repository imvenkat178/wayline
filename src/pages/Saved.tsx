import { useEffect, useState } from "react";
import { useApp } from "../context";
import { api } from "../api";
import type { SavedItem } from "../types";
import { Button, Empty, Icon, Notice } from "../components/ui";

type SavedComparison={id:string;candidate:{services:{origin:{name:string};destination:{name:string}}[]};priceValidUntil:string;state:string};
export default function Saved(){
 const {boot,setSearchInput,navigate,openAgent}=useApp();
 const [routes,setRoutes]=useState<SavedItem[]>([]);
 const [comparisons,setComparisons]=useState<SavedComparison[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 useEffect(()=>{let live=true;setLoading(true);setError("");void Promise.allSettled([api<SavedItem[]>("/records/favorite"),api<SavedComparison[]>("/shopping/saved")]).then(([r,c])=>{if(!live)return;if(r.status==="fulfilled")setRoutes(r.value);if(c.status==="fulfilled")setComparisons(c.value);if(r.status==="rejected"||c.status==="rejected")setError("Some saved travel information could not be loaded.");setLoading(false);});return()=>{live=false};},[boot.user.id]);
 return <><div className="page-heading"><div><span className="concept-kicker">KEEP THE POSSIBILITIES</span><h1>Saved for later.</h1><p>Return to the routes and comparisons you have kept.</p></div><Button kind="primary" onClick={()=>navigate("plan")}>Plan a trip</Button></div>{error&&<Notice tone="error">{error}</Notice>}{loading?<p role="status">Loading saved travel…</p>:<><section className="panel"><h2>Saved routes</h2>{routes.length?routes.map(r=><article className="concept-saved-item" key={r.id}><Icon name="heart"/><div><b>{r.name}</b><p>{r.mode==="provider"?"Connected schedules":"Sample route"}</p></div><Button disabled={!r.from||!r.to} onClick={()=>{setSearchInput(s=>({...s,from:r.from!,to:r.to!,fromPlace:r.fromPlace,toPlace:r.toPlace,mode:r.mode??"sample",deadline:undefined,departure:new Date(Date.now()+86400000).toISOString()}));openAgent("Plan a trip: "+r.name);}}>Open route</Button></article>):<Empty title="Nothing saved yet">Save a route from structured search to find it here.</Empty>}</section><section className="panel"><h2>Saved flight comparisons</h2>{comparisons.length?comparisons.map(c=><article className="concept-saved-item" key={c.id}><Icon name="ticket"/><div><b>{c.candidate.services[0]?.origin.name??"Flight"} → {c.candidate.services.at(-1)?.destination.name??"Destination"}</b><p>{Date.parse(c.priceValidUntil)<=Date.now()?"Fare expired — search again":"Fare checked until "+new Date(c.priceValidUntil).toLocaleString()}. Saved comparison, not a ticket.</p></div><Button onClick={()=>openAgent("Find current flights for "+(c.candidate.services[0]?.origin.name??"my saved route")+" to "+(c.candidate.services.at(-1)?.destination.name??"my destination"))}>Check again</Button></article>):<Empty title="No saved comparisons">Review and save flight comparisons when supplier access is available.</Empty>}</section></>}</>;
}
