// Independent Intl-based expectation, so the corpus works across DST changes.
export function easternMorning(day) {
 const noon=new Date(day+'T12:00:00.000Z');
 const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',hourCycle:'h23'}).format(noon));
 return new Date(noon.getTime()+(9-hour)*3600000).toISOString();
}
