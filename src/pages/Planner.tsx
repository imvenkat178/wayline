import { ComparisonPlanner } from "../components/ComparisonPlanner";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../context";
import { useT } from "../useT";
import { api, money, duration, dateLabel, time, localInput } from "../api";
import type { SearchInput, SearchResult, SavedItem, PendingAction } from "../types";
import {
  Button,
  Badge,
  Icon,
  Field,
  Notice,
  Toggle,
  Empty,
  Modal,
  useAsync,
} from "../components/ui";
import { JourneyMap } from "../components/JourneyMap";
import { JourneyCard } from "../components/JourneyCard";
import { JourneyCover } from "../components/JourneyCover";
import {ServiceStatus} from '../components/ServiceStatus';
import {PlacePicker} from '../components/PlacePicker';
import {ActionReview} from '../components/TripActions';
export default function Planner() {
  const {
    boot,
    result,
    setResult,
    searchInput,
    setSearchInput,
    setActive,
    active,
    navigate,
    notify,
    openAgent,
  } = useApp();
  const { t, localeTag } = useT();
  const { busy, error, run } = useAsync();
  const { busy: searching, error: searchError, run: runSearch } = useAsync();
  const [filters, setFilters] = useState(false),
    [special, setSpecial] = useState<"airport" | "group" | null>(null);
  const [planningMode, setPlanningMode] = useState<"ai" | "search">(result ? "search" : "ai");
  const [tripPrompt, setTripPrompt] = useState("");
  const [shortcuts, setShortcuts] = useState<SavedItem[]>([]);
  const started = useRef(false);

  const [review,setReview]=useState<PendingAction|null>(null);
  const [privateTrip, setPrivateTrip] = useState(false);
  const selected = result?.journeys.find((j) => j.id === active?.id) ?? result?.journeys[0];
  const search = async (input = searchInput) => {
    const data = await api<SearchResult>("/search", "POST", input);
    setResult(data);
    setActive(data.journeys[0] ?? null);
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void api<SavedItem[]>("/records/favorite")
      .then(setShortcuts)
      .catch(() => {});
  }, []);
  const update = <K extends keyof SearchInput>(k: K, v: SearchInput[K]) =>
    setSearchInput((s) => ({ ...s, [k]: v }));
  const preference = (k: string, v: unknown) =>
    setSearchInput((s) => ({ ...s, preferences: { ...s.preferences, [k]: v } }));
  const save = () =>
    run(async () => {
      if (!selected || !result) return;
      setReview(await api<PendingAction>('/agent/actions','POST',{kind:'add',searchId:result.searchId,candidateId:selected.id,private:privateTrip}));
    });
  const favorite = () =>
    run(async () => {
      const from = searchInput.fromPlace?.name ?? boot.cities.find((c) => c.id === searchInput.from)?.name ?? searchInput.from,
        to = searchInput.toPlace?.name ?? boot.cities.find((c) => c.id === searchInput.to)?.name ?? searchInput.to;
      await api("/records/favorite", "POST", {
        name: `${from} → ${to}`.slice(0, 60),
        mode: searchInput.mode,
        fromPlace: searchInput.fromPlace,
        toPlace: searchInput.toPlace,
        from: searchInput.from,
        to: searchInput.to,
      });
      setShortcuts(await api("/records/favorite"));
      notify(t("planner.shortcutSaved"));
    });
  return (
    <>
      <div className="concept-hero">
        <div className="concept-hero-art" aria-hidden="true"><div className="concept-cloud cloud-a"/><div className="concept-cloud cloud-b"/><div className="concept-cloud cloud-c"/><svg viewBox="0 0 1200 500" preserveAspectRatio="none"><path d="M-40 280 C 250 5, 400 65, 650 210 S 1050 420,1240 240" fill="none" stroke="#fff" strokeOpacity=".31" strokeWidth="2"/></svg></div>
        <span className="concept-kicker">TRAVEL, ON YOUR TERMS</span>
        <h1>Somewhere <em>better.</em></h1>
        <p className="concept-intro">Tell Wayline where you want to go. Build a trip together, or search for a route yourself.</p>
        <div className="concept-composer">
          <div className="concept-switch" aria-label="Planning method">
            <button type="button" aria-pressed={planningMode==="ai"} onClick={()=>setPlanningMode("ai")}><Icon name="spark" size={17}/> Plan with AI</button>
            <button type="button" aria-pressed={planningMode==="search"} onClick={()=>setPlanningMode("search")}><Icon name="search" size={17}/> Find a route</button>
          </div>
          {planningMode==="ai" ? <><form className="concept-prompt" onSubmit={e=>{e.preventDefault();openAgent(tripPrompt.trim());}}>
            <textarea aria-label="Describe your trip" placeholder="I want to travel from Los Angeles to San Jose tomorrow for under $70…" rows={2} value={tripPrompt} onChange={e=>setTripPrompt(e.target.value)} maxLength={2000}/>
            <Button kind="primary" icon="arrow" type="submit">Start planning</Button>
          </form><div className="concept-chips">{["Find a trip under $70","Find the fastest way there","Plan a weekend away"].map(q=><button type="button" key={q} onClick={()=>setTripPrompt(q)}>{q}</button>)}</div></> :
      <div className="planner-panel">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(async () => { await search(); requestAnimationFrame(() => document.getElementById("travel-results")?.scrollIntoView({block:"start"})); });
          }}
        >
          <div className="consumer-search-intro"><span>PLAN YOUR JOURNEY</span><h2>Where are you headed?</h2><p>Compare routes around your budget.</p></div>
          <div className="location-row">
            <Field label={t("planner.from")}>
              <div className="input-with-icon"><Icon name="route" />{searchInput.mode==='provider'?<PlacePicker label="Departure station" value={searchInput.from} place={searchInput.fromPlace} onChange={(v,p)=>setSearchInput(s=>({...s,from:v,fromPlace:p}))}/>:<>
                <select value={searchInput.from} onChange={(e) => update("from", e.target.value)}>
                  {boot.cities.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}, {c.state}
                    </option>
                  ))}
                </select></>}
              </div>
            </Field>
            <Button
              icon="swap"
              title={t("planner.swapTitle")}
              kind="swap icon-only"
              onClick={() => setSearchInput((s) => ({ ...s, from: s.to, to: s.from,fromPlace:s.toPlace,toPlace:s.fromPlace }))}
            />
            <Field label={t("planner.to")}>
              <div className="input-with-icon"><Icon name="pin" />{searchInput.mode==='provider'?<PlacePicker label="Arrival station" value={searchInput.to} place={searchInput.toPlace} onChange={(v,p)=>setSearchInput(s=>({...s,to:v,toPlace:p}))}/>:<>
                <select value={searchInput.to} onChange={(e) => update("to", e.target.value)}>
                  {boot.cities.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}, {c.state}
                    </option>
                  ))}
                </select></>}
              </div>
            </Field>
            <Field label={t("planner.departureLabel")}>
              <input
                type="datetime-local"
                required
                value={localInput(new Date(searchInput.departure))}
                onInput={(e) => {
                  if (e.currentTarget.value) update("departure", new Date(e.currentTarget.value).toISOString());
                }}
              />
            </Field>

          </div>
          <div className="planner-options">
            <Field label={t("planner.travelers")}>
              <select
                value={searchInput.travelers}
                onChange={(e) => update("travelers", +e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                  <option key={n} value={n}>
                    {n === 1
                      ? t("planner.travelerCountOne", { n })
                      : t("planner.travelerCountMany", { n })}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("planner.totalBudget")}>
              <div className="input-with-icon">
                <span>$</span>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  step="0.01"
                  value={searchInput.preferences.budgetCents / 100}
                  onChange={(e) => preference("budgetCents", Math.round(+e.target.value * 100))}
                />
              </div>
            </Field>
            {searchInput.mode === "provider" && <p className="fine-print">Live fares may be unknown. Routes with unknown costs cannot be verified against your budget or ranked by lowest complete price.</p>}
            <Field label={t("planner.schedules")}>
              <select value={searchInput.mode} onChange={(e) => setSearchInput(s=>({...s,mode:e.target.value,from:e.target.value==='provider'?'place-sstat':'la',to:e.target.value==='provider'?'place-harsq':'sj',fromPlace:undefined,toPlace:undefined}))}>
                <option value="sample">{t("planner.sampleRoutes")}</option>
                <option value="provider">{t("planner.connectedSchedules")}</option>
              </select>
            </Field>
            <div className="option-buttons">
              <Button icon="filter" onClick={() => setFilters(!filters)}>
                {filters ? t("planner.hidePreferences") : t("planner.tripPreferences")}
              </Button>

            </div>
          </div>
          {filters && (
            <div className="filters"><div className="option-buttons"><Button icon="calendar" onClick={() => setSpecial("airport")}>{t("planner.airportDeadline")}</Button><Button icon="user" disabled={searchInput.mode === "provider"} title="Sample city comparison" onClick={() => setSpecial("group")}>{t("planner.meetTogether")}</Button></div>
              <div className="form-grid">
                <Field label={t("planner.arriveByLabel")}>
                  <input
                    type="datetime-local"
                    value={searchInput.deadline ? localInput(new Date(searchInput.deadline)) : ""}
                    onChange={(e) =>
                      update(
                        "deadline",
                        e.target.value ? new Date(e.target.value).toISOString() : undefined,
                      )
                    }
                  />
                </Field>
                <Field label={t("planner.tripImportance")}>
                  <select
                    value={searchInput.preferences.importance}
                    onChange={(e) => preference("importance", e.target.value)}
                  >
                    {["casual", "normal", "important", "critical"].map((x) => (
                      <option key={x} value={x}>
                        {t(`planner.importance.${x}`)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("planner.maxTransfers")}>
                  <input
                    type="number"
                    min="0"
                    max="8"
                    value={searchInput.preferences.maxTransfers}
                    onChange={(e) => preference("maxTransfers", +e.target.value)}
                  />
                </Field>
                <Field label={t("planner.maxWalking")}>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={searchInput.preferences.maxWalkMinutes}
                    onChange={(e) => preference("maxWalkMinutes", +e.target.value)}
                  />
                </Field>
                <Field label={t("planner.connectionBuffer")}>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={searchInput.preferences.minConnectionMinutes}
                    onChange={(e) => preference("minConnectionMinutes", +e.target.value)}
                  />
                </Field>
                <Field label={t("planner.extraBags")}>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={searchInput.bags}
                    onChange={(e) => update("bags", +e.target.value)}
                  />
                </Field>
                <Field label={t("planner.riskTolerance")}>
                  <select
                    value={searchInput.preferences.riskTolerance}
                    onChange={(e) => preference("riskTolerance", e.target.value)}
                  >
                    {["conservative", "balanced", "aggressive"].map((x) => (
                      <option key={x} value={x}>
                        {t(`planner.risk.${x}`)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("planner.weatherScenario")}>
                  <select
                    value={searchInput.weather ?? "clear"}
                    onChange={(e) => update("weather", e.target.value)}
                  >
                    {["clear", "rain", "snow", "heat"].map((x) => (
                      <option key={x} value={x}>
                        {t(`planner.weather.${x}`)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="toggle-grid">
                {(
                  [
                    ["stepFree", "planner.stepFreeRoute"],
                    ["lessCrowded", "planner.preferMoreSpace"],
                    ["avoidBus", "planner.avoidBuses"],
                    ["preferTrain", "planner.preferTrains"],
                  ] as const
                ).map(([key, labelKey]) => (
                  <Toggle
                    key={key}
                    label={t(labelKey)}
                    checked={searchInput.preferences[key]}
                    onChange={(v) => preference(key, v)}
                  />
                ))}
              </div>
              <Toggle
                label={t("planner.elevatorOutage")}
                description={t("planner.elevatorOutageDesc")}
                checked={Boolean(searchInput.accessibilityOutage)}
                onChange={(v) => update("accessibilityOutage", v)}
              />
            </div>
          )}
            <Button kind="primary search-button" type="submit" icon="search" disabled={searching || busy}>
              {searching ? t("planner.searching") : "Find my way"}
            </Button>
          <p className="consumer-search-note">{searchInput.mode === "sample" ? "Demo routes · illustrative prices, not bookable fares" : "Connected schedules · fares may be unavailable"}</p>
        </form>
      </div>}
          <div className="concept-composer-foot"><span>Rail, road and air · availability varies by provider</span><button type="button" onClick={()=>{setPlanningMode("search");setFilters(true);}}><Icon name="filter" size={15}/> Trip preferences</button></div>
        </div>
      </div>
      {planningMode==="ai" && !result && <section className="concept-inspiration"><div className="concept-section-heading"><div><span className="concept-kicker">A LITTLE INSPIRATION</span><h2>Where next?</h2></div><p>Start with an idea. Explore the possibilities.</p></div><div className="concept-destinations">{[{city:"San Jose",origin:"Los Angeles",caption:"California coast",tone:"sage"},{city:"New York",origin:"Boston",caption:"The Northeast",tone:"sand"},{city:"Savannah",origin:"Atlanta",caption:"A slower weekend",tone:"blue"}].map(d=><button type="button" key={d.city} className="concept-destination" onClick={()=>openAgent("Find a trip from "+d.origin+" to "+d.city)}><div className={"concept-landscape "+d.tone}><svg viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true"><circle cx="252" cy="18" r="25" fill="#ede6d7"/><path d="M0 83 Q65 5 127 65 T250 31 T320 67 V120 H0Z" fill="currentColor" opacity=".55"/><path d="M0 108 Q85 57 174 102 T320 85 V120 H0Z" fill="currentColor" opacity=".85"/><path d="M-10 133 Q120 68 330 53" fill="none" stroke="#f4efe3" strokeWidth="3" opacity=".8"/></svg></div><div className="concept-dest-body"><div><b>{d.city}</b><small>{d.origin} · {d.caption}</small></div><span><Icon name="arrow" size={18}/></span></div></button>)}</div></section>}
      <div className="shortcuts" hidden={planningMode==="ai"}>
        <span>{t("planner.quickRoutes")}</span>
        {shortcuts.slice(0, 4).map((s) => (
          <Button
            key={s.id}
            icon="heart"
            kind="small"
            onClick={() => {
              const next = { ...searchInput, from: s.from!, to: s.to!, fromPlace: s.fromPlace, toPlace: s.toPlace,
                mode: s.mode ?? "sample", deadline: undefined,
                departure: new Date(Math.max(Date.parse(searchInput.departure), Date.now() + 300000)).toISOString() };
              setSearchInput(next);
              void runSearch(() => search(next));
            }}
          >
            {s.name}
          </Button>
        ))}
        <Button icon="plus" kind="small subtle" disabled={busy} onClick={() => void favorite()}>
          {t("planner.saveRoute")}
        </Button>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {searchError && <Notice tone="error"><div className="search-retry">
        <div><b>We couldn’t load new routes.</b><p>{searchError}</p>
          {result && <small>Any routes below are from your previous successful search.</small>}</div>
        <Button icon="refresh" disabled={searching} onClick={() => void runSearch(() => search())}>Retry search</Button>
      </div></Notice>}
      {result?.warning && <Notice tone="amber">{result.warning}</Notice>}
      {planningMode==="search" && (result || searching) && <div className="results-layout" id="travel-results" aria-live="polite">
        <section>
          <div className="section-title">
            <div>
              <span className="eyebrow">{t("planner.findEyebrow")}</span>
              <h2>
                {result
                  ? t("planner.waysToGetThere", { n: result.journeys.length })
                  : t("planner.findingJourney")}
              </h2>
            </div>
            <small>
              {result?.journeys[0] &&
                dateLabel(result.journeys[0].departure, result.journeys[0].timezone)}
            </small>
          </div>
          <div className="sort-tabs" aria-label="Sort journeys">
            {[
              ["balanced", "planner.sort.balanced"],
              ["price", "planner.sort.price"],
              ["fastest", "planner.sort.fastest"],
              ["reliable", "planner.sort.reliable"],
            ].map(([value, labelKey]) => (
              <button
                key={value}
                disabled={searchInput.mode === "provider" && value === "price" && !result?.journeys.some(j => j.price.totalCents !== null)}
                title={value === "price" && searchInput.mode === "provider" ? "Requires complete fares; unknown prices are not zero." : undefined}
                className={searchInput.preferences.priority === value ? "active" : ""}
                aria-pressed={searchInput.preferences.priority === value}
                onClick={() => {
                  const next = {
                    ...searchInput,
                    preferences: { ...searchInput.preferences, priority: value },
                  };
                  setSearchInput(next);
                  void runSearch(() => search(next));
                }}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>
          {result?.dataMode === "illustrative" && (
            <div className="sample-note">
              <Icon name="info" size={14} /> {t("planner.sampleNote")}
            </div>
          )}
          <div className={searching ? "results-loading" : ""}>
            {result?.journeys.map((j, i) => (
              <JourneyCard
                key={j.id}
                journey={j}
                rank={i}
                selected={selected?.id === j.id}
                onSelect={() => setActive(j)}
              />
            ))}
          </div>
          {result && !result.journeys.length && (
            <Empty icon="search" title={t("planner.noRouteTitle")}>
              {result.reason}
            </Empty>
          )}
          {!!result?.excluded.length && (
            <details className="excluded">
              <summary>{t("planner.excludedCount", { n: result.excluded.length })}</summary>
              {result.excluded.map((r, i) => (
                <p key={i}>
                  <b>{r.name}</b> — {r.reason}
                </p>
              ))}
            </details>
          )}
        </section>
        <aside className="route-aside">
          {selected ? (
            <>
              <JourneyCover journey={selected} compact /><JourneyMap journey={selected} />
              <div className="selected-detail">
                <div className="section-title">
                  <h2>{t("planner.glanceTitle")}</h2>
                  <Icon name="route" />
                </div>
                <div className="detail-metrics">
                  <div>
                    <span>{duration(selected.durationMinutes)}</span>
                    <small>{t("planner.doorToDoor")}</small>
                  </div>
                  <div>
                    <span>{selected.transfers}</span>
                    <small>{t("planner.connections")}</small>
                  </div>
                  <div>
                    <span>{selected.reliability == null ? "—" : selected.reliability + "%"}</span>
                    <small>{selected.dataMode === "provider" ? "Reliability unavailable" : t("planner.sampleReliability")}</small>
                  </div>
                </div>
                <div className="mini-timeline">
                  {selected.legs.map((l) => (
                    <div key={l.id}>
                      <i className={`timeline-dot mode-${l.mode}`} />
                      <div>
                        <b>{l.service}</b>
                        <small>
                          {l.from} → {l.to}
                        </small>
                      </div>
                      <span>{time(l.departure, selected.timezone)}</span>
                    </div>
                  ))}
                </div>
                <div className="price-breakdown">
                  {selected.price.items.map((item) => (
                    <div key={item.label}>
                      <span>{item.label}</span>
                      <b>{money(item.cents, localeTag, t("planner.fareUnknown"))}</b>
                    </div>
                  ))}
                  <div className="price-total">
                    <span>{t("planner.doorToDoorTotal")}</span>
                    <b>{money(selected.price.totalCents, localeTag, t("planner.fareUnknown"))}</b>
                  </div>
                </div>
                <Toggle
                  label={t("planner.privateTrip")}
                  description={t("planner.privateTripDesc")}
                  checked={privateTrip}
                  onChange={setPrivateTrip}
                />
                <Button
                  kind="primary full"
                  onClick={() => void save()}
                  disabled={busy || searching || !!searchError}
                  icon="shield"
                >
                  {t("planner.saveAndFollow")}
                </Button>
                <p className="fine-print">{t("planner.savePlansTrip")}</p>
              </div>
            </>
          ) : (
            <div className="panel">
              <Empty title={t("planner.willAppearTitle")}>{t("planner.willAppearBody")}</Empty>
            </div>
          )}
        </aside>
      </div>}
      <div className="consumer-feature-row" hidden={planningMode==="ai"}><button type="button" onClick={()=>openAgent()}><Icon name="spark"/><span><b>Plan with AI</b><small>Tell us what matters to you.</small></span><Icon name="arrow"/></button><button type="button" onClick={()=>navigate("trips")}><Icon name="ticket"/><span><b>My trips</b><small>Keep your journeys together.</small></span><Icon name="arrow"/></button><button type="button" onClick={()=>navigate("journey")}><Icon name="shield"/><span><b>Travel with confidence</b><small>Follow a saved journey.</small></span><Icon name="arrow"/></button></div>
      <details className="concept-flight-disclosure"><summary>Compare flights separately</summary><ComparisonPlanner key={boot.user.id} /></details>
      <details className="consumer-service-status"><summary>Travel data & service availability</summary><ServiceStatus/></details>
      {review&&<Modal title="Review new trip" onClose={()=>setReview(null)}><ActionReview action={review} onApplied={()=>{setReview(null);navigate('journey');}}/></Modal>}
      {special === "airport" && (
        <AirportModal
          close={() => setSpecial(null)}
          apply={(deadline) => {
            update("deadline", deadline);
            preference("importance", "critical");
            setFilters(true);
            setSpecial(null);
            notify(t("planner.airportApplied"));
          }}
        />
      )}
      {special === "group" && <GroupModal close={() => setSpecial(null)} />}
    </>
  );
}
function AirportModal({ close, apply }: { close: () => void; apply: (d: string) => void }) {
  const { t } = useT();
  const [flight, setFlight] = useState(localInput(new Date(Date.now() + 86400000))),
    [international, setInternational] = useState(false),
    [bags, setBags] = useState(false),
    [terminal, setTerminal] = useState(20);
  const { busy, error, run } = useAsync();
  return (
    <Modal title={t("planner.airportTitle")} onClose={close}>
      <p>{t("planner.airportIntro")}</p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const d = await api<{ arrivalDeadline: string }>("/airport/deadline", "POST", {
              flightDeparture: new Date(flight).toISOString(),
              international,
              checkedBags: bags,
              terminalMinutes: terminal,
            });
            apply(d.arrivalDeadline);
          });
        }}
      >
        <Field label={t("planner.flightDepartureLabel")}>
          <input
            required
            type="datetime-local"
            value={flight}
            onChange={(e) => setFlight(e.target.value)}
          />
        </Field>
        <Field label={t("planner.terminalAllowanceLabel")}>
          <input
            type="number"
            min="0"
            max="180"
            value={terminal}
            onChange={(e) => setTerminal(+e.target.value)}
          />
        </Field>
        <Toggle
          label={t("planner.internationalFlight")}
          checked={international}
          onChange={setInternational}
        />
        <Toggle label={t("planner.checkingBaggage")} checked={bags} onChange={setBags} />
        <Notice>
          {t("planner.airportNotice", {
            minutes: international ? 180 : 120,
            baggage: bags ? t("planner.baggageExtra") : "",
          })}
        </Notice>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" kind="primary" disabled={busy}>
          {t("planner.applyDeadline")}
        </Button>
      </form>
    </Modal>
  );
}
function GroupModal({ close }: { close: () => void }) {
  const { boot, searchInput, setSearchInput, notify } = useApp();
  const { t } = useT();
  const [origins, setOrigins] = useState([searchInput.from, searchInput.from]);
  const [result, setResult] = useState<{ city: string; minutes: number; perPerson: number[] }[]>(
    [],
  );
  return (
    <Modal title={t("planner.groupTitle")} onClose={close}>
      <p>{t("planner.groupIntro")}</p>
      <div className="stack">
        {origins.map((v, i) => (
          <Field key={i} label={t("planner.travelerStartsIn", { n: i + 1 })}>
            <select
              value={v}
              onChange={(e) =>
                setOrigins((list) => list.map((x, n) => (n === i ? e.target.value : x)))
              }
            >
              {boot.cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        ))}
        <div className="button-row">
          <Button
            icon="plus"
            disabled={origins.length >= 6}
            onClick={() => setOrigins([...origins, searchInput.from])}
          >
            {t("planner.addTraveler")}
          </Button>
          <Button
            kind="primary"
            onClick={() => {
              const coordinates = origins.map((id) => boot.cities.find((c) => c.id === id)!);
              const estimates = boot.cities
                .map((c) => {
                  const perPerson = coordinates.map(
                    (o) =>
                      Math.round(
                        (Math.hypot(
                          (o.lat - c.lat) * 111,
                          (o.lon - c.lon) * 111 * Math.cos((c.lat * Math.PI) / 180),
                        ) /
                          45) *
                          60,
                      ) + 15,
                  );
                  return { city: c.id, minutes: Math.max(...perPerson), perPerson };
                })
                .sort((a, b) => a.minutes - b.minutes);
              setResult(estimates.slice(0, 3));
            }}
          >
            {t("planner.compareMeetingPoints")}
          </Button>
        </div>
        {result.map((r, i) => (
          <div className="option-card" key={r.city}>
            <div>
              <Badge>{i === 0 ? t("planner.shortestApproach") : t("planner.alternative")}</Badge>
              <h3>{boot.cities.find((c) => c.id === r.city)?.station}</h3>
              <p>
                {r.perPerson
                  .map((m, n) => t("planner.personEstimate", { n: n + 1, duration: duration(m) }))
                  .join(" · ")}
              </p>
            </div>
            <Button
              onClick={() => {
                setSearchInput((s) => ({ ...s, from: r.city, travelers: origins.length }));
                close();
                notify(t("planner.meetingApplied"));
              }}
            >
              {t("planner.useStation")}
            </Button>
          </div>
        ))}
      </div>
    </Modal>
  );
}
