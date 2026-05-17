import { Badge } from "./Badge";
import { Icon } from "./Icon";

type BottomBarProps = {
  leftMessage: string;
  rightMessage: string;
};

export function BottomBar({ leftMessage, rightMessage }: BottomBarProps) {
  return (
    <footer className="bottom-bar">
      <div className="bottom-bar__left">
        <Icon name="warning" className="icon icon--small icon--warning" />
        <span>{leftMessage}</span>
      </div>
      <div className="bottom-bar__right">
        <Badge tone="neutral">Mock data only</Badge>
        <Badge tone="neutral">Orca interop pending</Badge>
        <Badge tone="neutral">AI API disabled</Badge>
        <span className="bottom-bar__message">{rightMessage}</span>
      </div>
    </footer>
  );
}
