"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type ForceLink,
  type Simulation,
} from "d3-force";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  clipLabel,
  generateExpansion,
  generateMemePlan,
  stageRank,
  STAGE_META,
  type MemeLink,
  type MemeNode,
  type MemeStage,
} from "@/lib/meme-engine";

type MemeMachineProps = {
  githubUrl: string;
};

const STAGE_SEQUENCE: MemeStage[] = [
  "signal",
  "genesis",
  "mutation",
  "spread",
  "final",
];

const STAGE_COLORS: Record<MemeStage, string> = {
  signal: "#7c3aed",
  genesis: "#f97316",
  mutation: "#06b6d4",
  spread: "#22c55e",
  final: "#f43f5e",
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const nodeRadius = (node: MemeNode) =>
  clamp(13 + node.virality * 0.14 + node.depth * 1.6, 14, 36);

export function MemeMachine({ githubUrl }: MemeMachineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timeoutsRef = useRef<number[]>([]);
  const simulationRef = useRef<Simulation<MemeNode, MemeLink> | null>(null);

  const [signalInput, setSignalInput] = useState("");
  const [currentSignal, setCurrentSignal] = useState("algorithmic weather report");
  const [activeStage, setActiveStage] = useState<MemeStage>("signal");
  const [graph, setGraph] = useState<{ nodes: MemeNode[]; links: MemeLink[] }>({
    nodes: [],
    links: [],
  });
  const [isRunning, setIsRunning] = useState(false);
  const [finalNodeId, setFinalNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [viewport, setViewport] = useState({ width: 1200, height: 760 });
  const [, setTick] = useState(0);

  const clearSchedule = useCallback(() => {
    for (const timer of timeoutsRef.current) {
      window.clearTimeout(timer);
    }
    timeoutsRef.current = [];
  }, []);

  const appendGraph = useCallback((incomingNodes: MemeNode[], incomingLinks: MemeLink[]) => {
    if (!incomingNodes.length && !incomingLinks.length) {
      return;
    }

    setGraph((previous) => {
      const existingNodeIds = new Set(previous.nodes.map((node) => node.id));
      const existingLinkIds = new Set(previous.links.map((link) => link.id));

      const nextNodes = [...previous.nodes];
      const nextLinks = [...previous.links];

      for (const node of incomingNodes) {
        if (!existingNodeIds.has(node.id)) {
          nextNodes.push({ ...node });
        }
      }

      for (const link of incomingLinks) {
        if (!existingLinkIds.has(link.id)) {
          nextLinks.push({ ...link });
        }
      }

      return {
        nodes: nextNodes,
        links: nextLinks,
      };
    });
  }, []);

  const launchMachine = useCallback(
    (rawSignal: string) => {
      const signal = rawSignal.trim() || "accidental prophecy in lowercase";

      clearSchedule();
      setCurrentSignal(signal);
      setActiveStage("signal");
      setFinalNodeId(null);
      setHoveredNodeId(null);
      setIsRunning(true);
      setGraph({ nodes: [], links: [] });

      const plan = generateMemePlan(signal, {
        width: viewport.width,
        height: viewport.height,
        timeSeed: Date.now(),
      });

      for (const event of plan.events) {
        const timer = window.setTimeout(() => {
          appendGraph(event.nodes, event.links);
          setActiveStage((previous) =>
            stageRank(event.stage) > stageRank(previous) ? event.stage : previous,
          );

          if (event.stage === "final") {
            setFinalNodeId(event.nodes[0]?.id ?? null);
          }
        }, event.at);

        timeoutsRef.current.push(timer);
      }

      const lastEventAt = plan.events[plan.events.length - 1]?.at ?? 0;
      const completionTimer = window.setTimeout(() => {
        setIsRunning(false);
      }, lastEventAt + 600);

      timeoutsRef.current.push(completionTimer);
    },
    [appendGraph, clearSchedule, viewport.height, viewport.width],
  );

  const onSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      launchMachine(signalInput || currentSignal);
    },
    [currentSignal, launchMachine, signalInput],
  );

  const onExpandNode = useCallback(
    (node: MemeNode) => {
      const expansion = generateExpansion(node, {
        existingNodeIds: new Set(graph.nodes.map((item) => item.id)),
        width: viewport.width,
        height: viewport.height,
        timeSeed: Date.now(),
      });

      appendGraph(expansion.nodes, expansion.links);
      setActiveStage((previous) =>
        stageRank(expansion.stage) > stageRank(previous) ? expansion.stage : previous,
      );

      if (expansion.stage === "final" && expansion.nodes[0]) {
        setFinalNodeId(expansion.nodes[0].id);
      }
    },
    [appendGraph, graph.nodes, viewport.height, viewport.width],
  );

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      setViewport({
        width: Math.max(720, entry.contentRect.width),
        height: Math.max(520, entry.contentRect.height),
      });
    });

    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const simulation = forceSimulation<MemeNode>([])
      .force("charge", forceManyBody<MemeNode>().strength(-210))
      .force(
        "link",
        forceLink<MemeNode, MemeLink>([])
          .id((d) => d.id)
          .distance((link) => clamp(190 - link.weight, 70, 170))
          .strength(0.22),
      )
      .force("x", forceX<MemeNode>(0).strength(0.03))
      .force("y", forceY<MemeNode>(0).strength(0.03))
      .force("collision", forceCollide<MemeNode>().radius((node) => nodeRadius(node) + 8).strength(0.95))
      .velocityDecay(0.36)
      .alphaDecay(0.04);

    simulation.on("tick", () => {
      setTick((value) => (value + 1) % 1000000);
    });

    simulationRef.current = simulation as Simulation<MemeNode, MemeLink>;

    return () => {
      simulation.stop();
    };
  }, []);

  useEffect(() => {
    const simulation = simulationRef.current;
    if (!simulation) {
      return;
    }

    (simulation.force("x") as ReturnType<typeof forceX<MemeNode>>).x(viewport.width / 2);
    (simulation.force("y") as ReturnType<typeof forceY<MemeNode>>).y(viewport.height / 2);

    simulation.alpha(0.45).restart();
  }, [viewport.height, viewport.width]);

  useEffect(() => {
    const simulation = simulationRef.current;
    if (!simulation) {
      return;
    }

    simulation.nodes(graph.nodes);

    const linkForce = simulation.force("link") as ForceLink<MemeNode, MemeLink>;
    linkForce.links(graph.links);

    simulation.alpha(0.9).restart();
  }, [graph.links, graph.nodes]);

  useEffect(() => clearSchedule, [clearSchedule]);

  const nodeById = useMemo(
    () =>
      new Map(
        graph.nodes.map((node) => {
          return [node.id, node];
        }),
      ),
    [graph.nodes],
  );

  const hoveredNode = hoveredNodeId ? nodeById.get(hoveredNodeId) ?? null : null;
  const activeMeta = STAGE_META[activeStage];

  const previewX = clamp(cursor.x + 24, 16, viewport.width - 320);
  const previewY = clamp(cursor.y + 24, 16, viewport.height - 210);

  return (
    <main className="relative h-screen w-full overflow-hidden bg-[#060608] text-zinc-100">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(124,58,237,0.15),transparent_36%),radial-gradient(circle_at_80%_20%,rgba(6,182,212,0.12),transparent_34%),radial-gradient(circle_at_50%_80%,rgba(244,63,94,0.12),transparent_38%)]" />
      <div className="scanlines pointer-events-none absolute inset-0 opacity-40" />
      <div className="noise-layer pointer-events-none absolute inset-0" />

      <div className="relative z-20 flex h-full flex-col">
        <header className="px-5 pt-6 pb-3 md:px-8">
          <div className="mx-auto w-full max-w-6xl">
            <p className="system-kicker text-[10px] tracking-[0.32em] text-zinc-400/90 uppercase">
              internet meme machine
            </p>
            <h1
              className="glitch-title mt-2 text-3xl leading-none font-semibold tracking-tight text-zinc-50 md:text-5xl"
              data-text="Internet Meme Machine"
            >
              Internet Meme Machine
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-zinc-300/90 md:text-base">
              “The internet doesn’t share memes. It produces them.”
            </p>

            <form
              onSubmit={onSubmit}
              className="mt-5 flex w-full max-w-3xl flex-col gap-2 sm:flex-row sm:items-center"
            >
              <label htmlFor="signal-input" className="sr-only">
                Enter a signal.
              </label>
              <input
                id="signal-input"
                value={signalInput}
                onChange={(event) => setSignalInput(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="Enter a signal."
                className="w-full rounded-md border border-zinc-700/80 bg-zinc-950/90 px-4 py-3 text-base text-zinc-100 outline-none transition focus:border-violet-400/70 focus:ring-2 focus:ring-violet-500/40"
              />
              <button
                type="submit"
                className="inline-flex h-12 min-w-40 items-center justify-center rounded-md border border-violet-400/50 bg-violet-500/10 px-5 text-sm font-medium tracking-[0.04em] text-violet-100 uppercase transition hover:border-violet-300 hover:bg-violet-500/20"
              >
                {isRunning ? "Re-seed" : "Activate"}
              </button>
            </form>
          </div>
        </header>

        <div
          ref={containerRef}
          className="relative flex-1"
          onMouseMove={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            setCursor({ x: event.clientX - bounds.left, y: event.clientY - bounds.top });
          }}
        >
          {graph.nodes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-8">
              <div className="rounded-md border border-zinc-800/80 bg-zinc-950/65 px-4 py-3 text-center text-xs tracking-[0.14em] text-zinc-400 uppercase backdrop-blur">
                Enter a signal to start the machine.
              </div>
            </div>
          )}

          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {graph.links.map((link, index) => {
              const source =
                typeof link.source === "string" ? nodeById.get(link.source) : link.source;
              const target =
                typeof link.target === "string" ? nodeById.get(link.target) : link.target;

              if (!source || !target) {
                return null;
              }

              const stageColor = STAGE_COLORS[link.stage];

              return (
                <line
                  key={link.id}
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={stageColor}
                  strokeWidth={1 + link.weight * 0.014}
                  strokeOpacity={0.24}
                  className="flow-link"
                  style={{ animationDelay: `${(index * 47) % 1200}ms` }}
                />
              );
            })}
          </svg>

          <AnimatePresence>
            {graph.nodes.map((node) => {
              const x = Number.isFinite(node.x) ? node.x : viewport.width / 2;
              const y = Number.isFinite(node.y) ? node.y : viewport.height / 2;
              const radius = nodeRadius(node);
              const isFinal = node.id === finalNodeId;
              const isHovered = node.id === hoveredNodeId;
              const color = STAGE_COLORS[node.stage];

              return (
                <motion.div
                  key={node.id}
                  className="absolute"
                  initial={{ opacity: 0, scale: 0.4, filter: "blur(10px)" }}
                  animate={{
                    opacity: 1,
                    scale: isFinal ? 1.16 : isHovered ? 1.07 : 1,
                    filter: "blur(0px)",
                  }}
                  exit={{ opacity: 0, scale: 0.65 }}
                  transition={{ type: "spring", damping: 18, stiffness: 230, mass: 0.75 }}
                  style={{ left: x, top: y }}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId((value) => (value === node.id ? null : value))}
                    onClick={() => onExpandNode(node)}
                    className="group relative -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{
                      width: radius * 2,
                      height: radius * 2,
                      border: `1px solid ${color}`,
                      background: `radial-gradient(circle at 25% 20%, ${color}66, #050505 74%)`,
                      boxShadow: isFinal
                        ? `0 0 34px ${color}99, 0 0 74px ${color}44`
                        : `0 0 14px ${color}66`,
                    }}
                  >
                    <span
                      className="absolute inset-[24%] rounded-full bg-white/10 transition group-hover:scale-110"
                      style={{ boxShadow: `inset 0 0 12px ${color}55` }}
                    />
                    <span className="absolute inset-0 rounded-full animate-pulse opacity-30" />
                  </button>

                  {(node.stage === "signal" || isHovered || isFinal) && (
                    <p className="pointer-events-none absolute top-[calc(100%+10px)] left-1/2 w-48 -translate-x-1/2 text-center text-[10px] tracking-[0.12em] text-zinc-300/90 uppercase">
                      {clipLabel(node.label, 60)}
                    </p>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          <AnimatePresence>
            {hoveredNode && (
              <motion.aside
                key="hover-preview"
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-none absolute z-40 w-[300px] rounded-md border border-zinc-700/90 bg-zinc-950/95 p-4 text-xs shadow-2xl backdrop-blur"
                style={{ left: previewX, top: previewY }}
              >
                <p className="text-[10px] tracking-[0.18em] text-zinc-400 uppercase">
                  {STAGE_META[hoveredNode.stage].title}
                </p>
                <p className="mt-2 text-sm leading-snug text-zinc-100">
                  {clipLabel(hoveredNode.label, 220)}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-[10px] text-zinc-300 uppercase">
                  <span className="rounded bg-zinc-800/60 px-2 py-1">{hoveredNode.format}</span>
                  <span className="rounded bg-zinc-800/60 px-2 py-1">{hoveredNode.tone}</span>
                  <span className="rounded bg-zinc-800/60 px-2 py-1">viral {hoveredNode.virality}%</span>
                </div>
                <p className="mt-3 text-[10px] leading-relaxed text-zinc-400">
                  Click to force another mutation branch.
                </p>
              </motion.aside>
            )}
          </AnimatePresence>

          <aside className="pointer-events-none absolute top-4 right-4 z-30 hidden w-72 rounded-md border border-zinc-700/80 bg-zinc-950/75 p-4 backdrop-blur lg:block">
            <p className="text-[10px] tracking-[0.22em] text-zinc-400 uppercase">machine status</p>
            <p className="mt-2 text-sm text-zinc-200">{activeMeta.title}</p>
            <p className="text-xs text-zinc-400">{activeMeta.subtitle}</p>

            <ul className="mt-4 space-y-2">
              {STAGE_SEQUENCE.map((stage) => {
                const reached = stageRank(stage) <= stageRank(activeStage);
                const stageColor = STAGE_COLORS[stage];

                return (
                  <li key={stage} className="flex items-center gap-3 text-xs">
                    <span
                      className="block h-2.5 w-2.5 rounded-full"
                      style={{
                        background: reached ? stageColor : "#3f3f46",
                        boxShadow: reached ? `0 0 14px ${stageColor}` : "none",
                      }}
                    />
                    <span className={reached ? "text-zinc-200" : "text-zinc-500"}>
                      {STAGE_META[stage].title}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 grid grid-cols-2 gap-2 text-[10px] text-zinc-400 uppercase">
              <span className="rounded bg-zinc-900/70 px-2 py-1">nodes {graph.nodes.length}</span>
              <span className="rounded bg-zinc-900/70 px-2 py-1">edges {graph.links.length}</span>
            </div>
          </aside>

          <footer className="absolute bottom-4 left-4 z-30 flex items-center gap-3 text-[10px] tracking-[0.18em] text-zinc-400 uppercase">
            <span className={isRunning ? "status-dot" : "status-dot status-dot-idle"} />
            <span>{isRunning ? "Machine evolving" : "Machine idle"}</span>
            <span className="text-zinc-500">signal: {clipLabel(currentSignal, 42)}</span>
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              className="pointer-events-auto text-zinc-300 underline decoration-dotted underline-offset-3 hover:text-white"
            >
              GitHub
            </a>
          </footer>
        </div>
      </div>
    </main>
  );
}
