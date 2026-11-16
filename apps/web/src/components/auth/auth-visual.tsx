"use client";

import { motion, useReducedMotion } from "motion/react";
import { AnimatedNumber } from "@/components/marketing/animated-number";
import { marketingSampleData } from "@/components/marketing/sample-data";
import styles from "./auth.module.css";

const ease = [0.22, 1, 0.36, 1] as const;
const series = marketingSampleData.overview.visitorSeries;
const width = 560;
const height = 150;
const padX = 14;
const top = 14;
const bottom = 128;
const max = Math.max(...series);
const min = Math.min(...series) * 0.8;
const points = series.map((value, index) => ({
  x: padX + (index / (series.length - 1)) * (width - padX * 2),
  y: bottom - ((value - min) / (max - min)) * (bottom - top),
}));
const line = points
  .map((point, index) => {
    if (index === 0) return `M ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    const previous = points[index - 1];
    if (!previous) return "";
    const midX = (previous.x + point.x) / 2;
    return `C ${midX.toFixed(1)} ${previous.y.toFixed(1)} ${midX.toFixed(1)} ${point.y.toFixed(1)} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
  })
  .join(" ");
const lastPoint = points[points.length - 1] ?? { x: width - padX, y: top };
const area = `${line} L ${lastPoint.x} ${bottom} L ${padX} ${bottom} Z`;

const sources = marketingSampleData.revenueBySource.slice(0, 4);
const topVisitors = sources[0]?.visitors ?? 1;

export function AuthVisual() {
  const reduce = useReducedMotion() === true;
  const item = (index: number) => ({
    initial: reduce ? false : ({ opacity: 0, y: 12 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduce ? 0 : 0.5, delay: reduce ? 0 : 0.1 + index * 0.04, ease },
  });

  return (
    <aside className={styles.visual} aria-label="Revtrail product preview">
      <motion.div className={styles.pitch} {...item(0)}>
        <span className={styles.pitchKicker}>
          <span className={styles.liveDot} aria-hidden="true" />
          Live revenue attribution
        </span>
        <h2>See which links bring paying customers.</h2>
        <p>
          Follow every visit through to revenue, without cookies. Ask your coding agent what to do
          next.
        </p>
      </motion.div>

      <motion.div className={styles.mock} {...item(2)}>
        <div className={styles.mockInner}>
          <div className={styles.mockHead}>
            <span className={styles.mockTitle}>
              Overview
              <span className={styles.pill}>
                <span className={styles.liveDot} aria-hidden="true" />
                31 online
              </span>
            </span>
            <span className={styles.range}>Last 14 days</span>
          </div>

          <div className={styles.kpis}>
            <div className={styles.kpi}>
              <div className={styles.kpiLabel}>Visitors</div>
              <div className={styles.kpiBody}>
                <span className={styles.kpiValue}>
                  <AnimatedNumber value={marketingSampleData.overview.visitors} />
                </span>
                <span className={styles.delta}>+12.8%</span>
              </div>
            </div>
            <div className={styles.kpi}>
              <div className={styles.kpiLabel}>Page views</div>
              <div className={styles.kpiBody}>
                <span className={styles.kpiValue}>
                  <AnimatedNumber value={marketingSampleData.overview.pageviews} />
                </span>
                <span className={styles.delta}>+9.4%</span>
              </div>
            </div>
            <div className={styles.kpi}>
              <div className={styles.kpiLabel}>Revenue</div>
              <div className={styles.kpiBody}>
                <span className={styles.kpiValue}>
                  <AnimatedNumber value={18_940} prefix="$" />
                </span>
                <span className={styles.delta}>+18.4%</span>
              </div>
            </div>
          </div>

          <div className={styles.chart}>
            <div className={styles.chartLabel}>
              <span className={styles.chartDot} aria-hidden="true" />
              Visitors
            </div>
            <div className={styles.chartBody}>
              <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Visitors trend">
                <defs>
                  <linearGradient id="auth-area" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-line)" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="var(--chart-line)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[44, 86, 128].map((y) => (
                  <line
                    key={y}
                    className={styles.chartGrid}
                    x1={padX}
                    x2={width - padX}
                    y1={y}
                    y2={y}
                  />
                ))}
                <motion.path
                  d={area}
                  fill="url(#auth-area)"
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.7, ease }}
                />
                <motion.path
                  className={styles.chartLine}
                  d={line}
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: reduce ? 0 : 1.2, delay: reduce ? 0 : 0.35, ease }}
                />
                <motion.circle
                  className={styles.chartNow}
                  cx={lastPoint.x}
                  cy={lastPoint.y}
                  r="4.5"
                  initial={reduce ? false : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 1.4, ease }}
                />
                <text className={styles.chartAxis} x={padX} y={height - 2}>
                  Nov 03
                </text>
                <text className={styles.chartAxis} x={width - padX} y={height - 2} textAnchor="end">
                  Nov 16
                </text>
              </svg>
            </div>
          </div>

          <div className={styles.bottom}>
            <div className={styles.list}>
              <div className={styles.chartLabel}>Sources</div>
              <div className={styles.listBody}>
                {sources.map((source, index) => (
                  <div className={styles.row} key={source.name}>
                    <motion.span
                      className={styles.rowBar}
                      style={{ width: `${Math.max(32, (source.visitors / topVisitors) * 100)}%` }}
                      initial={reduce ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: reduce ? 0 : 0.7,
                        delay: reduce ? 0 : 0.5 + index * 0.06,
                        ease,
                      }}
                    />
                    <span className={styles.rowLabel}>{source.name}</span>
                    <span className={styles.rowValue}>
                      {source.visitors.toLocaleString("en-US")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.list}>
              <div className={styles.chartLabel}>Pages</div>
              <div className={styles.listBody}>
                {marketingSampleData.pages.map((page, index) => (
                  <div className={styles.row} key={page.path}>
                    <motion.span
                      className={styles.rowBar}
                      style={{
                        width: `${Math.max(32, (page.pageviews / marketingSampleData.pages[0].pageviews) * 100)}%`,
                        background: "var(--bar-pages)",
                      }}
                      initial={reduce ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: reduce ? 0 : 0.7,
                        delay: reduce ? 0 : 0.55 + index * 0.06,
                        ease,
                      }}
                    />
                    <span className={styles.rowLabel}>{page.path}</span>
                    <span className={styles.rowValue}>
                      {page.pageviews.toLocaleString("en-US")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <motion.div
          className={styles.payment}
          initial={reduce ? false : { opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: reduce ? 0 : 0.5, delay: reduce ? 0 : 1.5, ease }}
        >
          <span className={styles.paymentIcon} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v10M14.5 9.5c-.6-1-4.5-1.2-4.7.6-.2 1.7 4.9.6 4.7 2.6-.2 1.8-4 1.6-4.8.2" />
            </svg>
          </span>
          <span>
            <strong>+$49.00</strong>
            <span>Dodo payment · from Direct</span>
          </span>
        </motion.div>
      </motion.div>

      <ul className={styles.trust} aria-label="Revtrail at a glance">
        {["No analytics cookies", "~2 KB script", "Free up to 10K events"].map((text) => (
          <li key={text}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
            {text}
          </li>
        ))}
      </ul>
    </aside>
  );
}
