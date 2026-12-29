"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { AGAR, drawPlate, type Loop } from "@/lib/draw-plate";
import {
  PASSES,
  canFlame,
  canIncubate,
  countAlone,
  drag,
  flame,
  hasPickedUp,
  incubate,
  newPlate,
  pathFor,
  stepsBetween,
  textbookPath,
  type Plate,
} from "@/lib/streak";
import { Button } from "./button";
import { useReady } from "./use-ready";

type Point = { x: number; y: number };

const GROW_MS = 2200;
const CIRCLE_MS = 900;
const FLAME_MS = 800;
/** Points of the textbook streak drawn in a millisecond, whatever the screen's frame rate. */
const PACE = 0.24;
/** A second click this soon and this near is half of a double-click, not a press on the button that just moved there. */
const AGAIN = { ms: 500, px: 9 };
/** A streak this much of the textbook one is long enough to thin the cells. */
const ENOUGH = 0.6;

export function StreakPlate() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  /** Null while the sample picture is showing. */
  const [plate, setPlate] = useState<Plate | null>(null);
  /** The page is drawing the streak, so the visitor's hand waits. */
  const [busy, setBusy] = useState(false);
  /** The count waits until there is something to count. */
  const [growing, setGrowing] = useState(false);
  const [hint, setHint] = useState("");
  const ready = useReady();
  const pressed = useRef({ x: 0, y: 0, at: -Infinity });

  // What the next frame draws. Kept out of React so a drag costs no renders.
  const live = useRef({
    plate: null as Plate | null,
    growth: 1,
    circled: 0,
    loop: null as Loop | null,
    last: null as Point | null,
    /** The finger or mouse that is drawing. Any other one is ignored until it lifts. */
    pointer: null as number | null,
    /** Where to streak next, shown as dots until the loop touches the agar. */
    guide: null as Point[] | null,
    run: 0,
    queued: false,
  });

  const paint = useCallback(() => {
    if (live.current.queued) return;
    live.current.queued = true;
    requestAnimationFrame(() => {
      live.current.queued = false;
      const canvas = canvasRef.current;
      const { plate, growth, circled, loop, guide } = live.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx || !plate) return;
      drawPlate(ctx, canvas.width, {
        plate,
        growth,
        circled,
        loop,
        guide: (!plate.touched && guide) || undefined,
      });
    });
  }, []);

  const show = useCallback(
    (next: Plate | null) => {
      live.current.plate = next;
      live.current.guide = next?.phase === "streaking" && !next.touched ? pathFor(next) : null;
      setPlate(next);
      setHint("");
      paint();
    },
    [paint],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const watcher = new ResizeObserver(([entry]) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      const size = Math.min(1600, Math.round(entry.contentRect.width * ratio));
      if (size && canvas.width !== size) canvas.width = canvas.height = size;
      paint();
    });
    watcher.observe(canvas);
    const state = live.current;
    return () => {
      watcher.disconnect();
      state.run++;
    };
  }, [paint]);

  /** Runs `step` once a frame until it returns false or another run starts. */
  const animate = useCallback((step: (elapsed: number) => boolean) => {
    const run = ++live.current.run;
    return new Promise<boolean>((done) => {
      let start = 0;
      const frame = (now: number) => {
        if (run !== live.current.run) return done(false);
        start ||= now;
        if (step(now - start)) requestAnimationFrame(frame);
        else done(true);
      };
      requestAnimationFrame(frame);
    });
  }, []);

  const start = () => {
    live.current.run++;
    live.current.loop = null;
    live.current.last = live.current.pointer = null;
    live.current.growth = 0;
    live.current.circled = 0;
    const fresh = newPlate(Math.floor(Math.random() * 2 ** 32));
    // Drawn at once, so what is measured below has the new buttons in it.
    flushSync(() => {
      setGrowing(false);
      show(fresh);
    });
    // On a phone the button can be pressed with half the plate off the screen.
    // Where the plate and its buttons do not fit together, the plate comes first.
    const frame = frameRef.current;
    const fits = frame && frame.offsetHeight <= window.innerHeight;
    (fits ? frame : canvasRef.current)?.scrollIntoView({
      block: fits ? "nearest" : "start",
      behavior: calm() ? "auto" : "smooth",
    });
    return fresh;
  };

  const putBack = () => {
    live.current.run++;
    setBusy(false);
    show(null);
  };

  /** Draw this pass, fitted to the streaks already on the plate. */
  const streakForThem = async (from: Plate) => {
    let next = from;
    setHint("");
    const path = pathFor(from);
    if (!path) {
      setHint(`Streak ${from.pass} of ${PASSES}. I see no clear path on from your last streak. Carry on by hand, incubate now, or stop and start again.`);
      return next;
    }
    const place = (point: Point) => {
      next = drag(next, point.x, point.y);
      live.current.loop = { ...point, loaded: next.load > 0, heat: 0 };
    };
    if (calm()) {
      path.forEach(place);
    } else {
      let at = 0;
      const finished = await animate((elapsed) => {
        const to = Math.ceil(elapsed * PACE);
        path.slice(at, to).forEach(place);
        at = to;
        live.current.plate = next;
        paint();
        return at < path.length;
      });
      if (!finished) return null;
    }
    live.current.loop = null;
    show(next);
    return next;
  };

  const flameLoop = async (from: Plate) => {
    const next = flame(from);
    live.current.last = live.current.pointer = null;
    show(next);
    if (calm()) return next;
    // Only a picture. The visitor may already be drawing, so it never touches the plate,
    // and it ends as soon as the hand has the loop.
    const { x, y } = live.current.loop ?? { x: 0.5, y: 0.2 };
    let glowing: Loop = { x, y, loaded: false, heat: 0 };
    live.current.loop = glowing;
    const finished = await animate((elapsed) => {
      if (live.current.loop !== glowing) return false;
      // Up fast, then a slower cooling.
      const t = Math.min(1, elapsed / FLAME_MS);
      glowing = { ...glowing, heat: t < 0.3 ? t / 0.3 : (1 - t) / 0.7 };
      live.current.loop = t < 1 ? glowing : null;
      paint();
      return t < 1;
    });
    return finished ? next : null;
  };

  const growColonies = async (from: Plate) => {
    const next = incubate(from);
    live.current.loop = null;
    live.current.growth = live.current.circled = calm() ? 1 : 0;
    show(next);
    if (calm()) return;
    setGrowing(true);
    const grown = await animate((elapsed) => {
      live.current.growth = Math.min(1, elapsed / GROW_MS);
      paint();
      return elapsed < GROW_MS;
    });
    if (!grown) return;
    setGrowing(false);
    await animate((elapsed) => {
      live.current.circled = Math.min(1, elapsed / CIRCLE_MS);
      paint();
      return elapsed < CIRCLE_MS;
    });
  };

  const showMe = async () => {
    setBusy(true);
    let next: Plate | null = start();
    statusRef.current?.focus({ preventScroll: true });
    while (next) {
      next = await streakForThem(next);
      if (!next) return;
      if (next.pass === PASSES) break;
      next = await flameLoop(next);
    }
    if (!next) return;
    setBusy(false);
    await growColonies(next);
  };

  /**
   * Where the pointer has been since the last event, in plate units. A browser sends one
   * move a frame, and without the points it merged a quick zigzag would lose its corners.
   */
  const trail = (event: PointerEvent<HTMLCanvasElement>): Point[] => {
    const box = event.currentTarget.getBoundingClientRect();
    const unit = (box.width / 2) * AGAR;
    const merged = event.nativeEvent.getCoalescedEvents?.() ?? [];
    return (merged.length ? merged : [event]).map(({ clientX, clientY }) => ({
      x: (clientX - box.left - box.width / 2) / unit,
      y: (clientY - box.top - box.height / 2) / unit,
    }));
  };

  const onDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const state = live.current;
    if (busy || state.plate?.phase !== "streaking" || !event.isPrimary || state.pointer !== null) return;
    state.pointer = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    const [here] = trail(event).slice(-1);
    live.current.last = here;
    touch([here]);
  };

  const onMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const state = live.current;
    if (busy || state.plate?.phase !== "streaking" || !event.isPrimary) return;
    if (state.pointer !== null && state.pointer !== event.pointerId) return;
    const points = trail(event);
    if (state.last) {
      const steps: Point[] = [];
      for (const point of points) {
        steps.push(...stepsBetween(state.last, point));
        state.last = steps.at(-1) ?? state.last;
      }
      if (steps.length) touch(steps);
    }
    state.loop = { ...points[points.length - 1], loaded: state.plate.load > 0, heat: 0 };
    paint();
  };

  const onUp = (event: PointerEvent<HTMLCanvasElement>) => {
    if (live.current.pointer !== null && live.current.pointer !== event.pointerId) return;
    live.current.last = live.current.pointer = null;
    if (event.pointerType !== "mouse") live.current.loop = null;
    paint();
  };

  const touch = (points: Point[]) => {
    const before = live.current.plate;
    if (!before) return;
    const next = points.reduce((now, point) => drag(now, point.x, point.y), before);
    live.current.plate = next;
    // React only needs to know when a button or the prompt changes.
    if (
      next.touched !== before.touched ||
      longEnough(next) !== longEnough(before) ||
      hasPickedUp(next) !== hasPickedUp(before) ||
      canIncubate(next) !== canIncubate(before)
    ) {
      setPlate(next);
      setHint("");
    }
    paint();
  };

  const streaking = plate?.phase === "streaking";
  const now = () => live.current.plate!;
  const keepFocus = () => statusRef.current?.focus({ preventScroll: true });

  return (
    <div ref={frameRef} className="mx-auto w-full scroll-my-3 sideways:grid sideways:max-w-none sideways:grid-cols-[min(100svh-1.5rem,50%)_minmax(0,1fr)] sideways:items-center sideways:gap-5 max-w-[max(20rem,min(46rem,78svh))] lg:max-w-[max(20rem,min(46rem,calc(100svh-15rem)))]">
      <div className="relative aspect-square rounded-full shadow-[0_1.5rem_3rem_-1rem_rgb(60_20_28/0.45)]">
        {/* The sample is two pictures, so it is there before any script runs. */}
        {/* eslint-disable @next/next/no-img-element */}
        <div className={plate ? "invisible" : undefined}>
          <img
            src="/plate-empty.webp"
            alt="A blood agar plate streaked in four turns. The first streak is thick with colonies. By the last, a few stand alone."
            width={1400}
            height={1400}
            fetchPriority="high"
            className="absolute inset-0 size-full"
          />
          <img
            src="/plate-grown.webp"
            alt=""
            width={1400}
            height={1400}
            className="sample-growth absolute inset-0 size-full"
          />
        </div>
        {/* eslint-enable @next/next/no-img-element */}
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={
            plate?.phase === "grown" ? "Your plate, grown." : "Your plate. Drag across it to streak."
          }
          aria-hidden={!plate}
          data-phase={growing ? "growing" : (plate?.phase ?? "sample")}
          className={`absolute inset-0 size-full scroll-mt-3 rounded-full select-none ${plate ? "" : "invisible"} ${
            streaking && !busy ? "touch-none pointer-fine:cursor-none" : ""
          }`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={() => {
            if (live.current.pointer !== null || busy) return;
            live.current.loop = null;
            paint();
          }}
        />
      </div>

      <div
        className="mt-6 sideways:mt-0"
        // A double-click on a button that goes away would select the words beside it.
        onMouseDown={(event) => event.detail > 1 && event.preventDefault()}
        onClickCapture={(event) => {
          // A key press has no place on the screen, and focus moves away after one.
          if (!event.detail) return;
          const { x, y, at } = pressed.current;
          const near = Math.hypot(event.clientX - x, event.clientY - y) < AGAIN.px;
          if (near && event.timeStamp - at < AGAIN.ms) event.stopPropagation();
          else pressed.current = { x: event.clientX, y: event.clientY, at: event.timeStamp };
        }}
      >
        <p
          ref={statusRef}
          role="status"
          tabIndex={-1}
          className="min-h-[4.8em] max-w-[56ch] outline-none max-[22.5rem]:min-h-[6.4em] sm:min-h-[3.2em] sideways:min-h-0 sideways:text-label"
        >
          {growing
            ? "Incubating. Each cell left on the agar is dividing into a colony."
            : (plate?.phase !== "grown" && hint) || describe(plate, busy)}
        </p>
        <noscript>
          <p className="label mt-2 text-quiet">Streaking the plate yourself needs JavaScript.</p>
        </noscript>
        <div className={`${ready ? "" : "invisible"} mt-4 flex min-h-12 flex-wrap gap-3 sideways:mt-3 sideways:gap-2 sideways:[&_button]:min-h-11 sideways:[&_button]:px-2.5`}>
          {/* Nothing to press while it grows. */}
          {!streaking && !busy && !growing && (
            <>
              <Button
                kind="ink"
                onClick={() => {
                  start();
                  keepFocus();
                }}
              >
                {plate ? "Streak another plate" : "Streak it yourself"}
              </Button>
              <Button kind="line" onClick={showMe}>
                Show me how
              </Button>
            </>
          )}
          {streaking && !busy && (
            <>
              {plate.pass < PASSES && (
                <Button
                  aria-disabled={!canFlame(plate)}
                  onClick={() => {
                    if (!canFlame(now())) return setHint(`Streak ${plate.pass} of ${PASSES}. Drag across the agar first, then flame the loop.`);
                    keepFocus();
                    void flameLoop(now());
                  }}
                >
                  Flame the loop
                </Button>
              )}
              <Button
                kind={plate.pass < PASSES ? "line" : "solid"}
                aria-disabled={!canIncubate(plate)}
                onClick={() => {
                  if (!canIncubate(now())) return setHint(`Streak ${plate.pass} of ${PASSES}. Drag across the agar first, then incubate.`);
                  keepFocus();
                  void growColonies(now());
                }}
              >
                Incubate
              </Button>
              <Button
                kind="line"
                onClick={async () => {
                  keepFocus();
                  setBusy(true);
                  if (await streakForThem(now())) setBusy(false);
                }}
              >
                Do this streak for me
              </Button>
            </>
          )}
          {(streaking || busy) && (
            <Button kind="line" onClick={putBack}>
              Stop
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Every mark in a pass is one step of the loop, so marks count length. */
const longEnough = ({ marks, pass }: Plate) =>
  marks.filter((mark) => mark.pass === pass).length >= textbookPath(pass).length * ENOUGH;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function describe(plate: Plate | null, busy: boolean) {
  if (!plate) {
    return "This is a streak plate. Drag a loop of bacteria across the agar. The cells thin out until single colonies stand apart.";
  }
  if (plate.phase === "grown") {
    if (!plate.colonies.length) {
      return "Nothing grew. Every cell was picked up and burned in the flame. Start with a longer first streak.";
    }
    const alone = countAlone(plate);
    const total = plate.colonies.length.toLocaleString("en");
    const count = `${total} ${plate.colonies.length === 1 ? "colony" : "colonies"} grew, and ${alone || "none"} ${alone === 1 ? "stands" : "stand"} alone.`;
    if (!alone) {
      return `${count} Flame the loop between streaks, and cross the last one only a few times.`;
    }
    return alone === 1
      ? `${count} The circled one grew from one cell here: a pure culture.`
      : `${count} Each circled one grew from one cell here: a pure culture.`;
  }
  const step = `Streak ${plate.pass} of ${PASSES}.`;
  if (busy) {
    return plate.pass === 1
      ? `${step} The loop is loaded, so this one is crowded.`
      : `${step} The loop was flamed clean. It picks up only what it crosses.`;
  }
  if (longEnough(plate) && !hasPickedUp(plate)) {
    return `${step} The loop has picked up no cells, so nothing will grow here. Cross your last streak.`;
  }
  if (longEnough(plate)) {
    return plate.pass < PASSES
      ? `${step} That is long enough. Flame the loop.`
      : `${step} That is long enough. Incubate the plate.`;
  }
  if (plate.touched) {
    return plate.pass < PASSES
      ? `${step} Keep going until the zigzag is long enough. Then flame the loop.`
      : `${step} Keep going into the middle of the plate. Then incubate.`;
  }
  if (plate.pass === 1) return `${step} Drag back and forth along one edge of the plate. Then flame the loop.`;
  if (plate.pass < PASSES) {
    return `${step} The loop is clean. Cross the end of your last streak a few times, then carry on into clear agar.`;
  }
  return `${step} Cross the last streak a few times, then zigzag into the middle. Keep clear of the first streak.`;
}
