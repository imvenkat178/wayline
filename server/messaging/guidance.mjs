import { connectionGraph, freshness } from '../domain/journeys.mjs';
const at=(date,zone)=>new Intl.DateTimeFormat('en-US',{timeZone:zone??'America/New_York',hour:'numeric',minute:'2-digit'}).format(new Date(date));
export function journeyGuidance(journey,input,p,now=Date.now()) {
  if(!journey)return 'Choose an itinerary or link a saved journey first. What station or address have you reached? Plain SMS does not provide your location.';
  const sample=journey.dataMode==='illustrative'?'Sample - ':'';
  if(/make it|make (?:my|the|this) connection/i.test(input)) {
    const delay=input.match(/(\d+)\s*(?:min|minute)s?\s*(?:late|delay)|(?:late|delay(?:ed)?)\s*(?:by\s*)?(\d+)\s*(?:min|minute)/i);
    const minutes=delay?Number(delay[1]??delay[2]):0;
    if(minutes>1440)return 'Enter a delay of up to one day and the connection you mean.';
    const graph=connectionGraph(journey,{preferences:p,delayMinutes:minutes});
    const connection=graph.connections.find(c=>Date.parse(journey.legs.find(l=>l.id===c.to)?.departure)>now);
    if(!connection)return sample+'No upcoming connection is recorded. Confirm the service and station you mean; no boarding or arrival is inferred from the clock.';
    const incoming=journey.legs.find(l=>l.id===connection.from),outgoing=journey.legs.find(l=>l.id===connection.to);
    const observation=freshness(incoming.tracking??{source:'schedule'},now);
    return sample+`${outgoing.service} at ${outgoing.from}: ${connection.buffer} min available, ${connection.requiredMinutes} min needed; ${connection.spareMinutes<0?'short by '+(-connection.spareMinutes):'margin '+connection.spareMinutes} min. `+
      (delay?`Your reported ${minutes} min delay is hypothetical, not an operator update. `:'Based on recorded times. ')+
      `Walk ${connection.walkMinutes} min; boarding buffer ${connection.cutoffMinutes} min. ${observation.label}${observation.ageSeconds!==null?'; observed '+observation.ageSeconds+'s ago':''}. Confirm your reached station, platform, bags and cutoff with the operator. No guarantee or measured reliability.`;
  }
  const legs=journey.legs.filter(l=>!['walk','drive','bike','scooter'].includes(l.mode));
  const leg=legs.find(l=>Date.parse(l.predictedDeparture??l.departure)>=now);
  if(!leg)return sample+'No upcoming boarding is recorded. Confirm where you are and whether you missed a service. Text MISSED for recovery preparation.';
  const tracking=freshness(leg.tracking??{source:'schedule'},now);
  return (sample+`Next recorded boarding: ${leg.service} from ${leg.from} at ${at(leg.predictedDeparture??leg.departure,journey.timezone)}. `+
    `SMS supplies no GPS; confirm you can reach this stop. ${tracking.label}${tracking.ageSeconds!==null?'; observed '+tracking.ageSeconds+'s ago':''}. `+
    'Confirm the platform/gate with the operator. STATUS refreshes observations; MISSED prepares recovery.').replaceAll(' · ',' / ');
}
