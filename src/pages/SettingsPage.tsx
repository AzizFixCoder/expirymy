import { Icon, Button, SectionHead } from "../components/ui";
import { learningSummary, emptyLearning, type LearningData } from "../ai/learning";

export function SettingsPage({
  kitchen,
  kitchens,
  learning,
  setKitchen,
  setModal,
  setNewKitchen,
  setLearning,
  setToast,
}: {
  kitchen: string;
  kitchens: string[];
  learning: LearningData;
  setKitchen: (k: string) => void;
  setModal: (m: "create" | "join" | null) => void;
  setNewKitchen: (v: string) => void;
  setLearning: (l: LearningData) => void;
  setToast: (t: string) => void;
}) {
  const s = learningSummary(learning);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">BETTER, TOGETHER</div>
          <h1>
            A kitchen for everyone<span className="heading-dot">.</span>
          </h1>
          <p>Your people. Your groceries. All in one place.</p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="settings-card">
          <SectionHead title="Your kitchens" subtitle="A place for every part of your life." />
          <div className="kitchen-list">
            {kitchens.map((k) => (
              <button
                key={k}
                onClick={() => {
                  setKitchen(k);
                  setToast(`Switched to ${k} · demo kitchen`);
                }}
              >
                <span className="kitchen-list-icon">
                  <Icon name={k === "My personal kitchen" ? "home" : "users"} />
                </span>
                <span>
                  <strong>{k}</strong>
                  <small>
                    {k === "Rumah Kita" ? "Family kitchen · 3 members" : "Your kitchen"}
                  </small>
                </span>
                {k === kitchen ? (
                  <span className="status fresh">Active</span>
                ) : (
                  <Icon name="arrow" size={19} />
                )}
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
            <Icon name="plus" size={18} />
            Create family kitchen
          </Button>
          <Button
            variant="sage"
            onClick={() => {
              setNewKitchen("");
              setModal("join");
            }}
          >
            <Icon name="users" size={18} />
            Join via invite code
          </Button>
        </section>
        <section className="settings-card invite-card">
          <span className="invite-icon">
            <Icon name="users" size={32} />
          </span>
          <h2>Good things are better shared.</h2>
          <p>
            Bring your family into {kitchen}. Share this code to get everyone cooking together.
          </p>
          <div className="invite-code">
            RUMAH24<span>Demo invite code</span>
          </div>
          <Button
            onClick={() => {
              navigator.clipboard
                ?.writeText("RUMAH24")
                .then(() => setToast("Invite code copied: RUMAH24"))
                .catch(() => setToast("Your invite code is RUMAH24"));
            }}
          >
            <Icon name="users" size={18} />
            Copy invite code
          </Button>
        </section>
        <section className="settings-card members-card">
          <SectionHead title="Around your kitchen table" subtitle="Everyone has a part to play." />
          {[
            { name: "Nadia Ahmad (You)", role: "Owner", letter: "N" },
            { name: "Aina Ahmad", role: "Member", letter: "A" },
            { name: "Rahman (Ayah)", role: "Member", letter: "R" },
          ].map((m, i) => (
            <div className="member" key={m.name}>
              <span className={`avatar ${i === 1 ? "avatar-A" : "avatar-Y"}`}>{m.letter}</span>
              <strong>{m.name}</strong>
              <span className="member-role">{m.role}</span>
            </div>
          ))}
        </section>
        <section className="settings-card">
          <SectionHead
            title="What your AI Chef has learned"
            subtitle="From your corrections, kept only on this device."
          />
          <ul className="learning-list">
            <li>
              <strong>{s.names}</strong> receipt names you corrected
            </li>
            <li>
              <strong>{s.foods}</strong> foods with your own shelf life
            </li>
            <li>
              <strong>{s.meals}</strong> meals cooked, to suggest favourites
            </li>
          </ul>
          <Button
            variant="outline"
            onClick={() => {
              setLearning(emptyLearning());
              setToast("Your AI Chef has forgotten what it learned on this device.");
            }}
          >
            <Icon name="trash" size={16} />
            Forget what it learned
          </Button>
        </section>
      </div>
      <p className="small-note">
        Interactive UI demo · Kitchen and inventory changes last for this session only.
      </p>
    </>
  );
}
