import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Tab,
  TabList,
  makeStyles,
  tokens,
  Text,
  Button,
} from "@fluentui/react-components";
import { useAuth } from "../auth/AuthContext";

const useStyles = makeStyles({
  root: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalXL}`,
    backgroundColor: tokens.colorBrandBackground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  brand: {
    display: "flex",
    flexDirection: "column",
  },
  title: {
    fontWeight: 700,
    fontSize: tokens.fontSizeBase500,
  },
  subtitle: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  tabs: {
    padding: `0 ${tokens.spacingHorizontalXL}`,
  },
  content: {
    padding: tokens.spacingVerticalXL,
    flex: 1,
    maxWidth: "1100px",
    width: "100%",
    margin: "0 auto",
  },
});

export function Layout() {
  const styles = useStyles();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const activeTab =
    location.pathname === "/" || location.pathname === ""
      ? "dashboard"
      : "beliefs";

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <Text className={styles.title}>Half-Life</Text>
          <Text className={styles.subtitle}>your epistemic portfolio</Text>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Text size={200}>{user?.email}</Text>
          <Button
            size="small"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Sign out
          </Button>
        </div>
      </header>

      <div className={styles.tabs}>
        <TabList
          size="medium"
          selectedValue={activeTab}
          onTabSelect={(_, d) => {
            if (d.value === "dashboard") navigate("/");
            else navigate("/beliefs");
          }}
        >
          <Tab value="dashboard">Dashboard</Tab>
          <Tab value="beliefs">Beliefs</Tab>
        </TabList>
      </div>

      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  );
}