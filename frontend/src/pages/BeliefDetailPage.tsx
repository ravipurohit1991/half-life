import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Card,
  Text,
  Button,
  Input,
  Field,
  makeStyles,
  tokens,
  Spinner,
  Title3,
  Badge,
} from "@fluentui/react-components";
import { api } from "../api/client";
import type { Belief, Review } from "../api/types";

const useStyles = makeStyles({
  section: {
    padding: tokens.spacingHorizontalL,
    marginBottom: tokens.spacingVerticalM,
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  meta: {
    display: "flex",
    gap: tokens.spacingHorizontalM,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    flexWrap: "wrap",
  },
  history: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
  },
  reviewRow: {
    display: "flex",
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalXS} 0`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
  },
  actions: {
    display: "flex",
    gap: tokens.spacingHorizontalS,
  },
});

function fmt(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BeliefDetailPage() {
  const styles = useStyles();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [belief, setBelief] = useState<Belief | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confidence, setConfidence] = useState(50);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    if (!id) return;
    const bid = Number(id);
    Promise.all([api.getBelief(bid), api.listReviews(bid)])
      .then(([b, r]) => {
        setBelief(b);
        setReviews(r);
        setConfidence(Math.round(b.confidence * 100));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "load failed"));
  };

  useEffect(load, [id]);

  const submitReview = async () => {
    if (!belief) return;
    setBusy(true);
    try {
      const updated = await api.addReview(belief.id, {
        confidence: confidence / 100,
        note,
      });
      setBelief(updated);
      setReviews(await api.listReviews(belief.id));
      setNote("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "review failed");
    } finally {
      setBusy(false);
    }
  };

  const resolve = async (outcome: boolean) => {
    if (!belief) return;
    setBusy(true);
    try {
      const updated = await api.resolveBelief(belief.id, {
        outcome,
        confidence: confidence / 100,
        note,
      });
      setBelief(updated);
      setReviews(await api.listReviews(belief.id));
      setNote("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "resolve failed");
    } finally {
      setBusy(false);
    }
  };

  const reopen = async () => {
    if (!belief) return;
    setBusy(true);
    try {
      setBelief(await api.reopenBelief(belief.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "reopen failed");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!belief) return;
    await api.deleteBelief(belief.id);
    navigate("/beliefs");
  };

  if (error) return <Text>Error: {error}</Text>;
  if (!belief) return <Spinner label="Loading belief…" />;

  const resolved = belief.outcome !== null;

  return (
    <div>
      <Button appearance="subtle" onClick={() => navigate("/beliefs")} style={{ marginBottom: tokens.spacingVerticalS }}>
        ← Back
      </Button>

      <Card className={styles.section}>
        <Title3>{belief.statement}</Title3>
        <div className={styles.meta}>
          <Badge appearance="filled" color="brand">{belief.category}</Badge>
          <span>confidence: {Math.round(belief.confidence * 100)}%</span>
          <span>created: {fmt(belief.created_at)}</span>
          <span>next review: {fmt(belief.next_review_at)}</span>
          <span>reviews: {belief.review_count}</span>
          {resolved && (
            <Badge appearance="filled" color={belief.outcome ? "success" : "danger"}>
              {belief.outcome ? "came true" : "didn't come true"}
            </Badge>
          )}
        </div>
        {belief.evidence && <Text>{belief.evidence}</Text>}
        {belief.source_url && (
          <a href={belief.source_url} target="_blank" rel="noreferrer">
            source ↗
          </a>
        )}
        <div className={styles.actions}>
          {!resolved ? (
            <>
              <Button appearance="subtle" onClick={reopen} disabled={busy}>
                Reopen
              </Button>
            </>
          ) : (
            <Button appearance="subtle" onClick={reopen} disabled={busy}>
              Reopen
            </Button>
          )}
          <Button appearance="subtle" onClick={remove} disabled={busy}>
            Delete
          </Button>
        </div>
      </Card>

      {!resolved && (
        <Card className={styles.section}>
          <Text weight="semibold">Re-rate this belief</Text>
          <div className={styles.form}>
            <Field label={`Confidence: ${confidence}%`}>
              <input
                type="range"
                min={0}
                max={100}
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </Field>
            <Field label="What changed? (note)">
              <Input value={note} onChange={(_, d) => setNote(d.value)} />
            </Field>
            <div className={styles.actions}>
              <Button appearance="primary" onClick={submitReview} disabled={busy}>
                Save re-rating
              </Button>
              <Button onClick={() => resolve(true)} disabled={busy}>
                Resolve: came true
              </Button>
              <Button onClick={() => resolve(false)} disabled={busy}>
                Resolve: didn't come true
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Card className={styles.section}>
        <Text weight="semibold">Confidence history</Text>
        <div className={styles.history}>
          {reviews
            .slice()
            .reverse()
            .map((r) => (
              <div key={r.id} className={styles.reviewRow}>
                <Text style={{ width: 90, color: tokens.colorNeutralForeground3 }}>
                  {fmt(r.created_at)}
                </Text>
                <Text weight="semibold" style={{ width: 50 }}>
                  {Math.round(r.confidence * 100)}%
                </Text>
                <Text>{r.note || (r.resolved ? "(resolution)" : "")}</Text>
              </div>
            ))}
        </div>
      </Card>
    </div>
  );
}