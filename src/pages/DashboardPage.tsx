import { Icon, Button, SectionHead } from "../components/ui";
import { ActivityList } from "../components/ActivityList";
import { FoodArt, Status, type Food } from "../lib/foods";
import type { Activity } from "../lib/activity";

export function DashboardPage({
  soon,
  foods,
  activity,
  navigate,
  setFilter,
  setTime,
  setOpenRecipe,
  openAction,
}: {
  soon: Food[];
  foods: Food[];
  activity: Activity[];
  navigate: (path: string) => void;
  setFilter: (f: string) => void;
  setTime: (t: string) => void;
  setOpenRecipe: (id: string) => void;
  openAction: (food: Food, action: "use" | "discard" | "edit") => void;
}) {
  const stat = (n: number) => n.toString().padStart(2, "0");
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Icon name="sun" size={16} /> A FRESH START, EVERY DAY
          </div>
          <h1>
            A happy kitchen starts here<span className="heading-dot">.</span>
          </h1>
          <p>A little care for your food. A lot of good for your home.</p>
        </div>
        <span className="date-label">
          Monday, 12 May <span>Made for your everyday</span>
        </span>
      </div>
      <div className="overview-grid">
        <button
          className="overview-card amber"
          onClick={() => {
            setFilter("Expiring soon");
            navigate("/inventory");
          }}
        >
          <div className="stat-label">
            <span>Expiring soon</span>
            <span className="stat-icon">
              <Icon name="clock" size={21} />
            </span>
          </div>
          <div className="stat-number">
            {stat(soon.length)}
            <span>items</span>
          </div>
          <div className="stat-foot">
            A little attention today <Icon name="arrow" size={17} />
          </div>
        </button>
        <button
          className="overview-card red"
          onClick={() => {
            setFilter("Expired");
            navigate("/inventory");
          }}
        >
          <div className="stat-label">
            <span>Expired</span>
            <span className="stat-icon">
              <Icon name="stock" size={21} />
            </span>
          </div>
          <div className="stat-number">
            {stat(foods.filter((f) => f.days !== null && f.days < 0).length)}
            <span>item</span>
          </div>
          <div className="stat-foot">
            Time for a kitchen check <Icon name="arrow" size={17} />
          </div>
        </button>
        <button
          className="overview-card white"
          onClick={() => {
            setFilter("All");
            navigate("/inventory");
          }}
        >
          <div className="stat-label">
            <span>Total stock</span>
            <span className="stat-icon">
              <Icon name="stock" size={21} />
            </span>
          </div>
          <div className="stat-number">
            {stat(foods.length)}
            <span>items</span>
          </div>
          <div className="stat-foot">
            Good things in your kitchen <Icon name="arrow" size={17} />
          </div>
        </button>
      </div>
      <div className="dashboard-columns">
        <div className="dashboard-left">
          <section>
            <SectionHead
              title="Use these first"
              subtitle="Small saves, starting with what’s closest."
              action={
                <button
                  className="text-button"
                  onClick={() => {
                    setFilter("Expiring soon");
                    navigate("/inventory");
                  }}
                >
                  View stock <Icon name="arrow" size={17} />
                </button>
              }
            />
            <div className="priority-list">
              {soon.slice(0, 3).map((food) => (
                <article className="priority-card" key={food.id}>
                  <FoodArt food={food} />
                  <div className="priority-info">
                    <h3>{food.name}</h3>
                    <p>
                      {food.qty} {food.unit}
                      <span className="dot-separator">·</span>
                      {food.detail.split(" · ")[1]}
                    </p>
                    <Status days={food.days} />
                  </div>
                  <div className="priority-actions">
                    <Button variant="outline" onClick={() => openAction(food, "use")}>
                      <Icon name="check" size={17} />
                      Use
                    </Button>
                    <Button
                      variant="sage"
                      onClick={() => {
                        setTime("All recipes");
                        navigate("/recipes");
                      }}
                    >
                      <Icon name="chef" size={18} />
                      Cook
                    </Button>
                  </div>
                </article>
              ))}
              {soon.length === 0 && (
                <div className="empty-state">
                  <Icon name="check" size={32} />
                  <h3>All fresh, all good.</h3>
                  <p>Nothing needs using soon.</p>
                </div>
              )}
            </div>
          </section>
          <div className="waste-note">
            <span className="note-icon">
              <Icon name="leaf" size={22} />
            </span>
            <p>
              Every ingredient used is a little win.
              <br />
              <strong>You’re making room for less waste.</strong>
            </p>
            <span className="note-sprig">
              <Icon name="leaf" size={46} />
            </span>
          </div>
        </div>
        <div className="dashboard-right">
          <section className="quick-actions">
            <SectionHead title="What’s cooking today?" subtitle="Less planning. More enjoying." />
            <Button className="large-action" onClick={() => navigate("/add")}>
              <span className="action-icon">
                <Icon name="plus" size={24} />
              </span>
              <span>
                Add groceries<small>Scan a receipt or add them yourself</small>
              </span>
              <Icon name="arrow" size={20} />
            </Button>
            <Button
              variant="terracotta"
              className="large-action"
              onClick={() => navigate("/recipes")}
            >
              <span className="action-icon">
                <Icon name="chef" size={25} />
              </span>
              <span>
                Cook with AI Chef<small>A good meal from what you have</small>
              </span>
              <Icon name="arrow" size={20} />
            </Button>
          </section>
          <section className="recipe-feature">
            <img
              src="/images/french-toast.png"
              alt="Golden French toast with banana and blueberries on a ceramic plate"
            />
            <div className="recipe-feature-overlay">
              <span className="feature-tag">
                <Icon name="chef" size={14} /> A LITTLE INSPIRATION
              </span>
              <h3>
                Good morning,
                <br />
                golden toast.
              </h3>
              <p>Your roti’s next delicious chapter.</p>
              <button
                onClick={() => {
                  setOpenRecipe("french-toast");
                  navigate("/recipes");
                }}
              >
                Let’s make it <Icon name="arrow" size={17} />
              </button>
            </div>
            <span className="recipe-time">
              <Icon name="clock" size={14} />
              15 min
            </span>
          </section>
        </div>
      </div>
      <section className="recent-section">
        <SectionHead
          title="A kitchen we care for, together"
          action={
            <button className="text-button" onClick={() => navigate("/reports")}>
              All activity <Icon name="arrow" size={17} />
            </button>
          }
        />
        <div className="recent-panel">
          <div className="recent-intro">
            <div className="avatar-stack">
              <span className="avatar avatar-Y">N</span>
              <span className="avatar avatar-A">A</span>
              <span className="avatar avatar-third">R</span>
            </div>
            <h3>
              Little updates.
              <br />
              One shared kitchen.
            </h3>
            <span>Here’s what’s been happening.</span>
          </div>
          <ActivityList activity={activity} />
        </div>
      </section>
    </>
  );
}
