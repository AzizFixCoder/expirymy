import type { User } from "@supabase/supabase-js";
import { clearLearning, learningSummary, type LearningData } from "../ai/learning";
import { Button, Icon, SectionHead } from "../components/ui";
import { supabase } from "../lib/supabase";

export function SettingsPage({
  user,
  initial,
  sync,
  openLogin,
  kitchens,
  kitchen,
  setKitchen,
  setNewKitchen,
  setModal,
  learning,
  setLearning,
  setToast,
}: {
  user: User | null;
  initial: string;
  sync: "off" | "syncing" | "synced" | "offline";
  openLogin: () => void;
  kitchens: string[];
  kitchen: string;
  setKitchen: (kitchen: string) => void;
  setNewKitchen: (name: string) => void;
  setModal: (modal: "signout" | "create") => void;
  learning: LearningData;
  setLearning: (data: LearningData) => void;
  setToast: (message: string) => void;
}) {
  return (
    <>
      <h1 className="page-title">Profile</h1>
      {supabase &&
        (user ? (
          <div className="card account">
            <span className="account-avatar">{initial}</span>
            <span className="account-main">
              <strong>{user.email}</strong>
              <span className={`sync ${sync}`}>
                {sync === "syncing"
                  ? "Syncing…"
                  : sync === "offline"
                    ? "Offline · saved on this device"
                    : "Synced"}
              </span>
            </span>
            <Button variant="outline" onClick={() => setModal("signout")}>
              Sign out
            </Button>
          </div>
        ) : (
          <div className="card account">
            <span className="account-avatar">
              <Icon name="users" size={22} />
            </span>
            <span className="account-main">
              <strong>Sign in</strong>
              <span className="muted">Use your kitchen on every device</span>
            </span>
            <Button onClick={openLogin}>Sign in</Button>
          </div>
        ))}
      <SectionHead title="Kitchens" />
      <div className="card list">
        {kitchens.map((k) => (
          <button className="list-row" key={k} onClick={() => setKitchen(k)}>
            <span className="dot">
              <Icon name="home" size={16} />
            </span>
            <span className="list-main">{k}</span>
            {k === kitchen && <span className="pill fresh">Active</span>}
          </button>
        ))}
      </div>
      <Button
        variant="outline"
        onClick={() => {
          setNewKitchen("");
          setModal("create");
        }}
      >
        <Icon name="plus" size={18} /> New kitchen
      </Button>
      <SectionHead title="AI memory" />
      {(() => {
        const s = learningSummary(learning);
        return (
          <div className="card list">
            <div className="list-row">
              <span className="list-main">Receipt names</span>
              <strong>{s.names}</strong>
            </div>
            <div className="list-row">
              <span className="list-main">Shelf lives</span>
              <strong>{s.foods}</strong>
            </div>
            <div className="list-row">
              <span className="list-main">Meals cooked</span>
              <strong>{s.meals}</strong>
            </div>
          </div>
        );
      })()}
      <Button
        variant="danger"
        onClick={() => {
          setLearning(clearLearning());
          setToast("AI memory cleared");
        }}
      >
        <Icon name="trash" size={16} /> Reset AI memory
      </Button>
    </>
  );
}
