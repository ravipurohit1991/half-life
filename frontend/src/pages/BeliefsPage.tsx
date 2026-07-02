import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  Text,
  Button,
  Input,
  makeStyles,
  tokens,
  Spinner,
  Dialog,
  DialogTrigger,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  Dropdown,
  Option,
  Field,
} from "@fluentui/react-components";
import { AddFilled } from "@fluentui/react-icons";
import { api } from "../api/client";
import type { Belief } from "../api/types";

const useStyles = makeStyles({
  list: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  row: {
    padding: tokens.spacingHorizontalL,
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    transition: "background 0.1s",
  },
  top: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
  },
  confidence: {
    fontWeight: 700,
  },
  meta: {
    display: "flex",
    gap: tokens.spacingHorizontalM,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  badge: {
    fontSize: tokens.fontSizeBase200,
    padding: `2px 8px`,
    borderRadius: "4px",
  },
});

const CATEGORIES = ["general", "product", "engineering", "growth", "market", "sales", "fundraising", "hiring"];

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function staleness(b: Belief): "fresh" | "due" | "stale" {
  if (b.outcome !== null) return "fresh";
  const today = new Date();
  const next = new Date(b.next_review_at);
  const overdue = next < today;
  return overdue ? "stale" : "due";
}

export function BeliefsPage() {
  const styles = useStyles();
  const navigate = useNavigate();
  const [beliefs, setBeliefs] = useState<Belief[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  // new belief form state
  const [statement, setStatement] = useState("");
  const [category, setCategory] = useState("general");
  const [confidence, setConfidence] = useState(50);
  const [cadence, setCadence] = useState(30);
  const [evidence, setEvidence] = useState("");

  const load = () => {
    api
      .listBeliefs()
      .then(setBeliefs)
      .catch((e) => setError(e instanceof Error ? e.message : "load failed"));
  };

  useEffect(load, []);

  const create = async () => {
    try {
      await api.createBelief({
        statement,
        category,
        confidence: confidence / 100,
        evidence,
        cadence_days: cadence,
      });
      setStatement("");
      setEvidence("");
      setConfidence(50);
      setCadence(30);
      setOpen(false);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "create failed");
    }
  };

  if (error) return <Text>Failed to load beliefs: {error}</Text>;
  if (!beliefs) return <Spinner label="Loading beliefs…" />;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: tokens.spacingVerticalM }}>
        <Text size={500} weight="semibold">Beliefs ({beliefs.length})</Text>
        <Dialog open={open} onOpenChange={(_, d) => setOpen(d.open)}>
          <DialogTrigger disableButtonEnhancement>
            <Button appearance="primary" icon={<AddFilled />}>New belief</Button>
          </DialogTrigger>
          <DialogSurface>
            <DialogBody>
              <DialogTitle>New belief</DialogTitle>
              <DialogContent style={{ display: "flex", flexDirection: "column", gap: 12, width: 420 }}>
                <Field label="What do you believe is true?">
                  <Input value={statement} onChange={(_, d) => setStatement(d.value)} />
                </Field>
                <Field label="Category">
                  <Dropdown value={category} onOptionSelect={(_, d) => setCategory(String(d.optionValue))}>
                    {CATEGORIES.map((c) => (
                      <Option key={c} value={c}>{c}</Option>
                    ))}
                  </Dropdown>
                </Field>
                <Field label={`Confidence: ${confidence}%`}>
                  <input type="range" min={0} max={100} value={confidence} onChange={(e) => setConfidence(Number(e.target.value))} style={{ width: "100%" }} />
                </Field>
                <Field label={`Review cadence: every ${cadence} days`}>
                  <input type="range" min={1} max={365} value={cadence} onChange={(e) => setCadence(Number(e.target.value))} style={{ width: "100%" }} />
                </Field>
                <Field label="Evidence / why you believe this">
                  <Input value={evidence} onChange={(_, d) => setEvidence(d.value)} />
                </Field>
              </DialogContent>
              <DialogActions>
                <DialogTrigger disableButtonEnhancement>
                  <Button appearance="subtle">Cancel</Button>
                </DialogTrigger>
                <Button appearance="primary" onClick={create} disabled={!statement.trim()}>Create</Button>
              </DialogActions>
            </DialogBody>
          </DialogSurface>
        </Dialog>
      </div>

      <div className={styles.list}>
        {beliefs.length === 0 && <Text>No beliefs yet. Add your first.</Text>}
        {beliefs.map((b) => {
          const state = staleness(b);
          const badgeColor =
            b.outcome !== null
              ? tokens.colorStatusSuccessBackground3
              : state === "stale"
              ? tokens.colorStatusDangerBackground3
              : tokens.colorNeutralBackground4;
          return (
            <Card
              key={b.id}
              className={styles.row}
              onClick={() => navigate(`/beliefs/${b.id}`)}
            >
              <div className={styles.top}>
                <Text weight="semibold">{b.statement}</Text>
                <Text className={styles.confidence}>
                  {Math.round(b.confidence * 100)}%
                </Text>
              </div>
              <div className={styles.meta}>
                <span>{b.category}</span>
                <span>reviews: {b.review_count}</span>
                <span>next review: {fmtDate(b.next_review_at)}</span>
                <span
                  className={styles.badge}
                  style={{ backgroundColor: badgeColor }}
                >
                  {b.outcome === true
                    ? "came true"
                    : b.outcome === false
                    ? "didn't come true"
                    : state === "stale"
                    ? "overdue"
                    : "open"}
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}