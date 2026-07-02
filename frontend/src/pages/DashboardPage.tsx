import { useEffect, useState } from "react";
import {
  Card,
  Text,
  Spinner,
  makeStyles,
  tokens,
  Title3,
} from "@fluentui/react-components";
import { api } from "../api/client";
import type { Stats } from "../api/types";
import { CalibrationChart } from "../components/CalibrationChart";
import { DecayChart } from "../components/DecayChart";

const useStyles = makeStyles({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: tokens.spacingHorizontalM,
    marginBottom: tokens.spacingVerticalL,
  },
  stat: {
    padding: tokens.spacingHorizontalL,
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
  },
  statValue: {
    fontSize: tokens.fontSizeHero800,
    fontWeight: 700,
  },
  charts: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: tokens.spacingHorizontalM,
  },
  chartCard: {
    padding: tokens.spacingHorizontalL,
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  catCard: {
    padding: tokens.spacingHorizontalL,
    marginTop: tokens.spacingVerticalL,
  },
  catRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: `${tokens.spacingVerticalXS} 0`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
});

function StatCard({ label, value }: { label: string; value: string | number }) {
  const styles = useStyles();
  return (
    <Card className={styles.stat}>
      <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
        {label}
      </Text>
      <Text className={styles.statValue}>{value}</Text>
    </Card>
  );
}

export function DashboardPage() {
  const styles = useStyles();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .stats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : "load failed"));
  }, []);

  if (error) return <Text>Failed to load stats: {error}</Text>;
  if (!stats) return <Spinner label="Loading portfolio…" />;

  return (
    <div>
      <Title3 as="h1" style={{ marginBottom: tokens.spacingVerticalM }}>
        Portfolio
      </Title3>

      <div className={styles.grid}>
        <StatCard label="Total beliefs" value={stats.total_beliefs} />
        <StatCard label="Open" value={stats.open_beliefs} />
        <StatCard label="Resolved" value={stats.resolved_beliefs} />
        <StatCard label="Stale (overdue)" value={stats.stale_beliefs} />
      </div>

      <div className={styles.charts}>
        <Card className={styles.chartCard}>
          <Text weight="semibold">Calibration</Text>
          <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
            Each dot is a resolved belief. Green = came true, red = didn't.
            On the dashed diagonal = well calibrated.
          </Text>
          {stats.calibration_by_belief.length > 0 ? (
            <CalibrationChart points={stats.calibration_by_belief} />
          ) : (
            <Text>Resolve some beliefs to see your calibration.</Text>
          )}
        </Card>

        <Card className={styles.chartCard}>
          <Text weight="semibold">Confidence decay by age</Text>
          <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
            Average current confidence of open beliefs, grouped by how long
            they've lived. Older and untouched → watch the drift.
          </Text>
          {stats.decay.length > 0 ? (
            <DecayChart points={stats.decay} />
          ) : (
            <Text>No open beliefs yet.</Text>
          )}
        </Card>
      </div>

      <Card className={styles.catCard}>
        <Text weight="semibold">By category</Text>
        {Object.entries(stats.categories).map(([cat, n]) => (
          <div key={cat} className={styles.catRow}>
            <Text>{cat}</Text>
            <Text>{n}</Text>
          </div>
        ))}
      </Card>
    </div>
  );
}