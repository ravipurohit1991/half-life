import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  Input,
  Button,
  Text,
  makeStyles,
  tokens,
  Tab,
  TabList,
  Title2,
  MessageBar,
  MessageBarBody,
} from "@fluentui/react-components";
import { useAuth } from "../auth/AuthContext";

const useStyles = makeStyles({
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: tokens.spacingHorizontalM,
  },
  card: {
    width: "380px",
    padding: tokens.spacingHorizontalXL,
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
  },
});

export function LoginPage() {
  const styles = useStyles();
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.page}>
      <Card className={styles.card}>
        <Title2>Half-Life</Title2>
        <Text size={200}>
          Track beliefs as perishable inventory. Measure your calibration and
          decay.
        </Text>
        <TabList
          selectedValue={mode}
          onTabSelect={(_, d) => setMode(d.value as "login" | "register")}
        >
          <Tab value="login">Sign in</Tab>
          <Tab value="register">Create account</Tab>
        </TabList>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(_, d) => setEmail(d.value)}
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="password">Password</label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(_, d) => setPassword(d.value)}
              required
            />
          </div>

          {error && (
            <MessageBar intent="error">
              <MessageBarBody>{error}</MessageBarBody>
            </MessageBar>
          )}

          <Button type="submit" appearance="primary" disabled={busy}>
            {mode === "login" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <Text size={100}>
          Demo: demo@halflife.local / demo1234 (run the seed first).
        </Text>
      </Card>
    </div>
  );
}