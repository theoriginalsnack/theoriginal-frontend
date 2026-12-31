import { INDIA, project } from '../../data/indiaMap';
import type { TrackedShipment, TrackingSpot } from '../../data/tracking';
import { routePath, stageOf, viewFor, type Pt, type View } from '../../lib/trackingMap';

interface Mark { name: string; at: Pt; kind: 'from' | 'now' | 'to' | 'stop' }

const place = (v: View, [x, y]: Pt) => ({ left: `${((x - v.x) / v.w) * 100}%`, top: `${((y - v.y) / v.h) * 100}%` });
const near = (v: View, a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) < v.w * 0.02;

/** Name above or below the dot, away from the nearest other dot, and kept inside the frame. */
function labelSide(v: View, m: Mark, all: Mark[]) {
  const gap = (o: Mark) => Math.hypot(o.at[0] - m.at[0], o.at[1] - m.at[1]);
  const other = all.filter((o) => o !== m).sort((a, b) => gap(a) - gap(b))[0];
  const x = (m.at[0] - v.x) / v.w;
  return `${other && other.at[1] > m.at[1] ? 'is-above' : 'is-below'} ${x < 0.25 ? 'to-right' : x > 0.75 ? 'to-left' : ''}`;
}

/** Route from Palasa to the customer, through the places the courier reported. Never invents a position. */
export default function RouteMap({ origin, shipment }: { origin: TrackingSpot; shipment: TrackedShipment }) {
  const stage = stageOf(shipment.status);
  const arrived = stage >= 4;
  const from = project(origin.lat, origin.lng);
  const to = project(shipment.destination.lat!, shipment.destination.lng!);
  const stops = shipment.events.flatMap((e) => (e.location && e.lat !== null && e.lng !== null ? [{ name: e.location, at: project(e.lat, e.lng) }] : []));
  const last = stops.at(-1);
  const stopPts = stops.map((s) => s.at);

  const done = routePath([from, ...stopPts, ...(arrived ? [to] : [])]);
  const ahead = arrived ? '' : routePath([last?.at ?? from, to]);
  const view = viewFor([from, to, ...stopPts]);

  // "now" = the last place we really know. After shipping without a report, only the route is shown as moving.
  const marks: Mark[] = [{ name: origin.name, at: from, kind: stage < 2 && !last ? 'now' : 'from' }];
  for (const s of stops) {
    const kind = !arrived && s === last ? 'now' : 'stop';
    const same = marks.find((m) => near(view, m.at, s.at));
    if (same) {
      if (kind === 'now') same.kind = 'now';
    } else if (kind === 'now' || !near(view, s.at, to)) marks.push({ ...s, kind });
  }
  const atDoor = marks.find((m) => near(view, m.at, to));
  if (!atDoor) marks.push({ name: shipment.destination.name, at: to, kind: arrived ? 'now' : 'to' });
  else if (arrived) atDoor.kind = 'now';

  const states = INDIA.filter(
    ([name, x, y]) =>
      name && x > view.x + view.w * 0.1 && x < view.x + view.w * 0.9 && y > view.y + view.h * 0.05 && y < view.y + view.h * 0.95 &&
      marks.every((m) => Math.abs(m.at[0] - x) > view.w * 0.2 || Math.abs(m.at[1] - y) > view.h * 0.08),
  );

  return (
    <figure className="rm">
      <div className="rm-frame" role="img" aria-label={`Map from ${origin.name} to ${shipment.destination.name}`}>
        <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} aria-hidden="true">
          <g className="rm-land">{INDIA.map(([name, x, y, d]) => <path key={`${name}${x}${y}`} d={d} />)}</g>
          {ahead && <path d={ahead} className="rm-ahead" />}
          {done && <path d={done} className="rm-done" />}
          {stage >= 2 && ahead && (
            <circle r={view.w * 0.007} className="rm-moving">
              <animateMotion dur="5s" repeatCount="indefinite" path={ahead} />
            </circle>
          )}
        </svg>
        {states.map(([name, x, y]) => <span key={name} className="rm-state" style={place(view, [x, y])}>{name}</span>)}
        {marks.map((m) => (
          <span key={m.name + m.kind} className={`rm-mark is-${m.kind} ${labelSide(view, m, marks)}`} style={place(view, m.at)}>
            <i /><b>{m.name}</b>
          </span>
        ))}
      </div>
      <figcaption>
        Places are approximate, and the line is not the exact road. Map:{' '}
        <a href="https://github.com/datameet/maps" target="_blank" rel="noopener noreferrer">DataMeet</a>,{' '}
        <a href="https://www.geonames.org" target="_blank" rel="noopener noreferrer">GeoNames</a> (CC BY 4.0).
      </figcaption>
    </figure>
  );
}
