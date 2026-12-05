import { Icon, SectionHead } from "../components/ui";
import { ActivityList } from "../components/ActivityList";
import { reportTotals, type Activity } from "../lib/activity";

export function ReportsPage({ activity }: { activity: Activity[] }) {
  const totals = reportTotals(activity);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SMALL ACTIONS. REAL IMPACT.</div>
          <h1>
            A little less waste, together<span className="heading-dot">.</span>
          </h1>
          <p>A look at the good your kitchen is doing.</p>
        </div>
        <span className="period-label">
          <Icon name="clock" size={17} />
          This month
        </span>
      </div>
      <div className="reports-summary">
        <div className="report-card consumed">
          <span>
            <Icon name="leaf" />
            Food enjoyed
          </span>
          <strong>
            {totals.consumed}
            <small>items consumed</small>
          </strong>
          <p>
            Estimated value <b>RM {totals.value.toFixed(2)}</b>
          </p>
        </div>
        <div className="report-card wasted">
          <span>
            <Icon name="trash" />
            Food wasted
          </span>
          <strong>
            {totals.wasted}
            <small>items discarded</small>
          </strong>
          <p>
            Estimated value <b>RM {totals.wasteValue.toFixed(2)}</b>
          </p>
        </div>
        <div className="report-message">
          <Icon name="leaf" size={35} />
          <h2>Progress, not perfection.</h2>
          <p>
            Every meal made from what you have is a step toward a happier, less wasteful kitchen.
          </p>
        </div>
      </div>
      <section className="activity-panel">
        <SectionHead
          title="Your household, in action"
          subtitle="A shared story of what comes in and what gets enjoyed."
        />
        <ActivityList activity={activity} full />
      </section>
      <p className="small-note">
        RM values are estimates based on the cost and quantity recorded.
      </p>
    </>
  );
}
