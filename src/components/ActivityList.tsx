import type { Activity } from "../lib/activity";
import { relativeTime } from "../lib/activity";
import { Icon } from "./ui";

export function ActivityList({
  activity,
  full = false,
}: {
  activity: Activity[];
  full?: boolean;
}) {
  return (
    <div className="activity-list">
      {activity.slice(0, full ? 30 : 3).map((a) => (
        <div className="activity-item" key={a.id}>
          <span className={`avatar avatar-${a.initials}`}>{a.initials}</span>
          <div>
            <p>
              <strong>{a.actor}</strong> {a.action} <strong>{a.food}</strong>
            </p>
            <span className="activity-time">
              {relativeTime(a.at)}
              {full && ` · ${a.type}`}
            </span>
          </div>
          {!full && (
            <span className={`activity-marker ${a.type.toLowerCase()}`}>
              <Icon
                name={a.type === "ADD" ? "plus" : a.type === "DISCARD" ? "trash" : "check"}
                size={15}
              />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
