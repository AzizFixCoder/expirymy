import { relativeTime, type Activity } from "../lib/activity";
import { Icon } from "./ui";

export function ActivityList({ activity, limit }: { activity: Activity[]; limit: number }) {
  if (!activity.length)
    return (
      <div className="empty">
        <Icon name="clock" size={28} />
        <p>No activity yet</p>
      </div>
    );
  return (
    <div className="card list">
      {activity.slice(0, limit).map((a) => (
        <div className="list-row" key={a.id}>
          <span className={`dot ${a.type.toLowerCase()}`}>
            <Icon
              name={a.type === "ADD" ? "plus" : a.type === "DISCARD" ? "trash" : "check"}
              size={15}
            />
          </span>
          <span className="list-main">
            {a.action} <strong>{a.food}</strong>
          </span>
          <span className="muted">{relativeTime(a.at)}</span>
        </div>
      ))}
    </div>
  );
}
